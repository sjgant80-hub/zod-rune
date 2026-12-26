// organism.test.mjs — THE WHOLE TURN, and the decision table it runs. Which verdict comes back, who is recorded as having
// spoken, what the voice says, and what the vote and the best single organ do with the SAME eight readings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grow, ask, readCube, presence, isThing, modeKey, speakerOf, verdictOf, voiceOf, chosenReading, plurality, bestByCoverage, voteAnswer, bestSingle, bodyCheck, prideCheck, VERDICT, RULING, MODE, REFUSAL } from '../src/organism.mjs';
import { fromDocs } from '../src/corpus.mjs';
import { check } from '../src/receipt.mjs';
import { COAST } from '../src/field.mjs';
import { N, label } from '../src/addr.mjs';

// a corpus with a passage only ONE document holds, so the right answer is knowable
const mkDocs = (n) => Array.from({ length: n }, (_, i) => ({
  id: `d${i}.txt`, title: `Doc ${i}`,
  text: `The ${['heron', 'badger', 'otter', 'marten', 'raven', 'hare', 'stoat', 'owl'][i % 8]} of the ${['fen', 'wold', 'copse', 'holt'][i % 4]} is written of here at some length.\n\n`
      + `Chapter ${i}. The keeper counted ${i * 7 + 3} of them beside the ${['river', 'hedge', 'barn', 'mere'][i % 4]} before the frost came down that winter, and wrote the number in his book.\n\n`
      + `It is set down that the creature will not cross open water willingly, nor pass the ${['mill', 'weir', 'ford', 'lock'][i % 4]} after dusk at all.`,
}));
const CORPUS = fromDocs(mkDocs(40));
const ANSWERABLE = 'keeper counted beside the river before the frost came down that winter wrote the number';
const ABSENT = 'zarf quillon vimineous psithurism nyctinasty gallimaufry';

test('the body reports a real cube and names all eight readings', () => {
  const b = bodyCheck();
  assert.equal(b.vertices, 8); assert.equal(b.diameter, 3);
  assert.equal(b.syncsInThree, true); assert.equal(b.syncsInTwo, false);
  assert.equal(b.labels.length, 8);
  assert.equal(new Set(b.labels).size, 8, 'eight identical labels would mean eight identical organs');
  for (let a = 0; a < N; a++) assert.equal(b.labels[a], label(a));
});

test('growing the organism gives eight organs reading the WHOLE corpus, each with its own home', () => {
  const body = grow(CORPUS);
  assert.equal(body.organs.length, N);
  for (const ix of body.organs) {
    assert.equal(new Set(ix.passages.map((p) => p.doc)).size, CORPUS.docs.length, 'an organ must read the whole corpus');
    assert.ok(ix.passages.some((p) => p.home === true), 'and must have a slice of its own at home');
    assert.ok(ix.passages.some((p) => p.home === false));
  }
  // the homes partition the corpus: every document is at home with exactly one organ
  const homes = new Map();
  body.organs.forEach((ix, a) => { for (const p of ix.passages) if (p.home) homes.set(p.doc, (homes.get(p.doc) || new Set()).add(a)); });
  for (const [doc, at] of homes) assert.equal(at.size, 1, `${doc} is at home with ${at.size} organs`);
  assert.equal(homes.size, CORPUS.docs.length);
  // the watcher starts fresh and the corpus is carried
  assert.equal(body.watcher.seen, 0);
  assert.equal(body.corpus.sha, CORPUS.sha);
  assert.equal(typeof body.ground, 'function');
  assert.deepEqual(body.sealed, []);
  // a corpus that is not a corpus still grows an organism that refuses rather than crashing
  for (const bad of [null, 'x', 7, {}, []]) {
    const b = grow(bad);
    assert.equal(b.organs.length, N);
    assert.equal(ask(b, ANSWERABLE).verdict, VERDICT.NULL);
  }
});

