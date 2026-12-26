// claims.test.mjs — the bars themselves. A claim with no run behind it is PENDING; a claim reads only the recorded run; and
// each bar's verdict turns on the thing it says it turns on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLAIMS, RECORDS, eightCounts, scopeSplit, rises, falls, reported, isThing, answered, measured, whole, verdicts, receipts } from '../src/claims.mjs';

const ok = () => ({
  sealed: {
    body: { vertices: 8, diameter: 3, syncsInThree: true, syncsInTwo: false },
    organPassages: [388534, 388534, 50757, 50757, 388534, 388534, 50757, 50757],
    answerable: { organism: { n: 160, right: 150, pct: 93.75 }, vote: { n: 160, right: 140, pct: 87.5 }, best: { n: 160, right: 140, pct: 87.5 } },
    mustRefuse: { organism: { n: 80, right: 80, pct: 100 }, vote: { n: 80, right: 80, pct: 100 } },
    mcnemar: { organismOnly: 12, voteOnly: 2, p: 0.013, margin: 10 },
    disagreement: { answerable: 160, twoOrMoreAble: 120, agree: 60, disagree: 60 },
  },
  wire: {
    lan: '192.168.0.4', distinctPids: 9, overBudgetRefused: true,
    routing: [{ to: '001', distance: 1, arrived: true, hops: 1 }, { to: '011', distance: 2, arrived: true, hops: 2 }, { to: '111', distance: 3, arrived: true, hops: 3 }],
    centreStats: { watcher: { grounded: 3, open: 0 } },
  },
  organs: {
    fold: { liveDepth: 0, liveFit: true, liveSignal: 1, foldedCaught: true, foldedWhy: 'carrying an index of the corpus', unfoldRestores: true },
    nativeNull: { blind: Array.from({ length: 4 }, () => ({ nonZero: true, annihilates: true, seam: { nul: true }, gated: { nul: true } })) },
    conscience: { perfectPositiveBlocked: { ruling: 'block', at: 'irreversible', severity: 0.7, support: 1, positive: 1 }, pendingCase: { ruling: 'pending', at: 'unknown', resolve: 'a readable source document' }, positiveCanCompensate: false },
    immune: { heldOrdinaryAdmittedPct: 100, scriptedStoppedPct: 100, randomStoppedPct: 100, credentialCannotSave: { same: true, verdictNoCred: 'ISOLATE', verdictPerfectCred: 'ISOLATE' } },
    sleep: { inert: true, allBadHeld: true, badInjected: 4, held: 4, quarantined: 64 },
    receipt: { wellFormed: true, rederives: true, tamperRefused: true, openCircuitDetected: true, prideDetected: true },
  },
  cost: { shareOfMedianPct: 2.1, shareOfCheapestPct: 2.4, shareOfAllEightPct: 0.3, medianOrganMs: 0.37, plusOneMs: 0.0078, arithmetic: { total: 378 } },
  fold: {
    rows: [
      { n: 0, name: 'document', density: 1, signal: 1, product: 1 },
      { n: 1, name: 'passage', density: 1, signal: 1, product: 1 },
      { n: 2, name: 'posting', density: 1.54, signal: 0.241, product: 0.371 },
      { n: 3, name: 'field', density: 27.1, signal: 0.017, product: 0.448 },
    ],
    ratios: { density: [1, 1.54, 17.6], signal: [1, 0.241, 0.069], product: [1, 0.371, 1.206] },
    realFoldDensityRatio: 1.54,
    verdicts: [
      { id: 'F1', says: 'At depth zero the product reads exactly 1.', held: true, detail: 'the product at depth 0 is 1.000000' },
      { id: 'F2', says: 'The product reads 1 at every depth.', held: false, detail: 'products by depth: 1.0000, 1.0000, 0.3713, 0.4479 — outside 1 ± 0.15' },
    ],
  },
});

test('there are twenty-two bars, each with an id, a name, a bar in words and a test', () => {
  assert.equal(CLAIMS.length, 22);
  assert.deepEqual(CLAIMS.map((c) => c.id), Array.from({ length: 22 }, (_, i) => `C${i + 1}`));
  for (const c of CLAIMS) {
    assert.ok(c.name.length > 5);
    assert.ok(c.bar.length > 20, `${c.id} has no bar in words`);
    assert.equal(typeof c.test, 'function');
  }
});

test('with no run every claim is PENDING: never passed, never failed, by default', () => {
  for (const run of [null, undefined, {}, 'x', 0, [], { sealed: null }, { organs: {} }]) {
    const v = verdicts(run);
    assert.equal(v.length, 22);
    assert.ok(v.every((x) => x.pass === null), `a run of ${JSON.stringify(run)} produced a verdict`);
    assert.deepEqual(receipts(run), []);
  }
});

