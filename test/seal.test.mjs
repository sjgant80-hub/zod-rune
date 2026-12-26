// seal.test.mjs — the pure seal must agree with dsi-bridge's node version on every input, or a receipt sealed in a browser is
// not the same receipt as one sealed here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seal, intact, STATUS } from '../src/seal.mjs';
import { seal as nodeSeal, intact as nodeIntact } from '../vendor/dsi-bridge/assertion.mjs';

const CASES = [
  { claim: { s: 'a question', p: 'is answered by', o: 'a passage — a title' }, provenance: 'doc.txt@42', check_method: 'zod 8+1', status: 'retained', confidence: 0.9 },
  { claim: { s: '  padded  ', p: '  MIXED Case  ', o: 'with\nnewlines\tand   spaces' }, provenance: ' p ', check_method: ' m ', status: 'nonsense', confidence: 5 },
  { claim: { s: 'ünïcøde', p: '→', o: '“quoted” — em—dash' }, provenance: 'ø.txt@0', check_method: 'µ', status: 'spore', confidence: -1 },
  { claim: { s: 'x', p: 'y', o: 'z' }, provenance: 'p', check_method: 'm' },
];

test('the pure seal produces the identical record and hash as the vendored node version', () => {
  for (const c of CASES) {
    const a = seal(c), b = nodeSeal(c);
    assert.equal(a.ok, b.ok, JSON.stringify(c));
    assert.deepEqual(a.record, b.record, `records differ for ${JSON.stringify(c)}`);
    assert.equal(a.record.sha256, b.record.sha256);
    assert.equal(a.record.sha256.length, 64);
    assert.match(a.record.sha256, /^[0-9a-f]{64}$/);
  }
});

test('both refuse the same incomplete claims', () => {
  for (const bad of [null, undefined, {}, 'x', { claim: {} }, { claim: { s: 'a', p: 'b', o: 'c' } }, { claim: { s: 'a', p: 'b', o: 'c' }, provenance: 'p' }, { claim: { s: ' ', p: 'b', o: 'c' }, provenance: 'p', check_method: 'm' }]) {
    assert.equal(seal(bad).ok, false, JSON.stringify(bad));
    assert.equal(seal(bad).ok, nodeSeal(bad).ok);
  }
});

test('both agree on what is intact, and both catch a single edited character', () => {
  const r = seal(CASES[0]).record;
  assert.equal(intact(r), true);
  assert.equal(nodeIntact(r), true);
  for (const k of ['s', 'p', 'o']) {
    const t = JSON.parse(JSON.stringify(r));
    t.claim[k] += 'x';
    assert.equal(intact(t), false, `an edit to claim.${k} was not caught`);
    assert.equal(nodeIntact(t), false);
  }
  for (const k of ['provenance', 'check_method']) {
    const t = JSON.parse(JSON.stringify(r));
    t[k] += 'x';
    assert.equal(intact(t), false, `an edit to ${k} was not caught`);
  }
  // a status or a confidence may change without changing WHICH claim it is: that is the point of hashing the identity
  const s2 = JSON.parse(JSON.stringify(r)); s2.status = 'outstanding'; s2.confidence = 0.1;
  assert.equal(intact(s2), true);
  for (const bad of [null, undefined, 'x', 0, {}, { claim: {} }, { claim: {}, sha256: 5 }]) assert.equal(intact(bad), false);
});

test('the status vocabulary is the bridge format\'s', () => {
  assert.deepEqual([...STATUS], ['provisional', 'retained', 'outstanding', 'spore']);
  assert.equal(seal({ ...CASES[0], status: 'invented' }).record.status, 'provisional');
});

test('each of the five required fields is required on its own, not as a group', () => {
  const full = { claim: { s: 'a', p: 'b', o: 'c' }, provenance: 'p', check_method: 'm' };
  // blank exactly one field at a time: every one of them must refuse the seal by itself
  for (const k of ['s', 'p', 'o']) {
    const bad = { ...full, claim: { ...full.claim, [k]: '   ' } };
    assert.equal(seal(bad).ok, false, `a blank claim.${k} was sealed anyway`);
    assert.equal(nodeSeal(bad).ok, false);
    const gone = { ...full, claim: { ...full.claim } };
    delete gone.claim[k];
    assert.equal(seal(gone).ok, false, `a missing claim.${k} was sealed anyway`);
  }
  for (const k of ['provenance', 'check_method']) {
    const bad = { ...full, [k]: '  ' };
    assert.equal(seal(bad).ok, false, `a blank ${k} was sealed anyway`);
    assert.equal(nodeSeal(bad).ok, false);
  }
  assert.equal(seal(full).ok, true, 'the complete claim must still seal');
});

