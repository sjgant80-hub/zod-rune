// fold.mjs — THE FOLD LADDER, and why the +1 can judge at all.
//
// The substrate claim, in one line: **a reader at depth n holds more and hears less.** Each fold between the ground and what
// a reader holds buys density and spends signal. The eight vertex organs are FOLDED — they hold indexes, which are dense,
// cheap and lossy. The ninth seat is UNFOLDED — it holds the documents themselves, which are thin, dear per byte, and whole.
//
// That is the answer to the question the whole build turns on: *what makes the observer fit to judge?* Not that it is
// cleverer than the organs. It is **less folded** than they are, so it still holds signal they have spent. An organ that has
// reduced a paragraph to a bag of tokens cannot tell you whether its quote is really in the document; the centre can, because
// it never folded the document. `returnToGround` is therefore not a metaphor and not a courtesy: it is the watcher going
// back to **depth zero**, which is the only depth at which the ground can be checked.
//
// THE FOUR DEPTHS OF THIS BUILD, each a real thing a real process really holds:
//   0  the document    the bytes on disk. What bin/centre.mjs holds and what nothing else holds.
//   1  the passage     a unit cut out of it — still verbatim, but bounded. What an organ's `passages` hold.
//   2  the posting     the token multiset of that passage, in the index. Order and surface gone for a lexical reader.
//   3  the field       five scalars. WHICH passage is gone. All the ninth seat is ever shown of an organ.
//
// TWO NUMBERS AT EVERY DEPTH, MEASURED INDEPENDENTLY — this matters, because a density defined as one over a signal would
// make their product 1 by arithmetic and prove nothing:
//   density(n)   how many bytes of ground one byte at depth n stands for. A COUNTING measure: bytes represented / bytes held.
//   signal(n)    how much of the ground a reader at depth n can actually recover. A RECONSTRUCTION measure: it is found by
//                attempting the reconstruction and seeing how much comes back, never by assuming.
// Their product is the invariant the fold law predicts, and `foldProduct` reports it without deciding it.
//
// PHI AND KAPPA DO NOT LIVE IN THIS FILE. No constant here is derived from any preferred geometry; the depths are the four
// real artefacts above and the measurements are counting and reconstruction. What the fold law predicts about those
// measurements — that consecutive densities stand in one fixed ratio, that consecutive signals stand in its reciprocal, that
// the product reads 1 at every depth, and that achievable densities come out SPACED rather than continuous — is written down
// in data/PREREG-FOLD.json before anything is measured, with its tolerances, and is allowed to fail. See scripts/seal-fold.mjs.
//
// Pure and total: hostile input answers, never throws.

export const DEPTHS = Object.freeze([
  Object.freeze({ n: 0, name: 'document', holds: 'the bytes on disk', lost: 'nothing', who: 'the ninth seat' }),
  Object.freeze({ n: 1, name: 'passage', holds: 'a verbatim unit of it', lost: 'the rest of the document', who: "an organ's passages" }),
  Object.freeze({ n: 2, name: 'posting', holds: 'the token multiset', lost: 'order, surface, punctuation', who: "an organ's index" }),
  Object.freeze({ n: 3, name: 'field', holds: 'five scalars', lost: 'which passage it was', who: 'what the ninth seat is shown' }),
]);
export const GROUND = 0;            // the depth at which the ground can be checked, and the only one
export const MAXDEPTH = DEPTHS.length - 1;

/** num(x) → x when it is a real measurement, NaN when it is not. Infinity is not a measurement: a size, a recovery or a
 *  ratio that came back infinite is an instrument that failed, and reading it as a number is how a failed instrument
 *  confirms a prediction. */
export const num = (x) => (Number.isFinite(x) ? x : NaN);
/** pos(x) → x when it is a real measurement ABOVE zero. A size of zero is not a size: nothing stands for nothing. */
export const pos = (x) => (Number.isFinite(x) && x > 0 ? x : NaN);
/** allNum(...xs) → whether every one of these is a real measurement. One place, so no guard can short-circuit differently
 *  from its neighbours. */
export const allNum = (...xs) => xs.every((x) => Number.isFinite(x));
const str = (x) => (typeof x === 'string' ? x : '');
const arr = (x) => (Array.isArray(x) ? x : []);
const isDepth = (n) => DEPTHS.some((d) => d.n === n);