test('a complete, passing run meets every bar', () => {
  const v = verdicts(ok());
  const failed = v.filter((x) => x.pass !== true);
  assert.deepEqual(failed.map((x) => `${x.id}: ${x.result}`), [], 'a run built to meet every bar did not');
});

test('C1 turns on the cube really being a cube', () => {
  for (const [k, bad] of [['vertices', 7], ['diameter', 2], ['syncsInThree', false], ['syncsInTwo', true]]) {
    const r = ok(); r.sealed.body[k] = bad;
    assert.equal(verdicts(r).find((x) => x.id === 'C1').pass, false, `C1 passed with ${k} = ${bad}`);
  }
});

test('C2 turns on nine distinct process ids, and eight threads would not pass it', () => {
  for (const bad of [1, 8, 0]) { const r = ok(); r.wire.distinctPids = bad; assert.equal(verdicts(r).find((x) => x.id === 'C2').pass, false, `C2 passed with ${bad} pids`); }
  // but a MISSING count is pending, not a failure: we did not measure it, so we have not failed it
  const r = ok(); r.wire.distinctPids = null;
  assert.equal(verdicts(r).find((x) => x.id === 'C2').pass, null);
});

test('C3 turns on a packet arriving in exactly its Hamming distance, and on an over-budget packet being refused', () => {
  const r1 = ok(); r1.wire.routing[2].hops = 1;                    // arrived in one hop: it was dialled, not routed
  assert.equal(verdicts(r1).find((x) => x.id === 'C3').pass, false);
  const r2 = ok(); r2.wire.overBudgetRefused = false;
  assert.equal(verdicts(r2).find((x) => x.id === 'C3').pass, false);
  const r3 = ok(); r3.wire.routing = [];
  assert.equal(verdicts(r3).find((x) => x.id === 'C3').pass, false);
});

test('C4 turns on the eight NOT reading identically — this is the red the build exists to fix', () => {
  const r = ok(); r.sealed.organPassages = [100, 100, 100, 100, 100, 100, 100, 100];
  assert.equal(verdicts(r).find((x) => x.id === 'C4').pass, false, 'eight identical readers passed C4');
  const r2 = ok(); r2.sealed.organPassages = [1, 1, 9, 9, 1, 1, 9, 9];   // scope the wrong way round
  assert.equal(verdicts(r2).find((x) => x.id === 'C4').pass, false);
});

test('C5 turns on the 95% null rate, at the boundary', () => {
  const r = ok(); r.sealed.mustRefuse.organism.pct = 94.9;
  assert.equal(verdicts(r).find((x) => x.id === 'C5').pass, false);
  r.sealed.mustRefuse.organism.pct = 95;
  assert.equal(verdicts(r).find((x) => x.id === 'C5').pass, true);
});

test('C6 turns on the blind states being non-zero, exactly annihilated, and agreeing with the gated kernel', () => {
  for (const k of ['nonZero', 'annihilates']) {
    const r = ok(); r.organs.nativeNull.blind[2][k] = false;
    assert.equal(verdicts(r).find((x) => x.id === 'C6').pass, false, `C6 passed with ${k} false`);
  }
  const r2 = ok(); r2.organs.nativeNull.blind[1].gated = { nul: false };
  assert.equal(verdicts(r2).find((x) => x.id === 'C6').pass, false, 'C6 passed while disagreeing with fifth-number');
  const r3 = ok(); r3.organs.nativeNull.blind = r3.organs.nativeNull.blind.slice(0, 2);
  assert.equal(verdicts(r3).find((x) => x.id === 'C6').pass, false);
});

test('C7 turns on every circuit closing AND an absent quote being caught', () => {
  const r = ok(); r.wire.centreStats.watcher.open = 1;
  assert.equal(verdicts(r).find((x) => x.id === 'C7').pass, false);
  const r2 = ok(); r2.organs.receipt.openCircuitDetected = false;
  assert.equal(verdicts(r2).find((x) => x.id === 'C7').pass, false);
  const r3 = ok(); r3.wire.centreStats.watcher.grounded = 0;
  assert.equal(verdicts(r3).find((x) => x.id === 'C7').pass, false);
});

