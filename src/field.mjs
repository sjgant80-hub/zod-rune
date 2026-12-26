// field.mjs — THE +1. The ninth seat: the silent witness that sits above the eight organs, says nothing while they cope, and
// acts only when it must. It is this estate's own organ. The estate reached it operationally and by scar tissue long before it
// had a name — the reflection-gate that judges spiral against orbit, the watch-the-watcher home-check that walks twelve axes
// over the builder itself, witness and proof-of-play where the thing that certifies is never the thing that acts, the argued
// exemption that refuses to let a pass be silent, PENDING as a verdict that means what it says. All of that is one practice:
// **a mind cannot certify itself.** This file makes that practice one named organ.
//
// It sits in the seat Thomas Frumkin's Konomi architecture left for it — the ninth node at (1/2, 1/2, 1/2), on no corner, that
// "says nothing, only listens, takes the eight and makes them one". The mathematics of how a watcher reads a field and when it
// should act is drawn on and credited:
//   Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "The Laws of Entropy-Time: Rewriting
//     Thermodynamics with the Guided Entropy Principle," February 2026 — the core form ΔS = D(t)·C(t)·R(t)·(1 + αE(t) − β‖∇S(t)‖).
//   Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "GEP Plasma Architecture," March 2026 — the
//     coasting rule: stay transparent while the system self-organises; intervene only on a steepening gradient.
// Drawn on and credited. Neither is the design and neither is co-author.
//
// THE GRADIENT IS READ ON THE CUBE'S OWN EDGES. ‖∇S‖ is not a metaphor here: the eight organs sit on the eight corners, each
// pair of neighbours differs on exactly one reading axis, and the twelve edges of the cube are therefore twelve real finite
// differences of entropy with respect to one axis each. The +1's whole perception of the eight is twelve subtractions over
// their entropies plus a handful of sums. That is the field read, and it is why the +1 costs what it costs.
//
// FOUR POWERS, all required, none optional:
//   SELECT            which organ speaks, now — chosen on the field, never by combining answers
//   ABSTAIN           a real null when no organ should speak — decided twice over, by coverage and by the algebra
//   WITNESS           seal what was concluded and by whom, so a stranger can re-derive the verdict
//   RETURN TO GROUND  the circuit closes; a watcher that stops touching the floor is the pride failure, and it is detectable
//
// Pure and total: hostile input never throws. No parameter below is derived from any preferred geometry (see PREREG.md).
import { baseline, observe, threshold } from './baseline.mjs';
import { neighbours, AXES, N, BITS } from './addr.mjs';
import { seamNull } from './nulls.mjs';

export const ALPHA = 1;            // α on the energy term, declared before the run, not fitted
export const BETA = 1;             // β on the gradient term, declared before the run, not fitted
export const K = 1;                // an organ is "coping" while its entropy sits within one spread of its own running baseline
export const W = 64;               // how many of its own past readings each organ's baseline remembers
export const COAST = 0.25;         // ‖∇S‖ below a quarter of its own range: the +1 stays transparent and does not intervene
export const PRIOR = Object.freeze({ mean: 0.5, sd: 0.2, n: 4 });   // the starting point of an organ's baseline, fixed before the run

export const VERTICES = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7]);   // the eight corners, walked rather than counted to
export const MODE = Object.freeze({ COAST: 'coast', ACT: 'act' });

/** modeOf(grad) → whether the +1 stays transparent or intervenes. Below the coasting line the cube is self-organising and the
 *  watcher keeps out of it; AT the line and above, the gradient has steepened and it acts. One place, so the organism and the
 *  selection can never disagree about which mode a turn was in. A gradient that is not a number is a cube we cannot read, and
 *  that is a reason to act, not to coast. */
export const modeOf = (grad) => (typeof grad === 'number' && Number.isFinite(grad) && grad < COAST ? MODE.COAST : MODE.ACT);
export const VERDICT = Object.freeze({ SPOKE: 'spoke', NULL: 'null', PENDING: 'pending', PRIDE: 'pride' });

