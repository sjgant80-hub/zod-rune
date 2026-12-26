// baseline.test.mjs — the carried statistics must answer identically to femto-cube's own, or the ninth seat in the browser is
// not judging organs the way the measured run judged them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseline, observe, threshold } from '../src/baseline.mjs';
import { baseline as vBaseline, observe as vObserve, threshold as vThreshold } from '../vendor/femto-cube/coordinator.mjs';

const rnd = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

test('baseline() agrees with femto-cube on every prior, good and hostile', () => {
  const r = rnd(7);
  const priors = [null, undefined, {}, 'x', 0, [], { mean: 0.5, sd: 0.2, n: 4 }, { mean: 0, sd: 0, n: 0 },
    { mean: -1, sd: 1, n: 1 }, { mean: 1, sd: -1, n: 1 }, { mean: NaN, sd: 1, n: 1 }, { mean: Infinity, sd: 1, n: 1 },
    { mean: '0.5', sd: 0.2, n: 4 }, { mean: 0.5, sd: 0.2 }];
  for (let i = 0; i < 2000; i++) priors.push({ mean: r() * 2, sd: r(), n: Math.floor(r() * 200) });
  for (const p of priors) assert.deepEqual(baseline(p), vBaseline(p), `baseline differs on ${JSON.stringify(p)}`);
});

test('observe() agrees with femto-cube over long randomised streams', () => {
  const r = rnd(11);
  for (let run = 0; run < 60; run++) {
    const prior = { mean: r(), sd: r() * 0.5, n: Math.floor(r() * 10) };
    const W = 1 + Math.floor(r() * 128);
    let a = baseline(prior), b = vBaseline(prior);
    for (let i = 0; i < 300; i++) {
      // ordinary entropies, and the values that must be ignored rather than folded in
      const h = i % 37 === 0 ? [NaN, Infinity, -Infinity, undefined, null, 'x'][i % 6] : r();
      a = observe(a, h, W); b = vObserve(b, h, W);
      assert.equal(a.n, b.n);
      assert.equal(a.mean, b.mean, `mean differs at step ${i}`);
      assert.equal(a.v, b.v, `variance differs at step ${i}`);
    }
  }
});

test('threshold() agrees with femto-cube, including on a negative variance', () => {
  const r = rnd(13);
  for (let i = 0; i < 3000; i++) {
    const s = { n: Math.floor(r() * 50), mean: r() * 2 - 1, v: r() * 2 - 1 };
    const k = r() * 4 - 1;
    assert.equal(threshold(s, k), vThreshold(s, k), `threshold differs on ${JSON.stringify(s)} k=${k}`);
  }
  assert.equal(threshold({ n: 1, mean: 0.5, v: -1 }, 1), vThreshold({ n: 1, mean: 0.5, v: -1 }, 1));
  assert.equal(threshold({ n: 1, mean: 0.5, v: 0 }, 0), 0.5);
});

test('the statistics behave: the baseline tracks a stream and the spread narrows as it settles', () => {
  let s = baseline({ mean: 0.5, sd: 0.2, n: 4 });
  for (let i = 0; i < 500; i++) s = observe(s, 0.8, 64);
  assert.ok(Math.abs(s.mean - 0.8) < 0.01, `the baseline did not follow the stream: ${s.mean}`);
  assert.ok(Math.sqrt(Math.max(s.v, 0)) < 0.05, `the spread did not narrow: ${Math.sqrt(s.v)}`);
  assert.ok(threshold(s, 1) > s.mean);
  // and it forgets: a changed stream moves it
  for (let i = 0; i < 500; i++) s = observe(s, 0.2, 64);
  assert.ok(Math.abs(s.mean - 0.2) < 0.01, `the baseline did not forget: ${s.mean}`);
});