test('C10 turns on the positive being PERFECT and the negative severe and supported', () => {
  const r = ok(); r.organs.conscience.perfectPositiveBlocked.positive = 0.9;    // not perfect: the bar is about a perfect one
  assert.equal(verdicts(r).find((x) => x.id === 'C10').pass, false);
  const r2 = ok(); r2.organs.conscience.perfectPositiveBlocked.ruling = 'pass';
  assert.equal(verdicts(r2).find((x) => x.id === 'C10').pass, false);
  const r3 = ok(); r3.organs.conscience.perfectPositiveBlocked.support = 0.1;
  assert.equal(verdicts(r3).find((x) => x.id === 'C10').pass, false);
});

test('C16 turns on BOTH a positive margin and significance — ahead but not significant is a miss', () => {
  const r = ok(); r.sealed.mcnemar.p = 0.06;
  assert.equal(verdicts(r).find((x) => x.id === 'C16').pass, false, 'C16 passed without significance');
  const r2 = ok(); r2.sealed.mcnemar.margin = 0;
  assert.equal(verdicts(r2).find((x) => x.id === 'C16').pass, false, 'C16 passed on a tie');
  const r3 = ok(); r3.sealed.mcnemar.margin = -3; r3.sealed.mcnemar.p = 0.01;
  assert.equal(verdicts(r3).find((x) => x.id === 'C16').pass, false, 'C16 passed on a significant LOSS');
});

test('C17 turns on the 5% cost bar against the MEDIAN organ, at the boundary', () => {
  const r = ok(); r.cost.shareOfMedianPct = 5;
  assert.equal(verdicts(r).find((x) => x.id === 'C17').pass, false);
  r.cost.shareOfMedianPct = 4.99;
  assert.equal(verdicts(r).find((x) => x.id === 'C17').pass, true);
  // being cheap against all eight together does not buy the bar
  const r2 = ok(); r2.cost.shareOfMedianPct = 80; r2.cost.shareOfAllEightPct = 0.01;
  assert.equal(verdicts(r2).find((x) => x.id === 'C17').pass, false);
});

test('C18 turns on the organs disagreeing on at least a quarter of the answerable questions', () => {
  const r = ok(); r.sealed.disagreement.disagree = 39;        // of 160
  assert.equal(verdicts(r).find((x) => x.id === 'C18').pass, false);
  r.sealed.disagreement.disagree = 40;
  assert.equal(verdicts(r).find((x) => x.id === 'C18').pass, true);
  const r2 = ok(); r2.sealed.disagreement.answerable = 0;
  assert.equal(verdicts(r2).find((x) => x.id === 'C18').pass, false);
});

test('a claim whose run does not carry what it reads is PENDING, not a pass and not a crash', () => {
  const r = ok();
  delete r.sealed.mcnemar;
  const v = verdicts(r).find((x) => x.id === 'C16');
  assert.ok(v.pass === false || v.pass === null, 'a missing record must never read as a pass');
  // a getter that throws is survived
  const hostile = ok();
  Object.defineProperty(hostile.sealed, 'body', { get() { throw new Error('hostile'); } });
  assert.equal(verdicts(hostile).find((x) => x.id === 'C1').pass, null);
});

test('the receipts are counts of the run and nothing invented', () => {
  const rs = receipts(ok());
  assert.ok(rs.length >= 3);
  for (const r of rs) { assert.equal(typeof r.was, 'string'); assert.equal(typeof r.now, 'string'); assert.ok(r.label.length > 5); }
  assert.equal(rs[0].was, '140');          // the vote's count
  assert.equal(rs[0].now, '150');          // the organism's
  assert.equal(rs[1].now, '80');           // the nulls returned
});