const arr = (x) => (Array.isArray(x) ? x : []);
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const clamp01 = (x) => Math.max(0, Math.min(1, num(x)));

// ---------------- the watcher's own state: one running baseline per organ, no labels ever read ----------------

/** freshWatcher() → the +1 at birth: eight baselines from the fixed prior, nothing yet seen, the ground untouched */
export function freshWatcher() {
  return { base: Array.from({ length: N }, () => baseline(PRIOR)), seen: 0, acted: 0, coasted: 0, grounded: 0, open: 0 };
}

/** observeField(w, fields) → the watcher after folding one reading of the cube into its baselines. No label is read; every
 *  reading feeds the baseline, answered or refused. Returns a NEW watcher; the old one is untouched. */
export function observeField(w, fields) {
  const s = w && Array.isArray(w.base) ? w : freshWatcher();
  const f = arr(fields);
  const base = s.base.map((b, i) => observe(b, clamp01(f[i] && f[i].h), W));
  return { ...s, base, seen: s.seen + 1 };
}

// ---------------- the field read: twelve edges, a handful of sums ----------------

/** edges() → the twelve edges of the cube, each as [a, b, axis]: a < b, b = a with one bit flipped, axis = which bit.
 *  Fixed by the topology, computed once. */
export function edges() {
  // each edge is named once, from its LOW end: for an axis, the four vertices whose bit on that axis is 0, each paired with
  // itself plus that bit. There is nothing to compare and nothing to de-duplicate.
  const out = [];
  for (const ax of AXES) for (const a of VERTICES) if (((a >> ax.bit) & 1) === 0) out.push([a, a | (1 << ax.bit), ax.bit]);
  return out;
}
export const EDGES = Object.freeze(edges().map((e) => Object.freeze(e)));
// which edges belong to which axis, worked out once: the topology never changes, so the field read must not re-derive it
const EA = Int32Array.from(EDGES.map((e) => e[2]));
const EU = Int32Array.from(EDGES.map((e) => e[0]));
const EV = Int32Array.from(EDGES.map((e) => e[1]));
const AXIS_EDGES = AXES.map((ax) => Int32Array.from(EDGES.map((e, k) => (e[2] === ax.bit ? k : -1)).filter((k) => k >= 0)));

/** gradient(fields) → the entropy gradient of the cube: the twelve edge differences, their norm, and the per-axis norms.
 *   d[k]     h(b) − h(a) across edge k, the finite difference of entropy with respect to one reading axis
 *   norm     ‖∇S‖, the root-mean-square edge difference, in [0, 1]
 *   byAxis   the norm restricted to each axis, so the +1 can see WHICH axis the cube is torn along
 *  Twelve subtractions. Never throws. */
export function gradient(fields) {
  const f = arr(fields);
  const h = new Float64Array(N);
  for (const i of VERTICES) h[i] = clamp01(f[i] && f[i].h);
  const m = EA.length, d = new Float64Array(m);
  let sq = 0;
  for (let k = 0; k < m; k++) { const x = h[EV[k]] - h[EU[k]]; d[k] = x; sq += x * x; }
  const byAxis = [0, 0, 0];
  for (let a = 0; a < AXIS_EDGES.length; a++) {
    const ks = AXIS_EDGES[a];
    let s = 0;
    for (let j = 0; j < ks.length; j++) s += d[ks[j]] * d[ks[j]];
    byAxis[a] = Math.sqrt(s / (ks.length || 1));
  }
  return { d: Array.from(d), norm: Math.sqrt(sq / (m || 1)), byAxis };
}

/** surface(w, fields) → the entropy-surface reading of the whole cube, in the credited core form
 *      ΔS = D · C · R · (1 + α E − β ‖∇S‖)
 *  with every factor measured from the eight field vectors and the watcher's own baselines, none of them fitted:
 *    D  dissent     — the spread of the organs' entropies across the cube (how much the eight disagree about their footing)
 *    C  coherence   — how concentrated the cube's confident mass is (1 = one organ holds it, 0 = it is smeared flat)
 *    R  reach       — the mean share of candidates the organs found at all
 *    E  energy      — the mean score mass the cube found
 *    ‖∇S‖           — the gradient on the cube's own twelve edges
 *  and per-organ:
 *    z[i]  how far organ i's entropy sits BELOW its own running threshold — positive means coping, negative means straining.
 *          Each organ is judged against its own history, so a chronically confident organ cannot win on temperament.
 *  Never throws. */
