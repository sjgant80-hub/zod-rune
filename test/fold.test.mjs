// fold.test.mjs — THE FOLD LADDER. Density counts, signal is recovered, their product is reported and never decided, and the
// watcher's own depth is the pride failure made measurable. No constant here is derived from any preferred geometry: what the
// fold law predicts about these measurements lives in data/PREREG-FOLD.json and nothing in src/ reads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEPTHS, GROUND, MAXDEPTH, num, pos, allNum, depthOf, density, signal, foldProduct, ladder, within, spacing, foldState, unfold, fitToJudge, enoughSignal, depthGate } from '../src/fold.mjs';

test('the four depths are four real artefacts, in order, each losing something the one above kept', () => {
  assert.equal(DEPTHS.length, 4);
  assert.equal(GROUND, 0);
  assert.equal(MAXDEPTH, 3);
  assert.deepEqual(DEPTHS.map((d) => d.n), [0, 1, 2, 3]);
  assert.deepEqual(DEPTHS.map((d) => d.name), ['document', 'passage', 'posting', 'field']);
  for (const d of DEPTHS) { assert.ok(d.holds.length > 3); assert.ok(d.lost.length > 3); assert.ok(d.who.length > 3); }
  assert.equal(DEPTHS[0].lost, 'nothing', 'the ground loses nothing: that is what makes it the ground');
  assert.equal(depthOf('document'), 0);
  assert.equal(depthOf('field'), 3);
  assert.equal(depthOf('invented'), -1);
  assert.equal(depthOf(null), -1);
});

test('density counts and nothing else', () => {
  assert.equal(density(100, 10), 10);
  assert.equal(density(10, 10), 1, 'a thing that stands for itself has a density of one');
  assert.equal(density(1, 2), 0.5);
  // a size that is not a size gives no density, rather than a number nobody measured
  for (const bad of [0, -1, NaN, Infinity, 'x', null, undefined, {}]) {
    assert.ok(Number.isNaN(density(bad, 10)), `a represented size of ${String(bad)} produced a density`);
    assert.ok(Number.isNaN(density(100, bad)), `a held size of ${String(bad)} produced a density`);
  }
});

test('signal is what came back, and never more than the ground', () => {
  assert.equal(signal(10, 10), 1, 'a reader that recovers the ground whole holds all of its signal');
  assert.equal(signal(5, 10), 0.5);
  assert.equal(signal(0, 10), 0, 'a reader that recovers nothing holds none of it');
  assert.equal(signal(20, 10), 1, 'a recovery larger than the ground is reported as whole, not as more than whole');
  for (const bad of [NaN, Infinity, 'x', null, undefined, {}, -1]) assert.ok(Number.isNaN(signal(bad, 10)), `a recovery of ${String(bad)} produced a signal`);
  for (const bad of [0, -1, NaN, 'x', null]) assert.ok(Number.isNaN(signal(5, bad)), `a ground of ${String(bad)} produced a signal`);
});

test('the product is reported, never decided — this file does not know what it ought to be', () => {
  assert.equal(foldProduct(2, 0.5), 1);
  assert.equal(foldProduct(10, 0.05), 0.5);
  assert.equal(foldProduct(1, 1), 1);
  assert.ok(Number.isNaN(foldProduct(NaN, 0.5)));
  assert.ok(Number.isNaN(foldProduct(2, NaN)));
  // AND THE TWO ARE INDEPENDENT. A density defined as one over a signal would make the product 1 by arithmetic; these are
  // computed from different measurements, so a product that is not 1 is a real answer rather than a rounding error.
  const d = density(1000, 100);      // counted
  const s = signal(250, 1000);       // recovered
  assert.equal(d, 10);
  assert.equal(s, 0.25);
  assert.equal(foldProduct(d, s), 2.5, 'the product must be free to be anything: it is measured, not constructed');
});