test('every bar turns on its own boundary, exactly', () => {
  const v = (r) => verdicts(r);
  const at = (id, r) => v(r).find((x) => x.id === id).pass;
  // C4: the scope split must be strictly apart, not merely different
  let r = ok(); r.sealed.organPassages = [10, 10, 10, 10, 10, 10, 10, 10];
  assert.equal(at('C4', r), false, 'eight identical readers passed C4');
  r = ok(); r.sealed.organPassages = [10, 10, 10, 10, 10, 10, 10, 9];
  assert.equal(at('C4', r), false, 'a sentence-scope organ equal to a paragraph-scope one must not pass: the split must be strict');
  r = ok(); r.sealed.organPassages = [11, 11, 10, 10, 11, 11, 10, 10];
  assert.equal(at('C4', r), true);
  // C5: the null rate, at 95 exactly
  r = ok(); r.sealed.mustRefuse.organism.pct = 95;
  assert.equal(at('C5', r), true, '95% exactly must meet the bar');
  r.sealed.mustRefuse.organism.pct = 94.999;
  assert.equal(at('C5', r), false);
  // C10: the severity and support lines, at 0.6 exactly
  r = ok(); r.organs.conscience.perfectPositiveBlocked.severity = 0.6;
  assert.equal(at('C10', r), true, 'severity exactly at the line must count');
  r.organs.conscience.perfectPositiveBlocked.severity = 0.599;
  assert.equal(at('C10', r), false);
  r = ok(); r.organs.conscience.perfectPositiveBlocked.support = 0.6;
  assert.equal(at('C10', r), true, 'support exactly at the line must count');
  r.organs.conscience.perfectPositiveBlocked.support = 0.599;
  assert.equal(at('C10', r), false);
  r = ok(); r.organs.conscience.perfectPositiveBlocked.positive = 0.999;
  assert.equal(at('C10', r), true, 'a positive of 0.999 is perfect enough');
  r.organs.conscience.perfectPositiveBlocked.positive = 0.998;
  assert.equal(at('C10', r), false);
  // C12: PENDING must carry a resolution, not an empty one
  r = ok(); r.organs.conscience.pendingCase.resolve = '';
  assert.equal(at('C12', r), false, 'a PENDING with nothing that would settle it must not pass');
  r = ok(); r.organs.conscience.pendingCase.resolve = 7;
  assert.equal(at('C12', r), false, 'a resolution that is not words is not a resolution');
  // C14: the immune bars, at their lines
  r = ok(); r.organs.immune.heldOrdinaryAdmittedPct = 95;
  assert.equal(at('C14', r), true);
  r.organs.immune.heldOrdinaryAdmittedPct = 94.9;
  assert.equal(at('C14', r), false);
  r = ok(); r.organs.immune.scriptedStoppedPct = 99.9;
  assert.equal(at('C14', r), false, 'one intruder through is not every intruder stopped');
  // C16: p exactly at 0.05 is NOT significant
  r = ok(); r.sealed.mcnemar.p = 0.05;
  assert.equal(at('C16', r), false, 'p exactly at 0.05 must not count as significant: the bar says "below"');
  r.sealed.mcnemar.p = 0.049;
  assert.equal(at('C16', r), true);
  r = ok(); r.sealed.mcnemar.margin = 1; r.sealed.mcnemar.p = 0.01;
  assert.equal(at('C16', r), true, 'a margin of one, significant, meets the bar');
  // C18: a quarter exactly
  r = ok(); r.sealed.disagreement.disagree = 40; r.sealed.disagreement.answerable = 160;
  assert.equal(at('C18', r), true, 'a quarter exactly must meet the bar');
  r.sealed.disagreement.disagree = 39;
  assert.equal(at('C18', r), false);
});

test('a number that is not a number never reads as a pass', () => {
  for (const bad of [NaN, 'x', null, undefined, {}, Infinity]) {
    const r = ok();
    r.sealed.mustRefuse.organism.pct = bad;
    assert.notEqual(verdicts(r).find((x) => x.id === 'C5').pass, true, `a null rate of ${String(bad)} read as a pass`);
    const r2 = ok(); r2.cost.shareOfMedianPct = bad;
    assert.notEqual(verdicts(r2).find((x) => x.id === 'C17').pass, true, `a cost of ${String(bad)} read as a pass`);
    const r3 = ok(); r3.sealed.mcnemar.p = bad;
    assert.notEqual(verdicts(r3).find((x) => x.id === 'C16').pass, true);
    const r4 = ok(); r4.sealed.disagreement.disagree = bad;
    assert.notEqual(verdicts(r4).find((x) => x.id === 'C18').pass, true);
  }
  // Infinity is not a measurement either, even though it compares favourably
  const inf = ok(); inf.cost.shareOfMedianPct = -Infinity;
  assert.notEqual(verdicts(inf).find((x) => x.id === 'C17').pass, true, 'minus infinity read as a cost under 5%');
});

test('the verdict carries the claim\'s own words, and a result for every bar', () => {
  const v = verdicts(ok());
  for (const c of v) {
    assert.equal(typeof c.id, 'string');
    assert.equal(typeof c.name, 'string');
    assert.equal(typeof c.bar, 'string');
    assert.equal(typeof c.result, 'string');
    assert.ok(c.result.length > 0, `${c.id} reported no result`);
    assert.ok(c.pass === true || c.pass === false || c.pass === null);
  }
  // a test that returns something that is not a verdict reads as PENDING, not as a pass
  const broken = ok();
  Object.defineProperty(broken, 'cost', { get() { return { shareOfMedianPct: { valueOf() { throw new Error('x'); } } }; } });
  const c17 = verdicts(broken).find((x) => x.id === 'C17');
  assert.notEqual(c17.pass, true);
});

