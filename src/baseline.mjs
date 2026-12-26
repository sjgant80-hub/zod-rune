// baseline.mjs — THE ONLINE ENTROPY BASELINE, the three statistics the ninth seat judges each organ against: a running mean
// and spread of that organ's OWN entropy, over about the last W readings, started from a prior that is only a starting point.
// No label is ever read, and every reading feeds the baseline whether the organ answered or refused.
//
// These three functions are femto-cube's, from `vendor/femto-cube/coordinator.mjs` — this estate's own GEP coordinator, the one
// whose measured tie is the red zod exists to act on. They are carried here, rather than imported from it, for one reason: that
// file imports the whole femto model chain (femto, featurize, sedenion, dshape — about 96 KB) for a single function this build
// never calls, and the live page inlines every kernel it runs. Carrying the statistics costs a kilobyte; carrying the chain
// costs ninety-six, all of it code zod does not execute.
//
// THE EQUIVALENCE IS CHECKED, NOT ASSERTED. `test/baseline.test.mjs` runs these three against the vendored coordinator's own
// `baseline` / `observe` / `threshold` over thousands of randomised priors, entropies and window sizes, including hostile
// input, and holds them to answering identically — bit for bit, not approximately. The vendored file stays in the repository
// as the provenance and as the record of the round that tied.
//
// Pure and total: never throws.

/** baseline(prior) → the starting state { n, mean, v } from a prior { mean, sd, n } (n = how many observations the prior counts
 *  as). A prior that is not three finite non-negative numbers starts the organ from nothing rather than from a guess. */
export function baseline(prior) {
  const p = prior && typeof prior === 'object' ? prior : {};
  const ok = [p.mean, p.sd, p.n].every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0);
  return ok ? { n: p.n, mean: p.mean, v: p.sd * p.sd } : { n: 0, mean: 0, v: 0 };
}

/** observe(s, h, W) → the state after one more entropy h: a running mean and variance over about the last W observations
 *  (exponential forgetting once n reaches W). An h that is not a finite number is ignored, not folded in as a zero. */
export function observe(s, h, W) {
  if (!Number.isFinite(h)) return s;
  const n = Math.min(s.n + 1, W), d = h - s.mean, mean = s.mean + d / n;
  return { n, mean, v: s.v + (d * (h - mean) - s.v) / n };
}

/** threshold(s, k) → the organ's own line: its baseline plus k of its own spread. Above this it is straining; below it, coping. */
export const threshold = (s, k) => s.mean + k * Math.sqrt(Math.max(s.v, 0));

export default { baseline, observe, threshold };