export function surface(w, fields) {
  const s = w && Array.isArray(w.base) ? w : freshWatcher();
  const f = arr(fields);
  const v = Array.from({ length: N }, (_, i) => ({
    h: clamp01(f[i] && f[i].h), margin: clamp01(f[i] && f[i].margin), mass: clamp01(f[i] && f[i].mass),
    coverage: clamp01(f[i] && f[i].coverage), reach: clamp01(f[i] && f[i].reach),
  }));
  const mean = (g) => v.reduce((a, x) => a + g(x), 0) / N;
  const mh = mean((x) => x.h);
  const D = Math.sqrt(v.reduce((a, x) => a + (x.h - mh) ** 2, 0) / N) * 2;          // spread of entropy, scaled into [0, 1]
  const conf = v.map((x) => (1 - x.h) * x.mass);
  const tot = conf.reduce((a, x) => a + x, 0);
  const C = tot <= 0 ? 0 : Math.max(...conf) / tot;                                  // concentration of the confident mass
  const R = mean((x) => x.reach);
  const E = mean((x) => x.mass);
  const g = gradient(v);
  const dS = D * C * R * (1 + ALPHA * E - BETA * g.norm);
  const z = v.map((x, i) => threshold(s.base[i], K) - x.h);
  return { D, C, R, E, grad: g.norm, byAxis: g.byAxis, dS, z, v };
}

// ---------------- POWER ONE: SELECT ----------------

/** select(sur, outs) → which organ speaks, and in which mode. It reads the FIELD, never the answers: `outs` is consulted only
 *  for whether an organ is refusing on its own account, never for what it would say. Composing above the organs means this.
 *    coasting  (‖∇S‖ below COAST) the cube is self-organising and the +1 stays transparent: the organ that is coping best
 *              against its OWN baseline speaks, with no re-weighting by the watcher.
 *    acting    (the gradient has steepened) the +1 intervenes: it selects against the gradient — the speaking organ must be
 *              coping against its own baseline AND standing where the cube is not torn, so an organ that happens to look
 *              confident on the very axis the cube is tearing along does not get the floor.
 *  → { at, mode, score, scores } ; at = -1 when no organ is available to speak. Never throws. */
export function select(sur, outs) {
  const s = sur && Array.isArray(sur.z) ? sur : null;
  if (s === null) return { at: -1, mode: MODE.COAST, score: 0, scores: [] };
  const o = arr(outs);
  // an organ is OPEN only if it actually produced an output that is not a refusal. A missing output is not an invitation to
  // speak on its behalf: an absent organ is silent, never available.
  const open = Array.from({ length: N }, (_, i) => o[i] != null && typeof o[i] === 'object' && o[i].refused === false);
  const mode = modeOf(s.grad);
  const scores = s.z.map((z, i) => {
    if (!open[i]) return -Infinity;
    const base = z + s.v[i].margin + s.v[i].coverage;
    if (mode === MODE.COAST) return base;
    // acting: penalise an organ by how torn the cube is along the axes that organ's own neighbours disagree with it on
    const tear = neighbours(i).reduce((a, b, k) => a + Math.abs(s.v[b].h - s.v[i].h) * (1 + s.byAxis[k]), 0) / BITS;
    return base - BETA * tear;
  });
  let at = -1, best = -Infinity;
  for (const i of VERTICES) if (scores[i] > best) { best = scores[i]; at = i; }   // the FIRST organ at the best score speaks
  return { at: best === -Infinity ? -1 : at, mode, score: best === -Infinity ? 0 : best, scores };
}

// ---------------- POWER TWO: ABSTAIN ----------------