/** depthOf(name) → the depth a named artefact sits at, or -1 */
export function depthOf(name) {
  const d = DEPTHS.find((x) => x.name === str(name));
  return d === undefined ? -1 : d.n;
}

/** density(representedBytes, heldBytes) → how many bytes of ground one held byte stands for. A COUNTING measure and nothing
 *  else: no model, no estimate. NaN when either side is not a positive size. */
export function density(representedBytes, heldBytes) {
  const r = pos(representedBytes), h = pos(heldBytes);
  return allNum(r, h) ? r / h : NaN;
}

/** signal(recoveredBytes, groundBytes) → the share of the ground a reader at this depth really got back, in [0, 1]. A
 *  RECONSTRUCTION measure: the caller must have attempted the reconstruction and counted what came back. NaN on hostile
 *  input, and a recovery larger than the ground is reported as 1 rather than silently exceeding it. */
export function signal(recoveredBytes, groundBytes) {
  const rec = num(recoveredBytes), g = pos(groundBytes);
  if (!allNum(rec, g)) return NaN;
  if (rec < 0) return NaN;                     // a negative recovery is an instrument that failed, not a small signal
  return Math.min(1, rec / g);
}

/** foldProduct(d, s) → density × signal, the invariant the fold law predicts reads 1 at every depth. Reported, never
 *  decided: this file does not know what it ought to be. NaN when either measurement is missing. */
export function foldProduct(d, s) {
  const a = num(d), b = num(s);
  return allNum(a, b) ? a * b : NaN;
}

/** ladder(rows) → the measured ladder, depth by depth. rows = [{ n, represented, held, recovered, ground }]. Each row is
 *  reduced to { n, density, signal, product } and nothing is filled in that was not measured.
 *  → { rows, ratios: { density: [...], signal: [...], product: [...] } } where each ratio is between consecutive depths. */
export function ladder(rows) {
  const out = [];
  for (const r of arr(rows)) {
    const n = r && isDepth(r.n) ? r.n : -1;
    if (n < 0) continue;
    const d = density(r.represented, r.held);
    const s = signal(r.recovered, r.ground);
    out.push({ n, name: DEPTHS[n].name, density: d, signal: s, product: foldProduct(d, s) });
  }
  out.sort((a, b) => a.n - b.n);
  const ratio = (key) => out.slice(1).map((row, i) => { const a = num(out[i][key]), b = num(row[key]); return allNum(a, b) && a !== 0 ? b / a : NaN; });
  return { rows: out, ratios: { density: ratio('density'), signal: ratio('signal'), product: ratio('product') } };
}

/** within(x, target, tol) → whether a measurement sits inside a declared tolerance. A measurement that is not a number is
 *  NOT within anything: an absent number never passes a tolerance. */
export function within(x, target, tol) {
  const v = num(x), t = num(target), e = num(tol);
  if (!allNum(v, t, e)) return false;
  return Math.abs(v - t) <= Math.abs(e);
}

/** spacing(values, step, tol) → THE DISCRETENESS DISCRIMINATOR. Folds are discrete: a reader cannot half-fold, so achievable
 *  densities should come out at spaced positions rather than along a continuum. This takes the measured densities, sorts
 *  them, and reports whether consecutive ones stand in the declared step.
 *  → { gaps, onStep, offStep, spaced } ; `spaced` is true only when every gap sits inside the tolerance. A smooth continuum
 *  fails it, which is the cheap, brutal half of the test and is meant to be run early. */
export function spacing(values, step, tol) {
  const v = arr(values).map(num).filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  const gaps = v.slice(1).map((x, i) => x / v[i]);
  const onStep = gaps.filter((g) => within(g, step, tol)).length;
  return { gaps, onStep, offStep: gaps.length - onStep, spaced: gaps.length > 0 && onStep === gaps.length };
}

// ---------------- the watcher's own depth: the pride failure, made measurable ----------------

/** foldState(watcher) → what the ninth seat is carrying that came from the CORPUS, and therefore at what depth it is sitting.
 *  The baselines it keeps are about the ORGANS, not about the documents, and they do not fold the ground; an index, a cached
 *  answer or a derived document would. A watcher that starts carrying folded corpus has started becoming a ninth worker,
 *  which is exactly the failure this estate has been circling under a dozen names.
 *  → { depth, signalFraction, carrying: [...], atGround } ; depth 0 and signalFraction 1 is a watcher still fit to judge. */
