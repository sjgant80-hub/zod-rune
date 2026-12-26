// nulls.mjs — THE NATIVE NULL. The second of the +1's four powers: a real, representable, decidable "no answer".
//
// Why this is not a string a prompt can be asked for. A softmax must sum to one: every question gets an answer, and "I don't
// know" is only another label competing for the same mass. Thomas Frumkin's Konomi architecture puts sixteen-dimensional
// organs at the vertices, and sixteen is the first rung of the Cayley-Dickson tower that HAS zero divisors: there are non-zero
// states X and a non-zero reader a with a · X = 0 — a state the reader genuinely cannot see. Refusal stops being a label and
// becomes a property of the algebra. Gary W. Floyd's PENDING arrives at the same conclusion from the other direction: a verdict
// that means what it says and is not a low score.
//
// The algebra is not rewritten here. It is fifth-number's gated kernels, vendored byte for byte (vendor/fifth-number): cd.mjs
// the tower, zerodiv.mjs the annihilator, seam.mjs the exact rational projector and its integer split.
//
//   state   X    the cube's field read as sixteen integers — two per organ (how far it is coping, and how far its best
//                candidate stands clear), scaled onto an integer grid, so the comparison below is exact and not a float
//   reader  a    a fixed zero-divisor of the standard sedenions (e1 + e10), the same one femto-cube's sedenion femto reads with
//   lit          the part of X the reader sees, (I − P)X ; shadow = PX the part it cannot see, P the exact projector onto the
//                annihilator of a, P² = P in exact rationals
//   the null     the +1 abstains when the visible share of the state falls to the tolerance: an exact comparison of integers,
//                DECIDED, never a probability. tol = 0 abstains on exactly the states with a · X = 0.
//
// Pure and total: hostile input answers "no null, nothing lit", never throws.
import { annihilator } from '../vendor/fifth-number/zerodiv.mjs';
import { shadowProjector, split } from '../vendor/fifth-number/seam.mjs';

export const H = 16;                                                  // the dimension of a Konomi organ's state
export const SCALE = 4096;                                            // the integer grid the field is read onto
export const TOL = 64;                                                // out of 65536: the visible share at or below which the reader has nothing
export const READER = Object.freeze([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]);   // e1 + e10

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
export const ORGANS = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7]);   // the eight vertices, walked rather than counted to
/** nonZero(a) → whether a candidate reader is a real direction. The zero element annihilates EVERYTHING, so the algebra
 *  verifies its annihilator happily and a seam built on it would refuse every question ever asked. A reader that always
 *  refuses is no more use than one that never does, so zero is refused here rather than served. */
const nonZero = (a) => Array.isArray(a) && a.length === H && a.some((c) => c !== 0);

/** usable(ann) → whether what fifth-number's `annihilator` handed back is an answer this file may read: not null, verified by
 *  that kernel itself, and carrying a basis that is really a list. The kernel honours all three today; the guard is on a
 *  VENDOR BOUNDARY, so it is kept and it is exported, because a guard nobody can check is a guard nobody can trust. */
export const usable = (ann) => ann !== null && typeof ann === 'object' && ann.verified === true && Array.isArray(ann.basis);

let CACHE = null;
/** reader(a) → { a, P, rank, flat, den } for a zero divisor: its annihilator, the exact projector onto it, and that projector
 *  flattened for the split below, so the field read is 256 integer multiply-adds. `flat` and `den` carry exactly the same
 *  rational projector as `P`; nothing is rounded.
 *  `a` defaults to this build's fixed reader, e1 + e10, and that one is worked out once and cached. P is null when the algebra
 *  REFUSES the candidate — it is not a zero divisor, or its annihilator could not be verified — which is why this takes a
 *  parameter at all: the refusal is a real path, and a reader nobody can hand a bad candidate to is a refusal nobody can check. */
export function reader(a) {
  const want = Array.isArray(a) || a instanceof Int8Array ? Array.from(a) : null;
  if (want === null) {
    if (CACHE === null) CACHE = build(READER);
    return CACHE;
  }
  return build(want);
}

function build(a) {
  if (!nonZero(a)) return { a, P: null, rank: 0, flat: null, den: 1 };
  const ann = annihilator(a);
  const P = usable(ann) && ann.dim > 0 ? shadowProjector(a) : null;
  if (P === null) return { a, P: null, rank: 0, flat: null, den: 1 };
  return { a, P, rank: ann.dim, flat: Float64Array.from(P.num.flat()), den: P.den };
}

/** stateOf(sur) → the cube's field as sixteen integers on the SCALE grid: for each organ, how far it is coping against its own
 *  baseline (z, clamped to ±1) and how far its best candidate stands clear (margin). Two numbers an organ, eight organs,
 *  sixteen dimensions — the organ state Thomas's architecture specifies. [] on hostile input. */