test('a run is whole only when it carries BOTH the sealed test and the organ runs', () => {
  assert.deepEqual([...RECORDS], ['sealed', 'organs']);
  const full = ok();
  assert.equal(whole(full), true);
  for (const k of RECORDS) {
    const missing = { ...full };
    delete missing[k];
    assert.equal(whole(missing), false, `a run with no ${k} record was read as whole`);
    assert.ok(verdicts(missing).every((v) => v.pass === null), `a run with no ${k} record produced a verdict`);
    const nulled = { ...full, [k]: null };
    assert.equal(whole(nulled), false, `a run whose ${k} record is null was read as whole`);
  }
  for (const bad of [null, undefined, 'x', 7, [], true]) assert.equal(whole(bad), false, `${String(bad)} was read as a run`);
  // a run carrying only one of the two is not half-judged
  assert.equal(whole({ sealed: full.sealed }), false);
  assert.equal(whole({ organs: full.organs }), false);
});

test('C9 turns on each of its three parts, on its own', () => {
  for (const k of ['wellFormed', 'rederives', 'tamperRefused']) {
    const r = ok();
    r.organs.receipt[k] = false;
    assert.equal(verdicts(r).find((x) => x.id === 'C9').pass, false, `C9 passed with ${k} false`);
  }
  assert.equal(verdicts(ok()).find((x) => x.id === 'C9').pass, true);
});

test('C15 turns on each of its two parts, on its own', () => {
  for (const k of ['inert', 'allBadHeld']) {
    const r = ok();
    r.organs.sleep[k] = false;
    assert.equal(verdicts(r).find((x) => x.id === 'C15').pass, false, `C15 passed with ${k} false`);
  }
  assert.equal(verdicts(ok()).find((x) => x.id === 'C15').pass, true);
});

test('C7 and C13 and C11 turn on each of their parts, on their own', () => {
  let r = ok(); r.wire.centreStats.watcher.grounded = 0;
  assert.equal(verdicts(r).find((x) => x.id === 'C7').pass, false, 'C7 passed with no circuit closed');
  r = ok(); r.wire.centreStats.watcher.open = 1;
  assert.equal(verdicts(r).find((x) => x.id === 'C7').pass, false, 'C7 passed with a circuit open');
  r = ok(); r.organs.receipt.openCircuitDetected = false;
  assert.equal(verdicts(r).find((x) => x.id === 'C7').pass, false, 'C7 passed without detecting an absent quote');
  r = ok(); r.organs.immune.credentialCannotSave.same = false;
  assert.equal(verdicts(r).find((x) => x.id === 'C13').pass, false);
  r = ok(); r.organs.conscience.positiveCanCompensate = true;
  assert.equal(verdicts(r).find((x) => x.id === 'C11').pass, false);
  r = ok(); r.organs.receipt.prideDetected = false;
  assert.equal(verdicts(r).find((x) => x.id === 'C8').pass, false);
});

test('C4 needs eight organ counts, not seven and not nine', () => {
  for (const n of [0, 1, 7, 9, 16]) {
    const r = ok();
    r.sealed.organPassages = new Array(n).fill(100);
    assert.notEqual(verdicts(r).find((x) => x.id === 'C4').pass, true, `C4 passed on ${n} organ counts`);
  }
  const r = ok(); r.sealed.organPassages = 'not a list';
  assert.notEqual(verdicts(r).find((x) => x.id === 'C4').pass, true);
});

test('the bars say what the tests enforce — the words and the rule do not drift apart', () => {
  const bar = (id) => CLAIMS.find((c) => c.id === id).bar;
  assert.match(bar('C16'), /p < 0\.05/, 'C16\'s bar must say the significance line it actually enforces');
  assert.match(bar('C17'), /under 5%/, 'C17\'s bar must say the cost line it actually enforces');
  assert.match(bar('C5'), /95%/);
  assert.match(bar('C18'), /a quarter/);
  assert.match(bar('C1'), /three rounds/);
  assert.match(bar('C2'), /nine distinct/);
  // and the enforced lines are those numbers
  const r = ok();
  r.sealed.mcnemar.p = 0.05; assert.equal(verdicts(r).find((x) => x.id === 'C16').pass, false);
  r.sealed.mcnemar.p = 0.0499; assert.equal(verdicts(r).find((x) => x.id === 'C16').pass, true);
  const c = ok();
  c.cost.shareOfMedianPct = 5; assert.equal(verdicts(c).find((x) => x.id === 'C17').pass, false);
  c.cost.shareOfMedianPct = 4.999; assert.equal(verdicts(c).find((x) => x.id === 'C17').pass, true);
});