/** abstain(sur, outs) → whether a REAL null comes back, and by which decided path. Two independent paths, both decided, neither
 *  a probability a prompt can be asked to lower:
 *    'coverage'  every organ refused on its own account — the-weave's grounding rule: no passage covers the question.
 *    'seam'      the algebra itself cannot see the state. The sixteen numbers of the cube's field are read as an integer
 *                sedenion by a fixed zero-divisor; whatever lies in its annihilator is invisible to the reader, and when the
 *                visible share falls to the tolerance the organ has nothing to say. Exact integer comparison (nulls.mjs,
 *                fifth-number's gated kernels). A softmax that must sum to one cannot refuse; this can.
 *  → { nul, why, lit, shadow } ; nul true means no organ speaks. Never throws. */
export function abstain(sur, outs) {
  const o = arr(outs);
  // nothing readable to decide on is itself a null, never an answer: a cube that did not report cannot have spoken.
  if (o.length !== N) return { nul: true, why: 'coverage', lit: 0, shadow: 0 };
  if (!o.some((x) => x != null && typeof x === 'object' && x.refused === false)) return { nul: true, why: 'coverage', lit: 0, shadow: 0 };
  const s = seamNull(sur);
  if (s.nul) return { nul: true, why: 'seam', lit: s.lit, shadow: s.shadow };
  return { nul: false, why: '', lit: s.lit, shadow: s.shadow };
}

// ---------------- POWER FOUR: RETURN TO GROUND ----------------
// (power three, WITNESS, is receipt.mjs: the seal is a separate organ because the thing that certifies is never the thing that acts)

/** returnToGround(sealed, readSource) → the circuit ◯→●. After sealing, the watcher goes back down and checks the quote it
 *  sealed is still there, verbatim, in the document on disk, at the offset it sealed. readSource(docId) returns the document's
 *  text, or null. A watcher that stops touching the floor is the pride failure the corpus warns about, and this is how it is
 *  detected: `closed` false with a reason.
 *  → { closed, why, at } ; closed true = the circuit returned to ground. Never throws. */
export function returnToGround(sealed, readSource) {
  const s = sealed && typeof sealed === 'object' ? sealed : {};
  const quote = typeof s.quote === 'string' ? s.quote : '';
  const doc = typeof s.doc === 'string' ? s.doc : '';
  if (quote === '') return { closed: true, why: 'nothing was claimed', at: -1 };     // a null has nothing to re-find; the circuit is trivially closed
  if (typeof readSource !== 'function') return { closed: false, why: 'the ground could not be read', at: -1 };
  let text = null;
  try { text = readSource(doc); } catch { text = null; }
  if (typeof text !== 'string') return { closed: false, why: `the source ${doc || '(unnamed)'} could not be read`, at: -1 };
  const at = text.indexOf(quote);
  if (at < 0) return { closed: false, why: 'the sealed quote is not in the source', at: -1 };
  const want = Number.isInteger(s.at) ? s.at : -1;
  if (want >= 0 && text.slice(want, want + quote.length) !== quote) return { closed: false, why: 'the sealed quote is not at the sealed offset', at };
  return { closed: true, why: '', at };
}

/** prideCheck(w) → whether the watcher as a whole has stopped touching the floor. A watcher that has sealed many verdicts and
 *  closed the circuit on few of them is in the pride failure, whatever each single verdict said.
 *  → { pride, closedShare, n } ; pride true once the share of closed circuits falls below MIN_GROUND over at least MIN_SEALS seals. */
export const MIN_GROUND = 0.9;
export const MIN_SEALS = 10;
export function prideCheck(w) {
  const s = w && typeof w === 'object' ? w : {};
  const closed = num(s.grounded), open = num(s.open), n = closed + open;
  const share = n === 0 ? 1 : closed / n;
  return { pride: n >= MIN_SEALS && share < MIN_GROUND, closedShare: share, n };
}

export default {
  ALPHA, BETA, K, W, COAST, PRIOR, MODE, VERDICT, EDGES, VERTICES, MIN_GROUND, MIN_SEALS, modeOf,
  freshWatcher, observeField, edges, gradient, surface, select, abstain, returnToGround, prideCheck,
};