test('the ladder reports each depth and the ratios between them, and fills nothing in', () => {
  const L = ladder([
    { n: 0, represented: 100, held: 100, recovered: 100, ground: 100 },
    { n: 1, represented: 100, held: 100, recovered: 100, ground: 100 },
    { n: 2, represented: 100, held: 50, recovered: 25, ground: 100 },
  ]);
  assert.equal(L.rows.length, 3);
  assert.deepEqual(L.rows.map((r) => r.n), [0, 1, 2]);
  assert.equal(L.rows[0].density, 1); assert.equal(L.rows[0].signal, 1); assert.equal(L.rows[0].product, 1);
  assert.equal(L.rows[2].density, 2); assert.equal(L.rows[2].signal, 0.25); assert.equal(L.rows[2].product, 0.5);
  assert.deepEqual(L.ratios.density, [1, 2]);
  assert.deepEqual(L.ratios.signal, [1, 0.25]);
  assert.deepEqual(L.ratios.product, [1, 0.5]);
  // rows come back in depth order however they were handed over
  assert.deepEqual(ladder([{ n: 2, represented: 2, held: 1, recovered: 1, ground: 2 }, { n: 0, represented: 1, held: 1, recovered: 1, ground: 1 }]).rows.map((r) => r.n), [0, 2]);
  // a row at no depth is not a row
  assert.equal(ladder([{ n: 9, represented: 1, held: 1, recovered: 1, ground: 1 }]).rows.length, 0);
  assert.equal(ladder([{ n: -1 }, null, 'x', {}]).rows.length, 0);
  assert.deepEqual(ladder(null).rows, []);
  // a depth whose numbers are missing is reported as missing, not as zero
  const miss = ladder([{ n: 1, represented: 10, held: 0, recovered: 5, ground: 10 }]);
  assert.ok(Number.isNaN(miss.rows[0].density));
  assert.ok(Number.isNaN(miss.rows[0].product));
});

test('a tolerance is a tolerance: a measurement that is missing is never inside one', () => {
  assert.equal(within(1, 1, 0.001), true);
  assert.equal(within(1.25, 1, 0.25), true, 'exactly at the tolerance is inside it');
  assert.equal(within(0.75, 1, 0.25), true, 'and exactly at it on the other side');
  assert.equal(within(1.26, 1, 0.25), false);
  assert.equal(within(0.74, 1, 0.25), false);
  // A NOTE WORTH KEEPING, so nobody later "fixes" it with an epsilon: a decimal tolerance is not symmetric in binary
  // floating point. |1.001 − 1| comes out a shade UNDER 0.001 and |0.999 − 1| a shade OVER it, so one side of that
  // particular boundary is inside and the other is not. The predictions in data/PREREG-FOLD.json are therefore written with
  // tolerances wide enough that no result turns on the last bit of a double, and that is the right fix rather than padding
  // the comparison here.
  assert.equal(within(1.001, 1, 0.001), true);
  assert.equal(within(0.999, 1, 0.001), false, 'binary floating point, not a bug: see the note above');
  assert.equal(within(1.618, 1.618, 0), true);
  assert.equal(within(1.5, 1.618, 0.25), true);
  assert.equal(within(1.3, 1.618, 0.25), false);
  // A MEASUREMENT THAT IS NOT A NUMBER PASSES NOTHING. An absent number quietly reading as inside a tolerance is how a
  // prediction gets confirmed by an instrument that was not working.
  for (const bad of [NaN, Infinity, -Infinity, 'x', null, undefined, {}]) {
    assert.equal(within(bad, 1, 0.5), false, `a measurement of ${String(bad)} was read as inside a tolerance`);
    assert.equal(within(1, bad, 0.5), false);
    assert.equal(within(1, 1, bad), false, 'a tolerance that is not a number is not a tolerance');
  }
});

