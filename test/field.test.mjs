// field.test.mjs — THE +1. The field read on the cube's own edges, the coasting rule, selection, abstention, and the circuit
// that returns to ground. Hostile input never throws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALPHA, BETA, K, W, COAST, MODE, VERDICT, EDGES, MIN_GROUND, MIN_SEALS, freshWatcher, observeField, edges, gradient, surface, select, abstain, returnToGround, prideCheck } from '../src/field.mjs';
import { N } from '../src/addr.mjs';

const flat = (h) => Array.from({ length: N }, () => ({ h, margin: 0.5, mass: 0.5, coverage: 0.9, reach: 1 }));
const open = () => Array.from({ length: N }, () => ({ refused: false, quote: 'q', source: 's', doc: 'd', at: 0 }));
const shut = () => Array.from({ length: N }, () => ({ refused: true, quote: '', source: '', doc: '', at: -1 }));

test('the cube has twelve edges, four on each axis, each joining neighbours', () => {
  assert.equal(EDGES.length, 12);
  assert.deepEqual(edges().length, 12);
  for (const ax of [0, 1, 2]) assert.equal(EDGES.filter((e) => e[2] === ax).length, 4);
  for (const [a, b, i] of EDGES) { assert.ok(a < b); assert.equal(a ^ b, 1 << i); }
});

test('the gradient is zero on a flat cube and rises when the cube is torn', () => {
  assert.equal(gradient(flat(0.5)).norm, 0);
  assert.deepEqual(gradient(flat(0.5)).byAxis, [0, 0, 0]);
  const torn = flat(0).map((f, i) => ({ ...f, h: i & 1 ? 1 : 0 }));     // every edge on axis 0 is a full step
  const g = gradient(torn);
  assert.ok(g.norm > 0.5, `expected a steep gradient, got ${g.norm}`);
  assert.equal(g.byAxis[0], 1);
  assert.equal(g.byAxis[1], 0);
  assert.equal(g.byAxis[2], 0);
  assert.equal(gradient(null).norm, 0);
  assert.equal(gradient([{ h: 'x' }]).norm, 0);
  assert.equal(gradient(flat(2)).norm, 0);                                // out-of-range entropies are clamped, not trusted
});

test('the surface reads the credited core form and every factor stays in range', () => {
  assert.equal(ALPHA, 1); assert.equal(BETA, 1); assert.equal(K, 1); assert.equal(W, 64); assert.equal(COAST, 0.25);
  const s = surface(freshWatcher(), flat(0.3));
  for (const k of ['D', 'C', 'R', 'E', 'grad']) assert.ok(s[k] >= 0 && s[k] <= 1, `${k} out of range: ${s[k]}`);
  assert.equal(s.z.length, N);
  assert.equal(s.v.length, N);
  // ΔS = D·C·R·(1 + αE − β‖∇S‖)
  assert.ok(Math.abs(s.dS - s.D * s.C * s.R * (1 + ALPHA * s.E - BETA * s.grad)) < 1e-12);
  // a flat cube has no dissent
  assert.equal(surface(freshWatcher(), flat(0.5)).D, 0);
  // hostile input answers, never throws
  for (const bad of [null, undefined, 'x', [{ h: null }], [{}]]) assert.ok(typeof surface(freshWatcher(), bad).dS === 'number');
  assert.ok(typeof surface(null, flat(0.5)).dS === 'number');
});

test('each organ is judged against its OWN running baseline, so temperament cannot win', () => {
  let w = freshWatcher();
  assert.equal(w.seen, 0);
  // one organ is always confident, the rest are always uncertain: after enough readings each sits AT its own baseline
  const mixed = flat(0.8).map((f, i) => ({ ...f, h: i === 3 ? 0.05 : 0.8 }));
  for (let k = 0; k < 200; k++) w = observeField(w, mixed);
  assert.equal(w.seen, 200);
  const s = surface(w, mixed);
  // the confident organ is not miles ahead on z: its own baseline has caught up with it
  assert.ok(Math.abs(s.z[3] - s.z[0]) < 0.25, `temperament still dominates: ${s.z[3]} vs ${s.z[0]}`);
  // observing is pure: the old watcher is untouched
  const before = freshWatcher();
  const after = observeField(before, mixed);
  assert.equal(before.seen, 0);
  assert.equal(after.seen, 1);
  assert.notEqual(before, after);
  assert.equal(observeField(null, mixed).seen, 1);
  assert.equal(observeField(freshWatcher(), null).seen, 1);
});

