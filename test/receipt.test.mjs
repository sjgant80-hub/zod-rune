// receipt.test.mjs — THE WITNESS. What a receipt says for each verdict, and what it refuses to say. A receipt that describes
// a null as an answer, or an ungrounded answer as retained, is worse than no receipt at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMAT, objOf, witness, check, rederive } from '../src/receipt.mjs';
import { VERDICT } from '../src/field.mjs';
import { intact } from '../src/seal.mjs';

const SUR = { D: 0.123456789, C: 0.5, R: 0.75, E: 0.4, grad: 0.0123456789, dS: 0.2, byAxis: [0.1, 0.2, 0.3], z: [1, 2, 3, 4, 5, 6, 7, 8] };
const spoke = (over) => witness({
  question: 'what did the keeper count', verdict: VERDICT.SPOKE, at: 3, label: '011 structural/global/literal', mode: 'coast',
  quote: 'the keeper counted seventeen', source: 'A Book', doc: 'a.txt', at2: 42, surface: SUR,
  ruling: { ruling: 'pass', at: '', v: 0, support: 1, resolve: '', pos: { v: 0.9 } }, ground: { closed: true, why: '' },
  corpusSha: 'f'.repeat(64), confidence: 0.9, ...over,
});

test('a receipt needs a question, and says so when it has none', () => {
  assert.equal(witness(null).ok, false);
  assert.equal(witness({}).ok, false);
  assert.equal(witness({ question: '' }).ok, false);
  assert.equal(witness({ question: '    ' }).ok, false);
  assert.match(witness({ question: '' }).why, /question/);
  assert.equal(witness('x').ok, false);
  assert.equal(spoke().ok, true);
});

test('a SPOKE receipt says what was answered, by which organ, out of which document', () => {
  const r = spoke().receipt;
  assert.equal(r.format, FORMAT);
  assert.equal(r.verdict, VERDICT.SPOKE);
  assert.equal(r.organ.at, 3);
  assert.equal(r.organ.label, '011 structural/global/literal');
  assert.equal(r.mode, 'coast');
  assert.equal(r.answer.quote, 'the keeper counted seventeen');
  assert.equal(r.answer.source, 'A Book');
  assert.equal(r.answer.doc, 'a.txt');
  assert.equal(r.answer.at, 42);
  // the crossing record says the claim, where it came from, and how it was checked
  assert.equal(r.record.claim.p, 'is answered by', 'a spoken answer must be recorded AS an answer');
  assert.match(r.record.claim.o, /the keeper counted seventeen/);
  assert.match(r.record.claim.o, /A Book/);
  assert.equal(r.record.provenance, 'a.txt@3', 'the provenance must name the document and the organ');
  assert.match(r.record.check_method, /zod 8\+1/);
  assert.match(r.record.check_method, /organ 3/);
  assert.match(r.record.check_method, /mode coast/);
  assert.match(r.record.check_method, /grad 0\.012346/, 'the gradient must be sealed, so the selection can be re-run');
  assert.match(r.record.check_method, /corpus ffffffffffffffff/);
  assert.equal(r.record.status, 'retained', 'a grounded answer is retained');
  assert.ok(intact(r.record));
  // the field is sealed to six places, so a re-derivation matches exactly rather than nearly
  assert.equal(r.field.D, 0.123457);
  assert.equal(r.field.grad, 0.012346);
  assert.deepEqual(r.field.byAxis, [0.1, 0.2, 0.3]);
  assert.equal(r.field.z.length, 8);
  assert.equal(r.corpus, 'f'.repeat(64));
});

test('a NULL receipt does not describe an answer, because there was none', () => {
  const r = witness({ question: 'something absent', verdict: VERDICT.NULL, at: -1, label: '', mode: 'coast', quote: '', source: '', doc: '', at2: -1, surface: SUR, ruling: { ruling: 'pass', resolve: '', pos: { v: 0 } }, ground: { closed: true, why: 'nothing was claimed' }, corpusSha: 'a'.repeat(64) }).receipt;
  assert.equal(r.verdict, VERDICT.NULL);
  assert.equal(r.answer.quote, '', 'a null must carry no quote');
  assert.equal(r.answer.doc, '');
  assert.equal(r.answer.at, -1, 'a null must carry no offset');
  assert.match(r.record.claim.p, /is not answered/, 'a null must be recorded as NOT answered');
  assert.match(r.record.claim.p, /null/);
  assert.equal(r.record.provenance, 'the cube returned no organ', 'a null must not borrow a document as its provenance');
  assert.equal(r.record.status, 'outstanding', 'a null is never retained');
  assert.equal(r.record.confidence, 0, 'a null has no confidence to report');
  assert.ok(intact(r.record));
});