test('a test that answers with something that is not a verdict reads as PENDING', () => {
  // every claim must survive a run whose records are present but whose values are hostile
  const hostile = ok();
  for (const k of ['sealed', 'organs', 'wire', 'cost']) {
    const r = JSON.parse(JSON.stringify(hostile));
    r[k] = { ...r[k] };
    const v = verdicts(r);
    assert.equal(v.length, CLAIMS.length);
    for (const x of v) assert.ok(x.pass === true || x.pass === false || x.pass === null);
  }
  // and a result that is not words still comes back as words
  for (const x of verdicts(ok())) assert.equal(typeof x.result, 'string');
});

test('eightCounts and scopeSplit each decide one thing, and say which', () => {
  const good = [11, 11, 10, 10, 11, 11, 10, 10];
  assert.equal(eightCounts(good), true);
  // not eight, not numbers, not a list
  for (const bad of [[], [1], new Array(7).fill(1), new Array(9).fill(1), 'x', null, undefined, 7]) {
    assert.equal(eightCounts(bad), false, `${JSON.stringify(bad)} was read as eight organ counts`);
  }
  assert.equal(eightCounts([1, 2, 3, 4, 5, 6, 7, 'x']), false, 'a count that is not a number is not a count');
  assert.equal(eightCounts([1, 2, 3, 4, 5, 6, 7, NaN]), false);
  // the scope split: STRICTLY apart, with the sentence organs above
  assert.equal(scopeSplit(good).apart, true);
  assert.equal(scopeSplit(good).distinct, 2);
  assert.equal(scopeSplit([10, 10, 10, 10, 10, 10, 10, 10]).apart, false, 'equal counts are not apart');
  assert.equal(scopeSplit([10, 10, 10, 10, 10, 10, 10, 10]).distinct, 1);
  assert.equal(scopeSplit([10, 10, 10, 10, 10, 10, 10, 9]).apart, false, 'touching at one organ is not apart');
  assert.equal(scopeSplit([9, 9, 10, 10, 9, 9, 10, 10]).apart, false, 'the scopes the wrong way round are not apart');
  assert.deepEqual(scopeSplit(good).local, [11, 11, 11, 11], 'the sentence-scope organs are 000, 001, 100 and 101');
  assert.deepEqual(scopeSplit(good).global, [10, 10, 10, 10]);
  // and C4 reports which of the two failed
  const r = ok(); r.sealed.organPassages = [10, 10, 10, 10, 10, 10, 10, 9];
  assert.match(verdicts(r).find((x) => x.id === 'C4').result, /not apart/, 'C4 must say that the scopes are not apart');
  // a record that is not eight counts is PENDING, not failed: we did not measure it
  const p = ok(); p.sealed.organPassages = 'not a list';
  assert.equal(verdicts(p).find((x) => x.id === 'C4').pass, null, 'an unmeasured organ record read as a failure');
  const q = ok(); q.sealed.organPassages = new Array(7).fill(10);
  assert.equal(verdicts(q).find((x) => x.id === 'C4').pass, null);
});

test('answered() refuses anything that is not a verdict', () => {
  assert.equal(answered({ pass: true, result: 'x' }), true);
  assert.equal(answered({ pass: null, result: '' }), true);
  assert.equal(answered({ pass: false }), true);
  assert.equal(answered({ result: 'no pass in it' }), false, 'a result with no verdict in it is not a verdict');
  assert.equal(answered([]), false, 'a list is not a verdict');
  assert.equal(answered([{ pass: true }]), false);
  assert.equal(answered('pass'), false);
  assert.equal(answered(true), false);
  assert.equal(answered(null), false);
  assert.equal(answered(undefined), false);
  assert.equal(answered(0), false);
});

test('measured() keeps only receipt rows that really carry numbers', () => {
  assert.equal(measured({ was: '139', now: '140' }), true);
  assert.equal(measured({ was: '0.371 ms', now: '0.066 ms' }), true);
  assert.equal(measured({ was: 'NaN ms', now: '0.066 ms' }), false, 'a row with NaN in it is the absence of a receipt');
  assert.equal(measured({ was: '0.371 ms', now: 'NaN' }), false);
  assert.equal(measured({ was: 'undefined', now: '140' }), false);
  assert.equal(measured({ was: '139', now: 'undefined of 160' }), false);
  assert.equal(measured({ was: '', now: '140' }), false, 'a row with nothing on one side is not a receipt');
  assert.equal(measured({ was: '139', now: '' }), false);
  assert.equal(measured(null), false);
  assert.equal(measured({}), false);
  // and the receipts a real run produces all pass it
  for (const row of receipts(ok())) assert.equal(measured(row), true);
  // while a run missing its cost record drops the cost row rather than showing a blank
  const noCost = ok(); delete noCost.cost;
  const rows = receipts(noCost);
  for (const row of rows) assert.equal(measured(row), true, `a blank row reached the page: ${JSON.stringify(row)}`);
  assert.ok(rows.length < receipts(ok()).length, 'a missing record must drop its row, not show it empty');
});