test('the +1 coasts on a quiet cube and acts on a steepening gradient', () => {
  const quiet = surface(freshWatcher(), flat(0.5));
  assert.equal(select(quiet, open()).mode, MODE.COAST);
  const torn = surface(freshWatcher(), flat(0).map((f, i) => ({ ...f, h: i & 1 ? 1 : 0 })));
  assert.ok(torn.grad >= COAST);
  assert.equal(select(torn, open()).mode, MODE.ACT);
});

test('selection picks exactly one open organ, never a refusing one, and answers -1 when none is open', () => {
  const s = surface(freshWatcher(), flat(0.4));
  const outs = open();
  outs[2].refused = true; outs[5].refused = true;
  const sel = select(s, outs);
  assert.ok(sel.at >= 0 && sel.at < N);
  assert.notEqual(sel.at, 2);
  assert.notEqual(sel.at, 5);
  assert.equal(sel.scores[2], -Infinity);
  assert.equal(select(s, shut()).at, -1);
  assert.equal(select(s, []).at, -1);
  assert.equal(select(null, open()).at, -1);
  assert.equal(select(s, null).at, -1);
  // selection reads the field: an organ with better coverage and separation at equal entropy wins
  const s2 = surface(freshWatcher(), flat(0.4));
  const o2 = open();
  s2.v[6] = { ...s2.v[6], margin: 1, coverage: 1 };
  assert.equal(select(s2, o2).at, 6);
});

test('abstention returns a real null when every organ refuses, and names which path decided it', () => {
  const s = surface(freshWatcher(), flat(1));
  const a = abstain(s, shut());
  assert.equal(a.nul, true);
  assert.equal(a.why, 'coverage');
  const b = abstain(surface(freshWatcher(), flat(0.2)), open());
  assert.equal(typeof b.nul, 'boolean');
  assert.ok(b.why === '' || b.why === 'seam');
  assert.equal(abstain(null, null).nul, true);                       // nothing to read is itself a null, not an answer
});

test('the circuit closes only when the sealed quote is re-found at its sealed place', () => {
  const text = 'one. two. the keeper counted seven. four.';
  const read = () => text;
  const at = text.indexOf('the keeper counted seven.');
  assert.equal(returnToGround({ quote: 'the keeper counted seven.', doc: 'd', at }, read).closed, true);
  // right text, wrong offset
  const wrongPlace = returnToGround({ quote: 'the keeper counted seven.', doc: 'd', at: 0 }, read);
  assert.equal(wrongPlace.closed, false);
  assert.match(wrongPlace.why, /offset/);
  // not in the source at all
  const absent = returnToGround({ quote: 'the keeper counted nine.', doc: 'd', at: 0 }, read);
  assert.equal(absent.closed, false);
  assert.match(absent.why, /not in the source/);
  // the ground cannot be read
  assert.equal(returnToGround({ quote: 'x', doc: 'd', at: 0 }, () => null).closed, false);
  assert.equal(returnToGround({ quote: 'x', doc: 'd', at: 0 }, null).closed, false);
  assert.equal(returnToGround({ quote: 'x', doc: 'd', at: 0 }, () => { throw new Error('disk'); }).closed, false);
  // a null claimed nothing, so its circuit is closed trivially
  assert.equal(returnToGround({ quote: '', doc: '', at: -1 }, null).closed, true);
  assert.equal(returnToGround(null, null).closed, true);
});

test('the pride failure is detected once enough verdicts have been sealed, and not before', () => {
  assert.equal(MIN_GROUND, 0.9); assert.equal(MIN_SEALS, 10);
  assert.equal(prideCheck({ grounded: 2, open: 20 }).pride, true);
  assert.equal(prideCheck({ grounded: 20, open: 0 }).pride, false);
  assert.equal(prideCheck({ grounded: 1, open: 1 }).pride, false);            // too few seals to earn the verdict
  assert.equal(prideCheck({ grounded: 0, open: 0 }).closedShare, 1);
  assert.equal(prideCheck(null).pride, false);
  assert.equal(prideCheck({ grounded: 'x', open: 'y' }).n, 0);
  // exactly at the floor is not a failure; below it is
  assert.equal(prideCheck({ grounded: 90, open: 10 }).pride, false);
  assert.equal(prideCheck({ grounded: 89, open: 11 }).pride, true);
});

test('the verdicts and modes are the four the organism can return', () => {
  assert.deepEqual(Object.values(VERDICT).sort(), ['null', 'pending', 'pride', 'spoke']);
  assert.deepEqual(Object.values(MODE).sort(), ['act', 'coast']);
});