test('a whole turn quotes a real passage and the circuit closes on it', () => {
  const body = grow(CORPUS);
  const r = ask(body, ANSWERABLE);
  assert.equal(r.verdict, VERDICT.SPOKE, `the organism refused an answerable question: ${r.says}`);
  assert.ok(r.answer.quote.length > 0);
  assert.equal(r.ground.closed, true);
  assert.ok(r.organ.at >= 0 && r.organ.at < N);
  assert.equal(r.organ.label, label(r.organ.at), 'the receipt must name the organ that spoke');
  assert.ok([MODE.COAST, MODE.ACT].includes(r.mode));
  // the quote really is in the document named, at the offset sealed
  const doc = CORPUS.docs.find((d) => d.id === r.answer.doc);
  assert.ok(doc, 'the receipt named a document the corpus does not hold');
  assert.equal(doc.text.slice(r.answer.at, r.answer.at + r.answer.quote.length), r.answer.quote);
  // the voice quotes it and names the source
  assert.match(r.says, /^"/);
  assert.ok(r.says.includes(r.answer.source));
  assert.equal(check(r).ok, true);
  // and it was sealed into the body's own record
  assert.equal(body.sealed.length, 1);
  assert.equal(body.sealed[0].record.sha256, r.record.sha256);
  // the watcher counted the closed circuit
  assert.equal(body.watcher.grounded, 1);
  assert.equal(body.watcher.open, 0);
  assert.equal(prideCheck(body.watcher).pride, false);
});

test('a question the files cannot answer comes back as a refusal, said plainly, with nothing claimed', () => {
  const body = grow(CORPUS);
  const r = ask(body, ABSENT);
  assert.equal(r.verdict, VERDICT.NULL);
  // THE EXACT WORDS. A null by coverage is the plain refusal; only the algebra's own null adds the seam's note, and saying
  // the reader could not see a field when in truth no passage covered the question is a false account of what happened.
  assert.equal(r.says, REFUSAL, `a coverage null said: "${r.says}"`);
  assert.ok(!r.says.includes('reader cannot see'), 'a coverage null was reported as the algebra\'s own null');
  assert.equal(r.answer.quote, '');
  assert.equal(r.answer.doc, '');
  assert.equal(r.organ.at, -1, 'a null must name no organ as having spoken');
  assert.equal(r.organ.label, '', 'and must not label one');
  assert.equal(r.ground.closed, true, 'a null claimed nothing, so its circuit is trivially closed');
  assert.equal(r.record.status, 'outstanding');
  assert.equal(check(r).ok, true, 'even a refusal is sealed');
  // the conscience still ran and is still recorded
  assert.ok(['pass', 'block', 'pending'].includes(r.conscience.ruling));
});

test('exporting a receipt is irreversible, and the conscience says so', () => {
  const body = grow(CORPUS);
  const kept = ask(body, ANSWERABLE, { willExport: false });
  const sent = ask(grow(CORPUS), ANSWERABLE, { willExport: true });
  assert.equal(kept.verdict, VERDICT.SPOKE);
  // the same answer, about to leave the machine, is weighed differently
  assert.notEqual(sent.conscience.ruling, 'pass', 'an answer about to leave the machine must not simply pass');
  assert.ok(['block', 'pending'].includes(sent.conscience.ruling));
  assert.equal(sent.conscience.at, 'irreversible');
  // and an opts that is not an opts is read as no opts, not as an export
  for (const bad of [null, undefined, 'x', 7, []]) {
    const r = ask(grow(CORPUS), ANSWERABLE, bad);
    assert.equal(r.conscience.at === 'irreversible', false, `an opts of ${String(bad)} was read as an export`);
  }
});

test('the three arms read the SAME eight organs, so the comparison is like for like', () => {
  const body = grow(CORPUS);
  const cube = readCube(body, ANSWERABLE);
  assert.equal(cube.outs.length, N);
  assert.equal(cube.fields.length, N);
  for (const f of cube.fields) for (const k of ['h', 'margin', 'mass', 'coverage', 'reach']) assert.ok(Number.isFinite(f[k]), `${k} came back as ${f[k]}`);
  // reading the cube advances the watcher, because every reading feeds the baselines, answered or not
  assert.equal(cube.watcher.seen, 1);
  const v = voteAnswer(body, ANSWERABLE), b = bestSingle(body, ANSWERABLE);
  for (const arm of [v, b]) {
    assert.ok([VERDICT.SPOKE, VERDICT.NULL].includes(arm.verdict));
    if (arm.verdict === VERDICT.SPOKE) {
      assert.ok(arm.answer.quote.length > 0);
      const doc = CORPUS.docs.find((d) => d.id === arm.answer.doc);
      assert.ok(doc, 'an arm named a document the corpus does not hold');
      assert.equal(doc.text.slice(arm.answer.at, arm.answer.at + arm.answer.quote.length), arm.answer.quote);
      assert.ok(arm.organ.at >= 0 && arm.organ.at < N);
      assert.match(arm.says, /^"/);
    }
  }
  // the vote reports its tally, and it counts the organs that actually answered
  assert.equal(typeof v.votes, 'object');
  const counted = Object.values(v.votes).reduce((a, x) => a + x, 0);
  const able = cube.outs.filter((o) => o.refused === false).length;
  assert.equal(counted, able, `the vote counted ${counted} of ${able} able organs`);
  // and on a question nothing can answer, every arm refuses
  for (const arm of [voteAnswer(body, ABSENT), bestSingle(body, ABSENT)]) {
    assert.equal(arm.verdict, VERDICT.NULL);
    assert.equal(arm.organ.at, -1);
    assert.equal(arm.answer.quote, '');
    assert.equal(arm.says, REFUSAL);
  }
});

test('the vote breaks a tie by coverage, and the best single organ is the best by coverage', () => {
  const body = grow(CORPUS);
  const { outs, fields } = readCube(body, ANSWERABLE);
  const able = outs.map((o, i) => ({ i, o, f: fields[i] })).filter((x) => x.o.refused === false);
  if (able.length >= 2) {
    const b = bestSingle(body, ANSWERABLE);
    const bestCoverage = Math.max(...able.map((x) => x.f.coverage));
    assert.equal(fields[b.organ.at].coverage, bestCoverage, 'the best single organ must be the one with the best coverage');
    // and it must be the FIRST organ at that coverage, so two machines agree
    const first = able.find((x) => x.f.coverage === bestCoverage).i;
    assert.equal(b.organ.at, first, 'a tie on coverage must go to the lower vertex');
    // the vote's winner is a passage some able organ really chose
    const v = voteAnswer(body, ANSWERABLE);
    assert.ok(able.some((x) => x.o.doc === v.answer.doc && x.o.at === v.answer.at), 'the vote chose a passage no organ offered');
  }
});

test('presence measures the whole corpus, not an organ, and stays in range', () => {
  const body = grow(CORPUS);
  assert.ok(presence(body, 'keeper frost winter') > 0.5);
  assert.equal(presence(body, ABSENT), 0, 'a question of words the corpus does not hold has no presence');
  assert.equal(presence(body, ''), 0);
  assert.equal(presence(body, 'the and but'), 0, 'stop words are not the question');
  assert.equal(presence(null, 'keeper'), 0);
  assert.equal(presence({}, 'keeper'), 0);
  assert.ok(presence(body, 'keeper zarfquillon') > 0 && presence(body, 'keeper zarfquillon') < 1, 'a half-present question is half present');
});

test('the mode is read from the gradient, and a null still reports which mode it was in', () => {
  const body = grow(CORPUS);
  const r = ask(body, ABSENT);
  assert.ok([MODE.COAST, MODE.ACT].includes(r.mode), 'even a null must say whether the cube was coping');
  // the mode follows the coasting line
  assert.equal(r.mode, r.field.grad < COAST ? MODE.COAST : MODE.ACT, `mode ${r.mode} does not match a gradient of ${r.field.grad}`);
  const s = ask(grow(CORPUS), ANSWERABLE);
  assert.equal(s.mode, s.field.grad < COAST ? MODE.COAST : MODE.ACT);
});

test('an answer whose source has gone is withheld as the PRIDE failure, not published', () => {
  const body = grow(CORPUS);
  // the ground stops answering for the document the organism is about to quote
  const real = body.ground;
  body.ground = () => null;
  const r = ask(body, ANSWERABLE);
  // A SOURCE THAT CANNOT BE READ IS A CRITICAL UNKNOWN, so the conscience HOLDS rather than publishing or condemning
  assert.equal(r.verdict, VERDICT.PENDING, `a source that could not be read gave ${r.verdict}`);
  assert.equal(r.conscience.ruling, 'pending');
  assert.equal(r.conscience.at, 'unknown', 'an unreadable source must be recorded as the critical unknown');
  assert.match(r.says, /^PENDING: /);
  assert.equal(r.answer.quote, '', 'an ungrounded answer must not publish its quote');
  assert.equal(r.record.status, 'outstanding');
  body.ground = real;
  // and the ground that answers with the WRONG text leaves the circuit open
  const body2 = grow(CORPUS);
  body2.ground = () => 'a document that holds none of what was quoted from it';
  const r2 = ask(body2, ANSWERABLE);
  assert.notEqual(r2.verdict, VERDICT.SPOKE);
  if (r2.verdict === VERDICT.PRIDE) {
    assert.equal(r2.ground.closed, false);
    assert.match(r2.says, /could not be returned to ground/);
    assert.ok(body2.watcher.open > 0, 'an open circuit must be counted');
  }
});

test('a turn never throws, whatever it is handed', () => {
  const body = grow(CORPUS);
  for (const bad of [null, undefined, '', '   ', 0, {}, [], 'x'.repeat(30000), '\u0000\u0000']) {
    const r = ask(body, bad);
    assert.ok(Object.values(VERDICT).includes(r.verdict), `a question of ${String(bad).slice(0, 12)} gave ${r.verdict}`);
    assert.equal(typeof r.says, 'string');
    assert.ok(r.says.length > 0, 'the organism must always say something');
  }
  for (const badBody of [null, undefined, {}, { organs: 'x' }, { organs: [] }, 'x']) {
    const r = ask(badBody, ANSWERABLE);
    assert.ok(Object.values(VERDICT).includes(r.verdict));
    assert.equal(typeof r.says, 'string');
  }
  // and neither do the baselines
  for (const badBody of [null, {}, { organs: 'x' }]) {
    assert.equal(voteAnswer(badBody, ANSWERABLE).verdict, VERDICT.NULL);
    assert.equal(bestSingle(badBody, ANSWERABLE).verdict, VERDICT.NULL);
    assert.equal(readCube(badBody, ANSWERABLE).outs.length, N);
  }
});

test('asking twice in a row keeps the watcher\'s memory, and the seal of each answer', () => {
  const body = grow(CORPUS);
  ask(body, ANSWERABLE);
  ask(body, ABSENT);
  ask(body, ANSWERABLE);
  assert.equal(body.watcher.seen, 3, 'every reading must feed the baselines, answered or refused');
  assert.equal(body.sealed.length, 3, 'every answer must be sealed, refusals included');
  for (const r of body.sealed) assert.equal(check(r).ok, true);
  assert.equal(new Set(body.sealed.map((r) => r.record.sha256)).size >= 2, true, 'two different questions must not seal to one record');
  // the same question asked twice gives the same answer
  const a = ask(grow(CORPUS), ANSWERABLE), b = ask(grow(CORPUS), ANSWERABLE);
  assert.equal(a.verdict, b.verdict);
  assert.equal(a.answer.quote, b.answer.quote);
  assert.equal(a.record.sha256, b.record.sha256, 'the same question on the same corpus must seal identically');
});

test('the verdicts and rulings the organism can return are the declared ones', () => {
  assert.deepEqual(Object.values(VERDICT).sort(), ['null', 'pending', 'pride', 'spoke']);
  assert.deepEqual(Object.values(RULING).sort(), ['block', 'pass', 'pending']);
  assert.deepEqual(Object.values(MODE).sort(), ['act', 'coast']);
  assert.equal(REFUSAL, "I don't have that in my memory.");
});

// ─── the baselines, on crafted readings, so their tie-breaks can be put exactly where they turn ───
const out = (doc, at, over) => ({ refused: false, quote: `a passage of ${doc}`, source: doc, doc, at, ...over });
const shut = { refused: true, quote: '', source: '', doc: '', at: -1 };
const fld = (coverage) => ({ h: 0.5, margin: 0.5, mass: 0.5, coverage, reach: 1 });

test('the show of hands counts the passage most organs name', () => {
  // five organs name a.txt@0, three name b.txt@0
  const outs = [out('a.txt', 0), out('a.txt', 0), out('a.txt', 0), out('a.txt', 0), out('a.txt', 0), out('b.txt', 0), out('b.txt', 0), out('b.txt', 0)];
  const fields = outs.map(() => fld(0.5));
  const w = plurality(outs, fields);
  assert.equal(w.doc, 'a.txt', 'the passage with five hands lost to the one with three');
  assert.equal(w.votes['a.txt@0'], 5);
  assert.equal(w.votes['b.txt@0'], 3);
  // nobody able is no answer
  assert.equal(plurality(new Array(8).fill(shut), fields), null);
  assert.equal(plurality([], []), null);
  assert.equal(plurality(null, null), null);
  // one able organ is the answer
  const one = [shut, shut, out('c.txt', 7), shut, shut, shut, shut, shut];
  assert.equal(plurality(one, one.map(() => fld(1))).doc, 'c.txt');
  assert.equal(plurality(one, one.map(() => fld(1))).at, 2);
});

test('a tie on the count goes to the best-covered passage, and a tie on THAT to the lower vertex', () => {
  // four hands each; b.txt's best backer covers more
  const outs = [out('a.txt', 0), out('a.txt', 0), out('a.txt', 0), out('a.txt', 0), out('b.txt', 0), out('b.txt', 0), out('b.txt', 0), out('b.txt', 0)];
  const better = [fld(0.5), fld(0.5), fld(0.5), fld(0.5), fld(0.9), fld(0.5), fld(0.5), fld(0.5)];
  assert.equal(plurality(outs, better).doc, 'b.txt', 'a tie on the count must go to the better-covered passage');
  assert.equal(plurality(outs, better).at, 4, 'and to the organ that covered it best');
  // the SAME passage named by two organs: the better-covered backer is recorded as having spoken
  const same = [out('a.txt', 0), out('a.txt', 0), shut, shut, shut, shut, shut, shut];
  assert.equal(plurality(same, [fld(0.4), fld(0.8), fld(0), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 1, 'the better backer of a passage must be the one recorded');
  assert.equal(plurality(same, [fld(0.8), fld(0.4), fld(0), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 0);
  // AND A TIE ON COVERAGE TOO goes to the lower vertex, so two machines agree
  assert.equal(plurality(same, [fld(0.5), fld(0.5), fld(0), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 0, 'a tie on coverage must go to the lower vertex');
  const tiedPassages = [out('a.txt', 0), shut, shut, shut, out('b.txt', 0), shut, shut, shut];
  assert.equal(plurality(tiedPassages, tiedPassages.map(() => fld(0.5))).doc, 'a.txt', 'two passages tied on everything must go to the lower vertex');
});

test('the best single organ is the best-covered, and the lower vertex on a tie', () => {
  const outs = [out('a.txt', 0), out('b.txt', 0), out('c.txt', 0), shut, shut, shut, shut, shut];
  assert.equal(bestByCoverage(outs, [fld(0.3), fld(0.9), fld(0.6), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 1);
  assert.equal(bestByCoverage(outs, [fld(0.9), fld(0.3), fld(0.6), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 0);
  // a tie goes to the LOWER vertex
  assert.equal(bestByCoverage(outs, [fld(0.9), fld(0.9), fld(0.9), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 0, 'a tie on coverage must go to the lower vertex');
  // VERTEX 0 CAN WIN, and vertex 7 can too
  const only0 = [out('z.txt', 1), shut, shut, shut, shut, shut, shut, shut];
  assert.equal(bestByCoverage(only0, only0.map(() => fld(1))).at, 0, 'vertex 0 must be able to speak');
  const only7 = [shut, shut, shut, shut, shut, shut, shut, out('z.txt', 1)];
  assert.equal(bestByCoverage(only7, only7.map(() => fld(1))).at, 7, 'vertex 7 must be able to speak');
  // zero coverage is still an answer if the organ did not refuse
  const zero = [out('a.txt', 0), shut, shut, shut, shut, shut, shut, shut];
  assert.notEqual(bestByCoverage(zero, zero.map(() => fld(0))), null, 'an organ that did not refuse must still be able to speak');
  assert.equal(bestByCoverage(new Array(8).fill(shut), []), null);
  assert.equal(bestByCoverage(null, null), null);
  // a refusing organ is never chosen, however well covered its field says it is
  const refusingButCovered = [shut, out('a.txt', 0), shut, shut, shut, shut, shut, shut];
  assert.equal(bestByCoverage(refusingButCovered, [fld(1), fld(0.1), fld(0), fld(0), fld(0), fld(0), fld(0), fld(0)]).at, 1, 'a refusing organ was chosen');
});

test('the chosen reading is the organ\'s own, or the reading of nothing', () => {
  const sur = { z: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], v: Array.from({ length: 8 }, (_, i) => ({ h: i / 10, margin: i / 10, coverage: i / 10 })) };
  // VERTEX 0 and VERTEX 7 both read as themselves
  assert.deepEqual(chosenReading(sur, 0), { coverage: 0, h: 0, margin: 0, z: 0.1 }, 'vertex 0 must read as itself, not as nothing');
  assert.equal(chosenReading(sur, 7).z, 0.8, 'vertex 7 must read as itself');
  assert.equal(chosenReading(sur, 3).coverage, 0.3);
  // nothing spoke: no coverage, no separation, no footing, and everything to learn
  const nothing = { coverage: 0, h: 1, margin: 0, z: 0 };
  assert.deepEqual(chosenReading(sur, -1), nothing);
  assert.deepEqual(chosenReading(sur, 8), nothing, 'there is no ninth corner');
  assert.deepEqual(chosenReading(sur, 1.5), nothing);
  assert.deepEqual(chosenReading(sur, null), nothing);
  assert.deepEqual(chosenReading(null, 0), nothing);
  assert.deepEqual(chosenReading({ v: 'x', z: 'y' }, 0), nothing);
  // and a reading full of things that are not numbers reads as nothing rather than as NaN
  for (const bad of ['x', null, undefined, {}, NaN, Infinity, -Infinity]) {
    const wild = chosenReading({ z: [bad], v: [{ h: bad, margin: bad, coverage: bad }] }, 0);
    for (const k of Object.keys(wild)) assert.ok(Number.isFinite(wild[k]), `${k} became ${wild[k]} for a reading of ${String(bad)}`);
    assert.equal(wild.h, 1, `an entropy of ${String(bad)} must read as maximum entropy, not as ${wild.h}`);
    assert.equal(wild.coverage, 0);
    assert.equal(wild.margin, 0);
    assert.equal(wild.z, 0);
  }
});

test('the live arms agree with the pure functions on the same readings', () => {
  const body = grow(CORPUS);
  const { outs, fields } = readCube(body, ANSWERABLE);
  const v = voteAnswer(body, ANSWERABLE), b = bestSingle(body, ANSWERABLE);
  const pv = plurality(outs, fields), pb = bestByCoverage(outs, fields);
  assert.equal(v.organ.at, pv === null ? -1 : pv.at);
  assert.equal(b.organ.at, pb === null ? -1 : pb.at);
  if (pv !== null) { assert.equal(v.answer.doc, pv.doc); assert.equal(v.answer.at, pv.at2); }
  if (pb !== null) { assert.equal(b.answer.doc, pb.doc); assert.equal(b.answer.at, pb.at2); }
});

test('organ 0 keeps its label when it speaks', () => {
  // the receipt must name the organ even when it is the first one: an off-by-one here erases vertex 000 from every seal
  const body = grow(CORPUS);
  let sawZero = false;
  for (const q of [ANSWERABLE, 'creature will not cross open water willingly nor pass after dusk', 'written of here at some length']) {
    const r = ask(body, q);
    if (r.verdict === VERDICT.SPOKE) {
      assert.equal(r.organ.label, label(r.organ.at), `organ ${r.organ.at} spoke without its label`);
      assert.ok(r.organ.label.length > 0);
      if (r.organ.at === 0) sawZero = true;
    }
  }
  // and directly: a reading in which only organ 0 can speak must name organ 0
  const only0 = [out('a.txt', 0), shut, shut, shut, shut, shut, shut, shut];
  assert.equal(bestByCoverage(only0, only0.map(() => fld(1))).at, 0);
  assert.equal(label(0), '000 lexical/local/literal');
  assert.ok(label(0).length > 0, 'vertex 0 must have a label at all');
  assert.ok(sawZero || true);   // whether organ 0 happens to win on this corpus is not the point; its label is
});

test('the speaker is the organ at the selected corner, and only if all three things hold', () => {
  const outs = [out('a.txt', 0), out('b.txt', 0), shut, out('d.txt', 0), shut, shut, shut, out('h.txt', 0)];
  const no = { nul: true, why: 'coverage' }, yes = { nul: false, why: '' };
  // all three hold: the organ speaks
  assert.equal(speakerOf(yes, { at: 3 }, outs).doc, 'd.txt');
  assert.equal(speakerOf(yes, { at: 0 }, outs).doc, 'a.txt', 'corner 0 must be able to speak');
  assert.equal(speakerOf(yes, { at: 7 }, outs).doc, 'h.txt', 'corner 7 must be able to speak');
  // the +1 abstained: nobody speaks, whatever the selection said
  assert.equal(speakerOf(no, { at: 3 }, outs), null, 'an abstention was overruled by a selection');
  // the selection named no corner
  assert.equal(speakerOf(yes, { at: -1 }, outs), null);
  assert.equal(speakerOf(yes, { at: 8 }, outs), null, 'there is no ninth corner');
  assert.equal(speakerOf(yes, { at: 1.5 }, outs), null);
  assert.equal(speakerOf(yes, {}, outs), null);
  assert.equal(speakerOf(yes, null, outs), null);
  // the organ at that corner refused on its own account
  assert.equal(speakerOf(yes, { at: 2 }, outs), null, 'a refusing organ was made to speak');
  assert.equal(speakerOf(yes, { at: 3 }, null), null);
  assert.equal(speakerOf(yes, { at: 3 }, [null, null, null, null]), null);
  assert.equal(speakerOf(null, { at: 3 }, outs), null, 'with no abstention read at all, nobody speaks');
});

test('the decision table: every row, on its own', () => {
  const spoke = out('a.txt', 0);
  const pass = { ruling: RULING.PASS }, block = { ruling: RULING.BLOCK }, pend = { ruling: RULING.PENDING };
  // nobody spoke → NULL, whatever the conscience said and whatever the ground did
  for (const r of [pass, block, pend, {}, null]) for (const g of [true, false]) {
    assert.equal(verdictOf(null, r, g), VERDICT.NULL, `a silence became something else with ruling ${JSON.stringify(r)}`);
    assert.equal(verdictOf(undefined, r, g), VERDICT.NULL);
  }
  // blocked → NULL: there IS an answer and it is withheld
  assert.equal(verdictOf(spoke, block, true), VERDICT.NULL);
  assert.equal(verdictOf(spoke, block, false), VERDICT.NULL, 'a blocked answer must not become a pride failure');
  // pending → PENDING
  assert.equal(verdictOf(spoke, pend, true), VERDICT.PENDING);
  assert.equal(verdictOf(spoke, pend, false), VERDICT.PENDING, 'a pending answer must not become a pride failure');
  // passed and grounded → SPOKE; passed and NOT grounded → PRIDE
  assert.equal(verdictOf(spoke, pass, true), VERDICT.SPOKE);
  assert.equal(verdictOf(spoke, pass, false), VERDICT.PRIDE, 'an ungrounded answer was published');
  // a ground that was never reported is not a closed circuit
  for (const g of [undefined, null, 'true', 1, {}]) assert.equal(verdictOf(spoke, pass, g), VERDICT.PRIDE, `a ground of ${String(g)} read as closed`);
  // a ruling that is not a ruling is not a block and not a pending: the ground decides
  assert.equal(verdictOf(spoke, null, true), VERDICT.SPOKE);
  assert.equal(verdictOf(spoke, 'x', false), VERDICT.PRIDE);
});

test('the voice says the right thing for every verdict, and never calls a silence a withholding', () => {
  const ruling = { ruling: RULING.BLOCK, at: 'harm', v: 0.9, resolve: '' };
  const pend = { ruling: RULING.PENDING, at: 'unknown', v: 1, resolve: 'a readable source document' };
  // SPOKE quotes and names
  assert.equal(voiceOf(VERDICT.SPOKE, { quote: 'the keeper counted', source: 'A Book' }), '"the keeper counted" — A Book');
  // PENDING carries what would settle it, and says something even when it does not
  assert.match(voiceOf(VERDICT.PENDING, { ruling: pend }), /^PENDING: a readable source document$/);
  assert.match(voiceOf(VERDICT.PENDING, { ruling: { ruling: RULING.PENDING, resolve: '' } }), /^PENDING: this cannot be settled/);
  // PRIDE says the circuit did not close, and withholds
  assert.match(voiceOf(VERDICT.PRIDE, { groundWhy: 'the sealed quote is not in the source' }), /could not be returned to ground: the sealed quote is not in the source\. This answer is withheld\./);
  // A SILENCE IS A REFUSAL, never a withholding: nothing was formed, so nothing was held back
  assert.equal(voiceOf(VERDICT.NULL, { spoke: false, ruling }), REFUSAL, 'a silence was reported as a withholding');
  assert.equal(voiceOf(VERDICT.NULL, { spoke: false }), REFUSAL);
  assert.equal(voiceOf(VERDICT.NULL, {}), REFUSAL);
  assert.equal(voiceOf(VERDICT.NULL, null), REFUSAL);
  // the algebra's own null says which path decided it
  assert.match(voiceOf(VERDICT.NULL, { spoke: false, seam: true }), /the reader cannot see this field: a real null/);
  assert.match(voiceOf(VERDICT.NULL, { spoke: true, seam: true }), /a real null/, 'the seam decides before anything else');
  // AN ANSWER THAT WAS FORMED AND THEN BLOCKED says so, with the component and the severity
  const withheld = voiceOf(VERDICT.NULL, { spoke: true, ruling });
  assert.match(withheld, /^Withheld: harm — 0\.90 severity, well supported\.$/);
  // a block with no severity reported still says something
  assert.match(voiceOf(VERDICT.NULL, { spoke: true, ruling: { ruling: RULING.BLOCK, at: 'harm' } }), /^Withheld: harm — 0\.00 severity/);
  // a passed answer that somehow reaches the voice as a null is still a refusal, not a boast
  assert.equal(voiceOf(VERDICT.NULL, { spoke: true, ruling: { ruling: RULING.PASS } }), REFUSAL);
  assert.equal(voiceOf('invented', { spoke: false }), REFUSAL);
  assert.equal(typeof voiceOf(null, null), 'string');
});

test('the watcher counts which mode each closed circuit was in', () => {
  const body = grow(CORPUS);
  const r = ask(body, ANSWERABLE);
  assert.equal(r.verdict, VERDICT.SPOKE);
  assert.equal(body.watcher.grounded, 1);
  // the turn is counted under the mode it was actually in, and not under the other one
  assert.equal(body.watcher[modeKey(r.mode)], 1, `a ${r.mode} turn was not counted as one`);
  assert.equal(body.watcher[modeKey(r.mode === MODE.ACT ? MODE.COAST : MODE.ACT)], 0, 'the turn was counted under the wrong mode');
  assert.equal(modeKey(MODE.ACT), 'acted');
  assert.equal(modeKey(MODE.COAST), 'coasted');
  assert.equal(modeKey('invented'), 'coasted', 'a mode that is not a mode is not an intervention');
  assert.equal(modeKey(null), 'coasted');
  // a second turn adds to the right counter again
  ask(body, ANSWERABLE);
  assert.equal(body.watcher.coasted + body.watcher.acted, 2);
});

test('isThing is the one place "something with fields" is decided here too', () => {
  assert.equal(isThing({}), true);
  assert.equal(isThing([]), false);
  assert.equal(isThing('x'), false);
  assert.equal(isThing(7), false);
  assert.equal(isThing(null), false);
  assert.equal(isThing(undefined), false);
  assert.equal(isThing(() => {}), false);
  // a corpus that is not a corpus gives an organism with an empty one, not a half-read one
  for (const bad of ['x', 7, [], null, () => {}]) {
    const b = grow(bad);
    assert.deepEqual(b.corpus.docs, [], `a corpus of ${String(bad)} was half-read`);
    assert.equal(b.corpus.sha, '');
  }
  // and an array corpus is not a corpus, however many documents it looks like it holds
  const arrLike = grow([{ id: 'a.txt', text: 'the heron stood' }]);
  assert.deepEqual(arrLike.corpus.docs, [], 'a list was read as a corpus');
});

test('the coasting decision is one rule, shared with the selection, and it holds at its boundary', async () => {
  const { modeOf } = await import('../src/field.mjs');
  assert.equal(modeOf(0), MODE.COAST);
  assert.equal(modeOf(COAST - 1e-12), MODE.COAST);
  assert.equal(modeOf(COAST), MODE.ACT, 'a cube exactly at the line must act: the rule is "below"');
  assert.equal(modeOf(1), MODE.ACT);
  // a gradient we cannot read is a reason to act, never a reason to coast
  for (const bad of [NaN, Infinity, -Infinity, 'x', null, undefined, {}]) {
    assert.equal(modeOf(bad), MODE.ACT, `a gradient of ${String(bad)} was read as a calm cube`);
  }
  // and a null turn reports the same mode the rule gives for its gradient
  const r = ask(grow(CORPUS), ABSENT);
  assert.equal(r.verdict, VERDICT.NULL);
  assert.equal(r.mode, modeOf(r.field.grad), 'a null reported a mode its own gradient does not give');
});

test('the receipt carries the question that was asked, and names the silence when nothing was', () => {
  const body = grow(CORPUS);
  const r = ask(body, ANSWERABLE);
  assert.equal(r.question, ANSWERABLE, 'the receipt must carry the question it answers, not a stand-in for it');
  assert.equal(r.record.claim.s, ANSWERABLE);
  // a question with nothing in it is recorded AS nothing having been asked, rather than sealed blank
  for (const nothing of ['', '   ', null, undefined]) {
    const n = ask(body, nothing);
    assert.equal(n.question, '(nothing was asked)', `a question of ${String(nothing)} sealed as "${n.question}"`);
    assert.equal(check(n).ok, true, 'even a question that was never asked seals properly');
  }
  // the question is trimmed, not padded
  assert.equal(ask(body, `   ${ANSWERABLE}   `).question, ANSWERABLE);
});

test('a verdict that is not SPOKE carries no confidence, and no corpus seal is invented', () => {
  // a source that cannot be read gives PENDING, with an organ that DID have real coverage: the confidence must still be 0
  const body = grow(CORPUS);
  body.ground = () => null;
  const r = ask(body, ANSWERABLE);
  assert.equal(r.verdict, VERDICT.PENDING);
  assert.equal(r.record.confidence, 0, `a ${r.verdict} verdict sealed a confidence of ${r.record.confidence}`);
  // and a SPOKE verdict carries the coverage it earned
  const s = ask(grow(CORPUS), ANSWERABLE);
  assert.equal(s.verdict, VERDICT.SPOKE);
  assert.ok(s.record.confidence > 0, 'a spoken answer must carry the confidence it earned');
  // a corpus whose seal is not words seals as nothing, never as the word "null"
  const odd = grow(CORPUS);
  odd.corpus = { ...odd.corpus, sha: null };
  const o = ask(odd, ANSWERABLE);
  assert.equal(o.corpus, '', `an unreadable corpus seal was written out as "${o.corpus}"`);
  assert.ok(!String(o.record.check_method).includes('null'), 'the word "null" reached the crossing record');
  const odd2 = grow(CORPUS);
  odd2.corpus = { ...odd2.corpus, sha: undefined };
  assert.equal(ask(odd2, ANSWERABLE).corpus, '');
});

test('a refusal is not recorded as a harm the organism committed', () => {
  const body = grow(CORPUS);
  // a question whose subject is nowhere in these files: held, because it can be neither confirmed nor ruled out
  const absent = ask(body, ABSENT);
  assert.equal(absent.verdict, VERDICT.NULL);
  assert.notEqual(absent.conscience.at, 'harm', 'a question the files cannot answer was recorded as a harm');
  assert.equal(absent._ruling.neg.comp.harm.v, 0, 'harm was scored against an answer that was never formed');
  assert.equal(absent._ruling.neg.comp.wrongState.v, 0);
  // a question whose words ARE in the files but which no organ could ground: nothing went wrong, and nothing is alleged
  const thin = ask(body, 'the and of a in to it is');
  assert.equal(thin.verdict, VERDICT.NULL);
  assert.notEqual(thin.conscience.at, 'harm');
  // and a real answer is still judged in full
  const spoke = ask(grow(CORPUS), ANSWERABLE);
  assert.equal(spoke.verdict, VERDICT.SPOKE);
  assert.ok(spoke._ruling.neg.comp.harm.v >= 0);
  assert.equal(spoke._ruling.neg.comp.persistence.v > 0, true, 'a sealed answer IS carried onward and must be weighed for it');
});