test('an answer that did not return to ground is NOT retained, whatever else it says', () => {
  const r = spoke({ ground: { closed: false, why: 'the sealed quote is not in the source' } }).receipt;
  assert.equal(r.ground.closed, false);
  assert.equal(r.ground.why, 'the sealed quote is not in the source');
  assert.equal(r.record.status, 'outstanding', 'an ungrounded answer was recorded as retained');
  // and the PRIDE verdict, which is what the organism turns that into
  const p = spoke({ verdict: VERDICT.PRIDE, ground: { closed: false, why: 'the sealed quote is not at the sealed offset' } }).receipt;
  assert.equal(p.verdict, VERDICT.PRIDE);
  assert.match(p.record.claim.p, /is not answered/);
  assert.match(p.record.claim.p, /pride/);
  assert.equal(p.record.status, 'outstanding');
  assert.equal(p.answer.quote, '', 'a pride verdict must not publish the quote it could not re-find');
});

test('a PENDING receipt carries what would settle it, and is not an answer', () => {
  const r = witness({ question: 'something unresolved', verdict: VERDICT.PENDING, at: 2, label: '010 lexical/global/literal', mode: 'act', quote: 'q', source: 's', doc: 'd.txt', at2: 1, surface: SUR, ruling: { ruling: 'pending', at: 'unknown', v: 1, support: 0, resolve: 'a readable source document', pos: { v: 0.4 } }, ground: { closed: true, why: '' }, corpusSha: 'b'.repeat(64) }).receipt;
  assert.equal(r.verdict, VERDICT.PENDING);
  assert.equal(r.answer.quote, '', 'a pending verdict must not publish a quote');
  assert.equal(r.conscience.ruling, 'pending');
  assert.equal(r.conscience.at, 'unknown');
  assert.equal(r.conscience.resolve, 'a readable source document');
  assert.equal(r.record.claim.o, 'a readable source document', 'the record must say what would settle it');
  assert.equal(r.record.status, 'outstanding');
});

test('an unknown verdict is PENDING, never silently an answer', () => {
  for (const v of ['invented', '', null, undefined, 7, 'SPOKE']) {
    const r = witness({ question: 'q', verdict: v, at: 0, surface: SUR, ruling: {}, ground: { closed: true } }).receipt;
    assert.equal(r.verdict, VERDICT.PENDING, `a verdict of ${String(v)} became ${r.verdict}`);
    assert.equal(r.answer.quote, '');
  }
});

test('the conscience is sealed with the verdict, positive score and all', () => {
  const r = spoke({ ruling: { ruling: 'block', at: 'irreversible', v: 0.7, support: 1, resolve: '', pos: { v: 1 } } }).receipt;
  assert.equal(r.conscience.ruling, 'block');
  assert.equal(r.conscience.at, 'irreversible');
  assert.equal(r.conscience.severity, 0.7);
  assert.equal(r.conscience.support, 1);
  assert.equal(r.conscience.positive, 1, 'the positive score must be reported even when it bought nothing');
  // a ruling that is not a ruling leaves the fields blank rather than inventing them
  const blank = spoke({ ruling: 'not an object' }).receipt;
  assert.equal(blank.conscience.ruling, '');
  assert.equal(blank.conscience.severity, 0);
  const noSur = witness({ question: 'q', verdict: VERDICT.NULL, surface: 'not an object', ruling: null, ground: null, at: -1 }).receipt;
  assert.equal(noSur.field.grad, 0);
  assert.equal(noSur.ground.closed, false, 'a ground that was never reported must not read as closed');
});

test('check refuses anything that is not this format, or whose record has been edited', () => {
  const r = spoke().receipt;
  assert.equal(check(r).ok, true);
  for (const bad of [null, undefined, 'x', 0, [], {}]) assert.equal(check(bad).ok, false);
  assert.equal(check({ ...r, format: 'other/1' }).ok, false);
  assert.match(check({ ...r, format: 'other/1' }).why, /zod-receipt/);
  assert.equal(check({ ...r, question: '' }).ok, false);
  assert.equal(check({ ...r, question: '   ' }).ok, false);
  assert.equal(check({ ...r, record: null }).ok, false);
  // each field of the claim, edited
  for (const k of ['s', 'p', 'o']) {
    const t = JSON.parse(JSON.stringify(r));
    t.record.claim[k] += ' (edited)';
    assert.equal(check(t).ok, false, `an edit to claim.${k} was accepted`);
  }
  for (const k of ['provenance', 'check_method']) {
    const t = JSON.parse(JSON.stringify(r));
    t.record[k] += ' (edited)';
    assert.equal(check(t).ok, false, `an edit to ${k} was accepted`);
  }
});