test('the gradient is the ROOT MEAN SQUARE over twelve edges, not their total', () => {
  // one vertex a full step above a flat cube: three edges at 0.5, nine at 0. sq = 0.75, so the RMS is exactly 0.25.
  const one = flat(0.5).map((f, i) => ({ ...f, h: i === 0 ? 1 : 0.5 }));
  const g = gradient(one);
  assert.equal(Math.round(g.norm * 1e12) / 1e12, 0.25, `the norm must be the RMS of twelve edges, got ${g.norm}`);
  // a full tear along axis 0: every one of its four edges is a whole step, the other eight are flat. sq = 4, RMS = sqrt(4/12).
  const torn = flat(0).map((f, i) => ({ ...f, h: i & 1 ? 1 : 0 }));
  const t = gradient(torn);
  assert.equal(Math.round(t.norm * 1e9) / 1e9, Math.round(Math.sqrt(4 / 12) * 1e9) / 1e9, `expected sqrt(4/12), got ${t.norm}`);
  assert.equal(t.byAxis[0], 1, 'every edge of a fully torn axis is a whole step');
  // AND EACH AXIS IS ITS OWN FOUR EDGES. Tear a single edge of axis 2 and only axis 2 moves.
  const oneEdge = flat(0.5).map((f, i) => ({ ...f, h: i === 4 ? 1 : 0.5 }));
  const e = gradient(oneEdge);
  assert.ok(e.byAxis[2] > 0, 'the axis the tear is on must register it');
  assert.equal(Math.round(e.byAxis[2] * 1e12) / 1e12, Math.round(Math.sqrt(0.25 / 4) * 1e12) / 1e12);
  // vertex 4 also touches axis 0 (4^1=5) and axis 1 (4^2=6), so those move too — but by the same single edge each
  assert.equal(Math.round(e.byAxis[0] * 1e12) / 1e12, Math.round(e.byAxis[2] * 1e12) / 1e12);
});

test('every axis group holds its own four edges, edge zero included', () => {
  // tear ONLY the edge between 000 and 001 (axis 0, the first edge in the list) by raising 001 alone
  const first = flat(0.5).map((f, i) => ({ ...f, h: i === 1 ? 1 : 0.5 }));
  const g = gradient(first);
  assert.ok(g.byAxis[0] > 0, 'axis 0 must register the tear on its first edge — it must not be dropped from the group');
  assert.equal(Math.round(g.byAxis[0] * 1e12) / 1e12, Math.round(Math.sqrt(0.25 / 4) * 1e12) / 1e12);
  assert.equal(EDGES[0][0], 0); assert.equal(EDGES[0][1], 1); assert.equal(EDGES[0][2], 0);
  // the four edges of each axis, counted from the frozen list, are exactly four and no index repeats
  const used = new Set();
  for (const [a, b, i] of EDGES) { const key = `${a}-${b}`; assert.ok(!used.has(key)); used.add(key); assert.ok(a < b); assert.equal(a ^ b, 1 << i); }
  assert.equal(used.size, 12);
});

test('a cube with nothing confident in it has no coherence — not a division by zero', () => {
  // every organ at maximum entropy: (1 − h)·mass is zero everywhere, so there is no confident mass to concentrate
  const s = surface(freshWatcher(), flat(1));
  assert.equal(s.C, 0, `an empty cube must have no coherence, got ${s.C}`);
  assert.ok(Number.isFinite(s.dS), `ΔS became ${s.dS}`);
  // and with no mass at all
  const noMass = flat(0.2).map((f) => ({ ...f, mass: 0 }));
  assert.equal(surface(freshWatcher(), noMass).C, 0);
  assert.ok(Number.isFinite(surface(freshWatcher(), noMass).dS));
});

test('the coasting line is <, not <=: a cube exactly AT the line acts', () => {
  // one vertex a step above a flat cube gives a gradient of exactly 0.25, which is COAST
  const atLine = flat(0.5).map((f, i) => ({ ...f, h: i === 0 ? 1 : 0.5 }));
  const s = surface(freshWatcher(), atLine);
  assert.equal(Math.round(s.grad * 1e12) / 1e12, COAST, 'the crafted cube must sit exactly on the coasting line');
  assert.equal(select(s, open()).mode, MODE.ACT, 'a cube exactly at the line must act: below it coasts, at it does not');
  // and just under it coasts
  const under = flat(0.5).map((f, i) => ({ ...f, h: i === 0 ? 0.99 : 0.5 }));
  assert.ok(surface(freshWatcher(), under).grad < COAST);
  assert.equal(select(surface(freshWatcher(), under), open()).mode, MODE.COAST);
});