test('the discreteness test reports the gaps it found and claims nothing about them', () => {
  // values exactly a step apart
  const sp = spacing([1, 1.618, 1.618 ** 2, 1.618 ** 3], 1.618, 0.01);
  assert.equal(sp.gaps.length, 3);
  assert.equal(sp.spaced, true);
  assert.equal(sp.offStep, 0);
  for (const g of sp.gaps) assert.ok(Math.abs(g - 1.618) < 0.01);
  // a continuum: nothing sits at the step
  const cont = spacing(Array.from({ length: 50 }, (_, i) => 1 + i * 0.01), 1.618, 0.3);
  assert.equal(cont.spaced, false, 'a smooth continuum must not read as spaced');
  assert.equal(cont.onStep, 0);
  assert.ok(cont.gaps.length > 0);
  // one value makes no gap, and no values make no claim
  assert.equal(spacing([5], 1.618, 0.1).spaced, false, 'a single value is not a spacing');
  assert.equal(spacing([], 1.618, 0.1).spaced, false);
  assert.equal(spacing(null, 1.618, 0.1).spaced, false);
  // a part-spaced set is not spaced: every gap must sit at the step
  assert.equal(spacing([1, 1.618, 1.7], 1.618, 0.05).spaced, false);
  assert.equal(spacing([1, 1.618, 1.618 * 1.618], 1.618, 0.05).spaced, true);
  // it sorts first, so the order it is handed makes no difference
  assert.deepEqual(spacing([1.618 ** 2, 1, 1.618], 1.618, 0.01).spaced, true);
  // values that are not values are dropped rather than counted as gaps
  assert.equal(spacing([1, NaN, 1.618, 'x', null, 0, -5], 1.618, 0.01).gaps.length, 1);
});