export function foldState(watcher) {
  const w = watcher !== null && typeof watcher === 'object' && !Array.isArray(watcher) ? watcher : {};
  const carrying = [];
  // the three ways a watcher folds the ground into itself, named rather than guessed at
  if (Array.isArray(w.index) || (w.index !== undefined && w.index !== null)) carrying.push('an index of the corpus');
  if (Array.isArray(w.cache) || (w.cache !== undefined && w.cache !== null)) carrying.push('a cache of its own answers');
  if (Array.isArray(w.derived) || (w.derived !== undefined && w.derived !== null)) carrying.push('documents it derived itself');
  const depth = carrying.length;
  return { depth, signalFraction: depth === 0 ? 1 : 1 / (1 + depth), carrying, atGround: depth === GROUND };
}

/** unfold(watcher) → RETURN TO GROUND, as an operation. Everything the watcher folded in is dropped and it is handed back at
 *  depth zero, keeping only what is about the organs rather than about the documents. A new object; the old one is untouched. */
export function unfold(watcher) {
  const w = watcher !== null && typeof watcher === 'object' && !Array.isArray(watcher) ? watcher : {};
  const { index, cache, derived, ...keep } = w;
  return keep;
}

/** fitToJudge(watcher) → whether the ninth seat is still at depth zero, and why not when it is not. This is the pride failure
 *  stated as a measurement rather than as a share of closed circuits: a witness whose own depth has risen above zero has
 *  begun to hold what the organs hold, and has stopped being the thing that can check them. */
export function fitToJudge(watcher) {
  const f = foldState(watcher);
  return { fit: f.atGround, depth: f.depth, signalFraction: f.signalFraction,
    why: f.atGround ? '' : `the watcher is carrying ${f.carrying.join(' and ')}: it is at depth ${f.depth}, not at the ground` };
}

// ---------------- abstain from depth ----------------

/** enoughSignal(available, required) → whether a reader at this depth still holds enough of the ground to answer honestly.
 *  Both numbers are the caller's: `available` is MEASURED at the depth the answer was read from, `required` is the figure
 *  pre-registered for that class of question BEFORE anything was run. Neither is invented here, and both are recorded on
 *  every refusal so a refusal can be audited rather than taken on trust.
 *  → { enough, available, required, shortfall } ; a measurement that is missing is NOT enough. */
export function enoughSignal(available, required) {
  const a = num(available), r = num(required);
  if (!allNum(a, r)) return { enough: false, available: a, required: r, shortfall: NaN };
  const enough = a >= r;
  return { enough, available: a, required: r, shortfall: enough ? 0 : r - a };
}

/** depthGate(available, required, kind) → what a rule derived from depth ALONE would decide about a question of this class,
 *  and the two numbers it decided on. It is computed on every turn and RECORDED on every verdict, so a refusal can be audited
 *  against figures nobody chose afterwards — and so can an answer.
 *
 *  IT DOES NOT DECIDE. Measured against zod's own sealed run, a rule derived from the pre-registered required-signal figures
 *  would have discarded 68 correct answers to prevent 6 incorrect ones: at depth 2 an index holds 0.241 of the ground, and the
 *  pre-registration asked for 0.35 to 0.50 on three of the four answerable classes that the organs in fact answer at 100%.
 *  The figures were too high by about a factor of two. The grounding rule already in the build — a passage must cover the
 *  question and the organ must be separating its candidates — refuses better than depth does on this task, so depth reports
 *  and grounding decides. That is a measurement, written down in data/FOLD.json, not a preference.
 *  → { wouldRefuse, available, required, shortfall, kind } */
export function depthGate(available, required, kind) {
  const e = enoughSignal(available, required);
  return { wouldRefuse: !e.enough, available: e.available, required: e.required, shortfall: e.shortfall, kind: str(kind) };
}

export default { DEPTHS, GROUND, MAXDEPTH, num, pos, allNum, depthOf, density, signal, foldProduct, ladder, within, spacing, foldState, unfold, fitToJudge, enoughSignal, depthGate };