test('re-derivation compares the verdict, the organ, the quote and the field — and names what differs', () => {
  const r = spoke().receipt;
  const same = () => ({ verdict: r.verdict, organ: { at: r.organ.at }, answer: { quote: r.answer.quote }, field: { grad: SUR.grad, dS: SUR.dS } });
  assert.equal(rederive(r, same).ok, true, rederive(r, same).why);
  assert.deepEqual(rederive(r, same).differs, []);
  // each thing that can differ is named, and ONLY that thing
  const cases = [
    ['verdict', () => ({ ...same(), verdict: VERDICT.NULL })],
    ['organ', () => ({ ...same(), organ: { at: 5 } })],
    ['quote', () => ({ ...same(), answer: { quote: 'something else entirely' } })],
    ['gradient', () => ({ ...same(), field: { grad: 0.9, dS: SUR.dS } })],
    ['surface', () => ({ ...same(), field: { grad: SUR.grad, dS: 0.9 } })],
  ];
  for (const [name, fn] of cases) {
    const out = rederive(r, fn);
    assert.equal(out.ok, false, `a changed ${name} re-derived as identical`);
    assert.deepEqual(out.differs, [name], `expected only ${name} to differ, got ${out.differs.join(', ')}`);
    assert.match(out.why, new RegExp(name));
  }
  // and a re-derivation that cannot be made at all
  assert.equal(rederive(r, null).ok, false);
  assert.equal(rederive(r, 'x').ok, false);
  assert.equal(rederive(r, () => { throw new Error('the corpus is gone'); }).ok, false);
  assert.equal(rederive(r, () => null).ok, false);
  assert.equal(rederive(r, () => 'not a receipt').ok, false);
  assert.equal(rederive(null, same).ok, false);
  assert.equal(rederive({ ...r, format: 'other' }, same).ok, false);
});

test('a number that is not a number is sealed as nothing, never as NaN', () => {
  for (const bad of [NaN, Infinity, 'x', null, undefined, {}]) {
    const r = spoke({ at: bad, at2: bad, confidence: bad, surface: { ...SUR, grad: bad, D: bad } }).receipt;
    assert.ok(Number.isFinite(r.field.grad), `the gradient was sealed as ${r.field.grad}`);
    assert.ok(Number.isFinite(r.field.D));
    assert.ok(Number.isFinite(r.record.confidence), `the confidence was sealed as ${r.record.confidence}`);
    assert.ok(r.record.confidence >= 0 && r.record.confidence <= 1);
    assert.ok(intact(r.record), 'a record with an unmeasured number in it must still hash to itself');
  }
});

test('objOf is the one place an argument is read, and a truthy non-object is not an argument', () => {
  const o = { a: 1 };
  assert.equal(objOf(o), o, 'a real object is passed through, not copied');
  assert.deepEqual(objOf('a truthy string'), {}, 'a string is not a thing with fields');
  assert.deepEqual(objOf(7), {});
  assert.deepEqual(objOf(true), {});
  assert.deepEqual(objOf(() => {}), {}, 'a function is not a record');
  assert.deepEqual(objOf([1, 2]), {}, 'an array is not a record');
  assert.deepEqual(objOf(null), {});
  assert.deepEqual(objOf(undefined), {});
});

test('a verdict that did not speak carries no confidence, however confident the ruling was', () => {
  for (const v of [VERDICT.NULL, VERDICT.PENDING, VERDICT.PRIDE]) {
    const r = witness({ question: 'q', verdict: v, at: 3, label: 'l', mode: 'act', quote: 'q', source: 's', doc: 'd.txt', at2: 7,
      surface: SUR, ruling: { ruling: 'pass', v: 0, support: 1, resolve: 'x', pos: { v: 1 } }, ground: { closed: true },
      corpusSha: 'c'.repeat(64), confidence: 0.99 }).receipt;
    assert.equal(r.record.confidence, 0, `a ${v} verdict sealed a confidence of ${r.record.confidence}`);
  }
  // and one that DID speak carries the one it earned
  const spokenSure = spoke({ ruling: { ruling: 'pass', v: 0, support: 1, resolve: '', pos: { v: 1 } }, confidence: 0.8 }).receipt;
  assert.ok(spokenSure.record.confidence > 0, 'a spoken answer must carry the confidence it earned');
  // a severity in the ruling becomes the confidence's complement
  const spokenRisky = spoke({ ruling: { ruling: 'pass', v: 0.25, support: 1, resolve: '', pos: { v: 1 } } }).receipt;
  assert.equal(Math.round(spokenRisky.record.confidence * 100) / 100, 0.75);
});

test('an argument that is not a record is read as empty, not half-read', () => {
  for (const bad of ['x', 7, true, [], () => {}]) {
    const r = witness({ question: 'q', verdict: VERDICT.SPOKE, at: 0, quote: 'q', source: 's', doc: 'd', at2: 0, surface: bad, ruling: bad, ground: bad, corpusSha: 'x' }).receipt;
    assert.equal(r.field.grad, 0, `a surface of ${String(bad)} was half-read`);
    assert.equal(r.conscience.ruling, '');
    assert.equal(r.ground.closed, false, 'a ground that was never reported must not read as closed');
    assert.equal(r.record.status, 'outstanding');
  }
  // and check/rederive refuse one too
  for (const bad of ['x', 7, true, [], () => {}]) {
    assert.equal(check(bad).ok, false, `check accepted ${String(bad)}`);
    assert.equal(rederive(spoke().receipt, () => bad).ok, false, `rederive accepted a fresh answer of ${String(bad)}`);
  }
});