test('THE WATCHER IS FIT TO JUDGE ONLY AT THE GROUND', () => {
  // the baselines it keeps are about the ORGANS, not about the documents: they fold no ground, so the watcher is still at the ground
  const working = { base: [1, 2, 3], seen: 400, grounded: 40, open: 0, acted: 3, coasted: 37 };
  const f = fitToJudge(working);
  assert.equal(f.fit, true, 'a watcher keeping baselines about the organs is still unfolded');
  assert.equal(f.depth, GROUND);
  assert.equal(f.signalFraction, 1);
  assert.equal(f.why, '');
  assert.equal(foldState(working).atGround, true);
  assert.deepEqual(foldState(working).carrying, []);
  // EACH OF THE THREE WAYS IT FOLDS THE GROUND INTO ITSELF, on its own
  for (const [k, what] of [['index', 'an index of the corpus'], ['cache', 'a cache of its own answers'], ['derived', 'documents it derived itself']]) {
    const folded = { ...working, [k]: {} };
    const g = fitToJudge(folded);
    assert.equal(g.fit, false, `a watcher carrying ${what} was still reported fit to judge`);
    assert.equal(g.depth, 1);
    assert.ok(g.signalFraction < 1, 'a folded watcher has spent signal');
    assert.match(g.why, new RegExp(what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(g.why, /not at the ground/);
    // and unfolding puts it back
    const back = unfold(folded);
    assert.equal(fitToJudge(back).fit, true, `unfolding did not drop ${what}`);
    assert.equal(fitToJudge(back).depth, GROUND);
    assert.equal(back.base, working.base, 'unfolding must keep what is about the organs');
    assert.equal(back.seen, working.seen);
    assert.equal(folded[k] !== undefined, true, 'unfold must not change the watcher it was given');
  }
  // all three at once: deeper still, and less signal
  const deep = { ...working, index: {}, cache: {}, derived: {} };
  assert.equal(fitToJudge(deep).depth, 3);
  assert.ok(fitToJudge(deep).signalFraction < fitToJudge({ ...working, index: {} }).signalFraction, 'more folds must spend more signal');
  assert.deepEqual(Object.keys(unfold(deep)).sort(), Object.keys(working).sort());
  // and a watcher that cannot be read at all is not reported as fit
  for (const bad of [null, undefined, 'x', 7, []]) { assert.equal(fitToJudge(bad).depth, GROUND); assert.deepEqual(unfold(bad), {}); }
  // a null carried in those slots is not a fold: nothing is being held
  assert.equal(fitToJudge({ ...working, index: null }).fit, true, 'an empty slot is not a fold');
});

test('enoughSignal compares two numbers the caller measured, and nothing it invented', () => {
  assert.deepEqual(enoughSignal(0.5, 0.2), { enough: true, available: 0.5, required: 0.2, shortfall: 0 });
  assert.equal(enoughSignal(0.2, 0.2).enough, true, 'exactly enough is enough');
  assert.equal(enoughSignal(0.19, 0.2).enough, false);
  assert.equal(Math.round(enoughSignal(0.19, 0.2).shortfall * 100) / 100, 0.01);
  // a question that can never be answered, because no depth holds more of the ground than the ground
  assert.equal(enoughSignal(1, 1.01).enough, false, 'a class that requires more than the whole ground must never be answerable');
  // A MEASUREMENT THAT IS MISSING IS NOT ENOUGH. Failing open here would answer on signal nobody measured.
  for (const bad of [NaN, 'x', null, undefined, {}, Infinity]) {
    assert.equal(enoughSignal(bad, 0.2).enough, false, `an available signal of ${String(bad)} was read as enough`);
    assert.equal(enoughSignal(0.5, bad).enough, false, `a requirement of ${String(bad)} was read as met`);
  }
});

test('the depth gate reports and does not decide', () => {
  const g = depthGate(0.241, 0.35, 'cue3');
  assert.equal(g.wouldRefuse, true);
  assert.equal(g.available, 0.241);
  assert.equal(g.required, 0.35);
  assert.ok(g.shortfall > 0);
  assert.equal(g.kind, 'cue3');
  const ok = depthGate(0.241, 0.20, 'cue6');
  assert.equal(ok.wouldRefuse, false);
  assert.equal(ok.shortfall, 0);
  // what it says is recorded whichever way it goes, so an ANSWER is auditable too, not only a refusal
  assert.equal(typeof g.wouldRefuse, 'boolean');
  assert.equal(typeof ok.wouldRefuse, 'boolean');
  // a measurement it cannot read is a refusal it reports, never an answer it waves through
  assert.equal(depthGate(NaN, 0.2, 'x').wouldRefuse, true);
  assert.equal(depthGate(0.5, NaN, 'x').wouldRefuse, true);
  assert.equal(depthGate(null, null, null).kind, '');
});

test('a measurement is a finite number and nothing else — Infinity is a failed instrument', () => {
  assert.equal(num(5), 5);
  assert.equal(num(0), 0);
  assert.equal(num(-3), -3);
  for (const bad of [Infinity, -Infinity, NaN, 'x', '5', null, undefined, {}, [], true]) {
    assert.ok(Number.isNaN(num(bad)), `${String(bad)} was read as a measurement`);
  }
  // a size must also be ABOVE zero: nothing stands for nothing
  assert.equal(pos(5), 5);
  for (const bad of [0, -1, Infinity, NaN, 'x', null]) assert.ok(Number.isNaN(pos(bad)), `${String(bad)} was read as a size`);
  // and the one place every guard reads from
  assert.equal(allNum(1, 2, 3), true);
  assert.equal(allNum(), true, 'nothing to check is nothing failing');
  assert.equal(allNum(1, NaN), false);
  assert.equal(allNum(NaN, 1), false, 'the order must not matter: every one of them must be a measurement');
  assert.equal(allNum(1, Infinity), false);
  assert.equal(allNum(1, 'x'), false);
  assert.equal(allNum(1, null), false);
  // an infinite size never produces a density, a signal or a ratio
  assert.ok(Number.isNaN(density(Infinity, 10)));
  assert.ok(Number.isNaN(density(10, Infinity)));
  assert.ok(Number.isNaN(signal(Infinity, 10)));
  assert.ok(Number.isNaN(foldProduct(Infinity, 1)));
  const L = ladder([{ n: 0, represented: 10, held: 10, recovered: 10, ground: 10 }, { n: 1, represented: Infinity, held: 10, recovered: 10, ground: 10 }]);
  assert.ok(Number.isNaN(L.rows[1].density));
  assert.ok(Number.isNaN(L.ratios.density[0]), 'a ratio from a failed instrument must be reported as missing');
  assert.equal(within(Infinity, 1, 0.5), false);
});

test('every one of the four depths is a depth, and nothing outside them is', () => {
  // the last depth must be a depth: an off-by-one here silently drops the field row from every ladder
  const full = ladder(DEPTHS.map((d) => ({ n: d.n, represented: 100, held: 100 / (d.n + 1), recovered: 100 / (d.n + 1), ground: 100 })));
  assert.equal(full.rows.length, 4, 'all four depths must appear in a full ladder');
  assert.deepEqual(full.rows.map((r) => r.n), [0, 1, 2, 3]);
  assert.equal(full.rows[MAXDEPTH].n, MAXDEPTH, 'the deepest depth must be measurable');
  assert.equal(full.rows[MAXDEPTH].name, 'field');
  assert.equal(full.ratios.density.length, 3);
  // and nothing outside the four
  for (const bad of [-1, 4, 9, 1.5, '2', null, undefined, NaN]) {
    assert.equal(ladder([{ n: bad, represented: 1, held: 1, recovered: 1, ground: 1 }]).rows.length, 0, `depth ${String(bad)} was accepted`);
  }
});

test('a shortfall is reported only when there is one, and it is the gap', () => {
  assert.equal(enoughSignal(0.5, 0.2).shortfall, 0);
  assert.equal(enoughSignal(0.2, 0.2).shortfall, 0, 'exactly enough leaves no shortfall');
  assert.equal(Math.round(enoughSignal(0.1, 0.3).shortfall * 1000) / 1000, 0.2, 'the shortfall is the gap between them');
  assert.equal(enoughSignal(0, 1).shortfall, 1);
  assert.ok(Number.isNaN(enoughSignal(NaN, 0.2).shortfall), 'a shortfall nobody could measure is reported as missing, not as zero');
  assert.ok(Number.isNaN(enoughSignal(0.5, 'x').shortfall));
  // and the gate carries the same shortfall through
  assert.equal(depthGate(0.2, 0.2, 'cue6').shortfall, 0);
  assert.ok(depthGate(0.1, 0.3, 'cue2').shortfall > 0);
});

test('a ratio against nothing is reported as missing, never as infinity', () => {
  // a depth that recovered NOTHING has a signal of exactly zero, and that is reachable: five scalars give back no text at
  // all. The ratio from it is undefined, and reporting it as infinity would put a number nobody measured into the ladder.
  const L = ladder([
    { n: 0, represented: 100, held: 100, recovered: 100, ground: 100 },
    { n: 1, represented: 100, held: 50, recovered: 0, ground: 100 },      // recovered nothing: signal exactly 0
    { n: 2, represented: 100, held: 10, recovered: 25, ground: 100 },
  ]);
  assert.equal(L.rows[1].signal, 0, 'a depth that recovered nothing must read as no signal');
  assert.equal(L.rows[1].product, 0);
  assert.ok(Number.isNaN(L.ratios.signal[1]), `a ratio against a signal of zero was reported as ${L.ratios.signal[1]}`);
  assert.ok(Number.isNaN(L.ratios.product[1]), `a ratio against a product of zero was reported as ${L.ratios.product[1]}`);
  assert.ok(Number.isFinite(L.ratios.signal[0]), 'the ratios that CAN be measured are still measured');
  assert.ok(Number.isFinite(L.ratios.density[1]), 'and a density never divides by zero, because a size is never zero');
  // every ratio in the ladder is either a real number or reported missing — never infinite
  for (const key of ['density', 'signal', 'product']) {
    for (const x of L.ratios[key]) assert.ok(Number.isFinite(x) || Number.isNaN(x), `a ${key} ratio came back as ${x}`);
  }
});