export function stateOf(sur) {
  const s = sur && typeof sur === 'object' ? sur : {};
  const z = Array.isArray(s.z) ? s.z : [], v = Array.isArray(s.v) ? s.v : [];
  if (z.length === 0 && v.length === 0) return [];
  const out = [];
  for (const i of ORGANS) {
    const zi = Math.max(-1, Math.min(1, num(z[i])));
    const mi = Math.max(0, Math.min(1, num(v[i] && v[i].margin)));
    out.push(Math.round(zi * SCALE), Math.round(mi * SCALE));
  }
  return out;
}

/** seamNull(sur, tol) → whether the algebra itself has nothing to say about this field.
 *   → { nul, lit, shadow, share } where share = |lit|² / (|lit|² + |shadow|²), the part of the state the reader can see.
 *     nul is true when share · 65536 ≤ tol (default TOL). An exact integer comparison; never a probability. Never throws. */
export function seamNull(sur, tol, a) {
  const t = Number.isInteger(tol) && tol >= 0 ? tol : TOL;
  const x = stateOf(sur);
  const r = reader(a);
  if (r.flat === null) return { nul: false, lit: 0, shadow: 0, share: 1 };       // the algebra refused this reader
  if (x.length !== H) return { nul: false, lit: 0, shadow: 0, share: 1 };        // this is not a field of the cube
  // shadow = P x, lit = (den·I − P) x, on the projector's own denominator: the same integers seam.mjs's split produces,
  // computed as 256 multiply-adds over the flattened projector instead of rebuilding it per call.
  const F = r.flat, den = r.den;
  let litSq = 0, shadowSq = 0;
  for (let i = 0; i < H; i++) {
    let sh = 0;
    const row = i * H;
    for (let k = 0; k < H; k++) sh += F[row + k] * x[k];
    const li = den * x[i] - sh;
    litSq += li * li; shadowSq += sh * sh;
  }
  const tot = litSq + shadowSq;
  if (tot === 0) return { nul: true, lit: 0, shadow: 0, share: 0 };                   // the zero state: nothing to see at all
  const nul = litSq * 65536 <= t * tot;                                               // the same exact comparison, both sides integral
  return { nul, lit: litSq, shadow: shadowSq, share: litSq / tot };
}

/** seamNullExact(sur, tol) → the same answer through fifth-number's own `split`, kept so a test can prove the fast path above
 *  agrees with the gated kernel on every state it is given. Slower on purpose. */
export function seamNullExact(sur, tol, a) {
  const t = Number.isInteger(tol) && tol >= 0 ? tol : TOL;
  const x = stateOf(sur);
  const r = reader(a);
  if (r.P === null) return { nul: false, lit: 0, shadow: 0, share: 1 };          // the algebra refused this reader
  if (x.length !== H) return { nul: false, lit: 0, shadow: 0, share: 1 };        // this is not a field of the cube
  const s = split(r.P, x);
  if (s === null) return { nul: false, lit: 0, shadow: 0, share: 1 };
  const litSq = s.lit.reduce((a, c) => a + c * c, 0);
  const shadowSq = s.shadow.reduce((a, c) => a + c * c, 0);
  const tot = litSq + shadowSq;
  if (tot === 0) return { nul: true, lit: 0, shadow: 0, share: 0 };
  return { nul: litSq * 65536 <= t * tot, lit: litSq, shadow: shadowSq, share: litSq / tot };
}

/** annBasis() → the basis of the reader's annihilator, from fifth-number's own `annihilator`: four sixteen-dimensional integer
 *  vectors X with a · X = 0, verified by the kernel itself. [] when the algebra refuses the reader. */
export function annBasis(a) {
  const v = Array.isArray(a) || a instanceof Int8Array ? Array.from(a) : READER;
  if (!nonZero(v)) return [];
  return usable(annihilator(v)) ? annihilator(v).basis : [];
}

/** blindState(k) → a NON-ZERO field the reader is exactly blind to: one of the annihilator's basis vectors, scaled onto the
 *  integer grid. a · X = 0 exactly, so the reader sees nothing of it and the organ has nothing to say — the null is
 *  representable and reachable, not merely defined. null when the algebra refuses the reader. */
export function blindState(k) {
  const b = annBasis();
  if (b.length === 0) return null;
  const i = Number.isInteger(k) ? Math.min(Math.max(k, 0), b.length - 1) : 0;   // clamped, not branched
  return b[i].map((c) => c * SCALE);
}

/** nullField(x) → a surface-shaped object carrying a given sixteen-integer state, for testing the seam directly. */
export function nullField(x) {
  const v = Array.isArray(x) ? x : [];
  const z = [], m = [];
  for (const i of ORGANS) { z.push(num(v[2 * i]) / SCALE); m.push(num(v[2 * i + 1]) / SCALE); }
  return { z, v: m.map((margin) => ({ margin, h: 0.5, mass: 0.5, coverage: 0.5, reach: 0.5 })) };
}

export default { H, SCALE, TOL, READER, ORGANS, usable, reader, stateOf, seamNull, seamNullExact, annBasis, blindState, nullField };