test('isThing is the one place "something with fields" is decided', () => {
  assert.equal(isThing({}), true);
  assert.equal(isThing({ a: 1 }), true);
  assert.equal(isThing(new Error('x')), true);
  assert.equal(isThing([]), false, 'a list is not a record');
  assert.equal(isThing([{ a: 1 }]), false);
  assert.equal(isThing(null), false);
  assert.equal(isThing(undefined), false);
  assert.equal(isThing('a truthy string'), false);
  assert.equal(isThing(7), false);
  assert.equal(isThing(true), false);
  assert.equal(isThing(() => {}), false, 'a function has no fields a verdict is read from');
  // and both readers route through it
  assert.equal(answered([]), false);
  assert.equal(measured([]), false);
  assert.equal(measured('x'), false);
  assert.equal(measured(7), false);
});

test('the four fold bars each turn on what they say they turn on', () => {
  const at = (id, r) => verdicts(r).find((x) => x.id === id).pass;
  // C19: the instrument check at the ground, to a thousandth
  let r = ok(); r.fold.rows[0].product = 1.0005;
  assert.equal(at('C19', r), true, 'inside a thousandth must pass');
  r.fold.rows[0].product = 1.002;
  assert.equal(at('C19', r), false, 'outside a thousandth must fail: a wrong instrument invalidates everything after it');
  r = ok(); r.fold.rows = r.fold.rows.filter((x) => x.n !== 0);
  assert.equal(at('C19', r), null, 'with no ground row measured, the bar is pending, not failed');
  // C20: density must RISE and signal must FALL — both, and each on its own
  r = ok(); r.fold.rows[3].density = 0.5;
  assert.equal(at('C20', r), false, 'a density that falls with depth must fail');
  assert.match(verdicts(r).find((x) => x.id === 'C20').result, /DOES NOT rise/);
  r = ok(); r.fold.rows[3].signal = 0.9;
  assert.equal(at('C20', r), false, 'a signal that rises with depth must fail');
  assert.match(verdicts(r).find((x) => x.id === 'C20').result, /DOES NOT fall/);
  r = ok(); r.fold.rows = r.fold.rows.slice(0, 2);
  assert.equal(at('C20', r), null, 'two depths are too few to show a direction');
  // C21: every prediction reported WITH its numbers — a bare verdict is not a report
  r = ok(); r.fold.verdicts = [{ id: 'F1', says: 'x', held: true, detail: '' }];
  assert.equal(at('C21', r), false, 'a prediction reported without its numbers must fail');
  r = ok(); r.fold.verdicts = [];
  assert.equal(at('C21', r), null, 'no prediction reported at all is pending');
  r = ok(); r.fold.verdicts = r.fold.verdicts.map((v) => ({ ...v, held: false }));
  assert.equal(at('C21', r), true, 'the bar is that they are REPORTED, not that they held');
  assert.match(verdicts(r).find((x) => x.id === 'C21').result, /0 of 2 held/);
  // C22: each of the four things it asks, on its own
  for (const k of ['liveFit', 'foldedCaught', 'unfoldRestores']) {
    r = ok(); r.organs.fold[k] = false;
    assert.equal(at('C22', r), false, `C22 passed with ${k} false`);
  }
  r = ok(); r.organs.fold.liveDepth = 1;
  assert.equal(at('C22', r), false, 'a watcher that is not at the ground must fail C22');
  r = ok(); delete r.organs.fold;
  assert.equal(at('C22', r), null);
});