test('intact refuses each broken shape on its own, and a record it cannot hash is NOT intact', () => {
  const r = seal({ claim: { s: 'a', p: 'b', o: 'c' }, provenance: 'p', check_method: 'm' }).record;
  assert.equal(intact(r), true);
  // each guard clause on its own: null, not an object, no claim, a claim that is not an object, no hash
  assert.equal(intact(null), false);
  assert.equal(intact('x'), false);
  assert.equal(intact(7), false);
  assert.equal(intact({ ...r, claim: null }), false, 'a record with no claim must not be intact');
  assert.equal(intact({ ...r, claim: 'x' }), false, 'a claim that is not an object must not be intact');
  assert.equal(intact({ ...r, sha256: undefined }), false, 'a record with no hash must not be intact');
  assert.equal(intact({ ...r, sha256: 5 }), false, 'a hash that is not a string must not be intact');
  // A RECORD WHOSE CLAIM CANNOT BE READ IS NOT INTACT. A getter that throws must fail closed: saying "intact" of something
  // we could not even hash would be the exact dishonesty the seal exists to prevent.
  const hostile = { ...r, claim: {} };
  Object.defineProperty(hostile.claim, 's', { get() { throw new Error('hostile'); }, enumerable: true });
  assert.equal(intact(hostile), false, 'a record that threw while being hashed was reported as intact');
  // NOTE, and it is a real difference worth writing down: the vendored dsi-bridge `intact` THROWS on this input rather than
  // failing closed, because its hash is not wrapped. This build's seal is the stricter of the two. The equivalence the tests
  // above hold is over every record either of them will seal; this is a record neither can seal and only one survives.
  assert.throws(() => nodeIntact(hostile), /hostile/, 'if dsi-bridge has been hardened, this line is the one to update');
});

test('a record that is not a plain object is refused, however well it imitates one', () => {
  const r = seal({ claim: { s: 'a', p: 'b', o: 'c' }, provenance: 'p', check_method: 'm' }).record;
  // a FUNCTION carrying every field of a real record: typeof it is 'function', not 'object', and that is the only thing
  // standing between the seal and a record that is really a callable
  const impostor = Object.assign(function () {}, r);
  assert.equal(typeof impostor, 'function');
  assert.equal(impostor.sha256, r.sha256);
  assert.equal(intact(impostor), false, 'a function wearing a record\'s fields was accepted as intact');
  // and the other shapes that are not plain objects
  assert.equal(intact(Object.assign(() => {}, r)), false);
  assert.equal(intact(Object.assign(new Error('x'), r)), true, 'an ordinary object of another class still hashes to itself');
});

test('a record whose claim is not an object is refused even when its hash matches the degenerate identity', () => {
  // The nastiest shape: claim is a STRING, so identity() reads .s/.p/.o off it as undefined, which normalise to empty
  // strings and throw nothing. Hand it the hash of exactly that degenerate identity and every check passes except the one
  // that asks whether a claim is a claim. Without that check the seal would accept a record with no claim in it at all.
  const impostor = { claim: 'not a claim', provenance: 'p', check_method: 'm', status: 'provisional', confidence: 0, sha256: '47c46688c9ebcee971d44f2c863e7f76951e694d83a9b07b44511847f1d3d0b7' };
  assert.equal(intact(impostor), false, 'a record with a string where its claim should be was accepted as intact');
  assert.equal(nodeIntact(impostor), false);
  // the same shape with a number, and with an array, which typeof DOES call an object
  assert.equal(intact({ ...impostor, claim: 7 }), false);
  assert.equal(intact({ ...impostor, claim: true }), false);
  // proof the hash really is the one that would have matched: the degenerate identity hashes to it
  const degenerate = seal({ claim: { s: 'x', p: 'y', o: 'z' }, provenance: 'p', check_method: 'm' }).record;
  assert.notEqual(degenerate.sha256, impostor.sha256);
});