test('coasting and acting are different decisions, not the same one twice', () => {
  // an organ that looks confident on the very axis the cube is tearing along: coasting gives it the floor, acting does not
  const fields = flat(0.5).map((f, i) => ({ ...f, h: i === 3 ? 0.0 : i === 1 || i === 2 || i === 7 ? 1 : 0.5, margin: i === 3 ? 1 : 0.1, coverage: 0.9 }));
  const s = surface(freshWatcher(), fields);
  assert.ok(s.grad >= COAST, `the cube must be torn for this test, grad ${s.grad}`);
  const acting = select(s, open());
  // the same field read below the coasting line: force it by flattening the tear
  const calm = flat(0.5).map((f, i) => ({ ...f, h: i === 3 ? 0.49 : 0.5, margin: i === 3 ? 1 : 0.1, coverage: 0.9 }));
  const cs = surface(freshWatcher(), calm);
  assert.ok(cs.grad < COAST);
  const coasting = select(cs, open());
  assert.equal(coasting.mode, MODE.COAST);
  assert.equal(acting.mode, MODE.ACT);
  // acting must change the scores, or there is no second decision at all
  assert.notEqual(JSON.stringify(acting.scores), JSON.stringify(coasting.scores), 'acting and coasting produced identical scores');
  // the tear penalty must actually bite: an organ beside torn neighbours scores lower when acting than its base would
  const base = s.z[3] + s.v[3].margin + s.v[3].coverage;
  assert.ok(acting.scores[3] < base, `acting did not penalise an organ beside a tear: ${acting.scores[3]} vs base ${base}`);
});

test('a tie goes to the lower vertex, and a cube with no voice scores nothing', () => {
  const s = surface(freshWatcher(), flat(0.4));
  const outs = open();
  // every organ identical: the first must take the floor, so the choice is deterministic across machines
  const sel = select(s, outs);
  assert.equal(sel.at, 0, 'a tie must go to the lower vertex, or two machines disagree about who spoke');
  // and when nobody may speak, the score is nothing, not minus infinity leaking into a receipt
  const none = select(s, shut());
  assert.equal(none.at, -1);
  assert.equal(none.score, 0, `a silent cube reported a score of ${none.score}`);
  assert.ok(Number.isFinite(none.score));
});

test('the circuit closes on a quote at the very start of a document', () => {
  const text = 'the keeper counted seven. and then the rest.';
  const read = (id) => (id === 'd.txt' ? text : null);
  const r = returnToGround({ quote: 'the keeper counted seven.', doc: 'd.txt', at: 0 }, read);
  assert.equal(r.closed, true, 'a quote at offset zero was reported as absent from its own source');
  assert.equal(r.at, 0);
});

test('the ground is read for the document that was SEALED, not for whatever comes to hand', () => {
  const docs = { 'a.txt': 'the heron stood in the water.', 'b.txt': 'the badger left the holt.' };
  const read = (id) => (Object.prototype.hasOwnProperty.call(docs, id) ? docs[id] : null);
  // a quote that is in b but sealed against a must NOT close: the watcher has to go to the named document
  const wrong = returnToGround({ quote: 'the badger left the holt.', doc: 'a.txt', at: 0 }, read);
  assert.equal(wrong.closed, false, 'the quote was found in some other document and the circuit closed anyway');
  assert.equal(returnToGround({ quote: 'the badger left the holt.', doc: 'b.txt', at: 0 }, read).closed, true);
  // an unnamed document is named as unnamed in the reason, rather than silently blank
  const unnamed = returnToGround({ quote: 'x', doc: '', at: 0 }, read);
  assert.equal(unnamed.closed, false);
  assert.match(unnamed.why, /unnamed/, `the reason must say which source could not be read: "${unnamed.why}"`);
  const named = returnToGround({ quote: 'x', doc: 'missing.txt', at: 0 }, read);
  assert.match(named.why, /missing\.txt/, `the reason must name the document: "${named.why}"`);
});

test('the pride line is >=, not >: the tenth seal earns the verdict', () => {
  assert.equal(prideCheck({ grounded: 0, open: 10 }).pride, true, 'ten seals must be enough to earn the verdict');
  assert.equal(prideCheck({ grounded: 0, open: 9 }).pride, false, 'nine must not be');
  assert.equal(prideCheck({ grounded: 1, open: 9 }).pride, true);
  // counts that are not numbers read as nothing, never as NaN
  for (const bad of [NaN, 'x', null, undefined, Infinity, {}]) {
    const p = prideCheck({ grounded: bad, open: bad });
    assert.ok(Number.isFinite(p.closedShare), `closedShare became ${p.closedShare}`);
    assert.ok(Number.isFinite(p.n));
    assert.equal(p.pride, false, 'a watcher we know nothing about must not be accused');
  }
  assert.equal(prideCheck({ grounded: 5, open: NaN }).n, 5);
});