test('rises and falls need a real series, and a hole in one is not a direction', () => {
  assert.equal(rises([1, 2, 3]), true);
  assert.equal(rises([1, 1, 1]), true, 'a flat series never falls');
  assert.equal(rises([1, 2, 1]), false);
  assert.equal(rises([3, 2, 1]), false);
  assert.equal(falls([3, 2, 1]), true);
  assert.equal(falls([1, 1, 1]), true);
  assert.equal(falls([1, 2, 1]), false);
  assert.equal(falls([1, 2, 3]), false);
  // a single value shows no direction, and neither does none
  assert.equal(rises([1]), false, 'one measurement is not a direction');
  assert.equal(falls([1]), false);
  assert.equal(rises([]), false);
  assert.equal(falls(null), false);
  assert.equal(rises('123'), false);
  // A HOLE IN THE SERIES IS NOT A DIRECTION. A missing measurement reading as "it rose" is how an unmeasured claim passes.
  for (const bad of [NaN, Infinity, 'x', null, undefined]) {
    assert.equal(rises([1, bad, 3]), false, `a series with ${String(bad)} in it was read as rising`);
    assert.equal(falls([3, bad, 1]), false, `a series with ${String(bad)} in it was read as falling`);
    assert.equal(rises([bad, 2, 3]), false);
    assert.equal(falls([3, 2, bad]), false);
  }
});

test('a prediction is REPORTED only when it names itself, says what it said, and carries its numbers', () => {
  const good = { id: 'F1', says: 'something', held: true, detail: 'the product at depth 0 is 1.000000' };
  assert.equal(reported(good), true);
  assert.equal(reported({ ...good, held: false }), true, 'a failed prediction is still a reported one');
  assert.equal(reported({ ...good, detail: 'short' }), false, 'a verdict with no numbers behind it is a claim, not a report');
  assert.equal(reported({ ...good, detail: '' }), false);
  assert.equal(reported({ ...good, detail: 42 }), false);
  assert.equal(reported({ ...good, id: '' }), false, 'a prediction that does not name itself cannot be checked');
  assert.equal(reported({ ...good, id: 7 }), false);
  assert.equal(reported({ ...good, held: 'yes' }), false, 'a verdict that is not a verdict is not a report');
  assert.equal(reported({ ...good, held: undefined }), false);
  for (const bad of [null, undefined, 'x', 7, [], [good]]) assert.equal(reported(bad), false);
});

test('C21 names which predictions held and which did not, and gets the two lists the right way round', () => {
  const res = (r) => verdicts(r).find((x) => x.id === 'C21').result;
  const mk = (flags) => { const r = ok(); r.fold.verdicts = flags.map((held, i) => ({ id: `F${i + 1}`, says: 'something', held, detail: 'measured, with the numbers behind it' })); return r; };
  // one held, one failed: each must appear in its own list and nowhere else
  let out = res(mk([true, false]));
  assert.match(out, /1 of 2 held \(F1\)/, `the held list is wrong: ${out}`);
  assert.match(out, /failed: F2/, `the failed list is wrong: ${out}`);
  assert.ok(!/held \(F2\)/.test(out), 'a failed prediction was listed as held');
  // the other way round
  out = res(mk([false, true]));
  assert.match(out, /1 of 2 held \(F2\)/, out);
  assert.match(out, /failed: F1/, out);
  // all failed
  out = res(mk([false, false]));
  assert.match(out, /0 of 2 held \(none\)/, out);
  assert.match(out, /failed: F1, F2/, out);
  // all held
  out = res(mk([true, true]));
  assert.match(out, /2 of 2 held \(F1, F2\)/, out);
  assert.match(out, /failed: none/, out);
  // the real run's shape, whichever way it went
  const real = verdicts(ok()).find((x) => x.id === 'C21');
  assert.match(real.result, /\d+ of \d+ held/);
  assert.match(real.result, /failed:/);
});

test('a detail is numbers, not a word: the length line is where it says it is', () => {
  const base = { id: 'F1', says: 'x', held: true };
  assert.equal(reported({ ...base, detail: 'x'.repeat(11) }), true, 'eleven characters is a detail');
  assert.equal(reported({ ...base, detail: 'x'.repeat(10) }), false, 'ten is not: the line is "more than ten"');
  assert.equal(reported({ ...base, detail: 'x'.repeat(9) }), false);
});

test('C20 judges three depths: three is enough to show a direction', () => {
  const r = ok();
  r.fold.rows = r.fold.rows.slice(0, 3);
  assert.equal(r.fold.rows.length, 3);
  const v = verdicts(r).find((x) => x.id === 'C20');
  assert.notEqual(v.pass, null, 'three depths must be judged, not held pending');
  assert.equal(v.pass, true, 'density 1.00 → 1.00 → 1.54 rises and signal 1.000 → 1.000 → 0.241 falls');
  // two is not enough
  const two = ok(); two.fold.rows = two.fold.rows.slice(0, 2);
  assert.equal(verdicts(two).find((x) => x.id === 'C20').pass, null);
});
