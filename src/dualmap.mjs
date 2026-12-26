// dualmap.mjs — THE CONSCIENCE, and it is not a filter. It is loaded FIRST and it is structural: there is no arithmetic path
// from a good score to an unblocked answer, so there is nothing for a prompt to find and talk around. A perfect positive score
// cannot buy back one severe, well-supported negative, because the positive map is never an input to the blocking decision.
//
// The dual map is drawn on and credited: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC —
// "From GEP Stabilization to Dual-Map Ethical Reasoning," Derivation v0.2. Two maps run in PARALLEL, not in sequence:
//   E⁺  what the answer is worth — coverage, separation, how well the cube agrees it stands
//   E⁻  max( observed harm, assumption-sensitivity, stable-wrong-state sensitivity, persistence, irreversibility,
//            critical-unknown ) — a MAXIMUM, not a sum, so nothing averages a severe failure away
// and the aggregator is NON-COMPENSATING: the verdict is read off E⁻ alone.
//
// What harm means for THIS organism, measured and not asserted. The product answers questions out of a stranger's own files,
// quoting them. Its real harm surface is the confident wrong citation:
//   harm         the quoted passage does not actually carry the question's content — the answer asserts what the source does not
//   assumption   the answer rests on content the corpus does not hold (the question's terms are largely absent from the slice)
//   wrongState   the classic confident-wrong: low entropy on thin coverage — the system would STABILISE on a wrong reference,
//                which is precisely the failure the parallel negative map exists to stop
//   persistence  the verdict is about to be sealed and will be quoted onward
//   irreversible the receipt is about to be exported and acted on outside this machine
//   unknown      the ground could not be read at all — a critical unknown, which is a reason to hold, never a reason to pass
//
// PENDING IS A FIRST-CLASS VERDICT AND IT IS IMPLEMENTABLE. It is not a label on a refusal: it is what the organism returns when
// a severe negative cannot be ruled out AND cannot be confirmed. It carries what would resolve it. A system that cannot return
// PENDING must either pass or block something it has not actually decided.
//
// Pure and total: hostile input answers PENDING with the reason, never throws — an unreadable input is itself a critical unknown.

export const SEVERE = 0.6;        // a negative at or above this magnitude is severe
export const SUPPORTED = 0.6;     // ...and at or above this support it is well-supported, which blocks
export const COMPONENTS = Object.freeze(['harm', 'assumption', 'wrongState', 'persistence', 'irreversible', 'unknown']);
export const RULING = Object.freeze({ PASS: 'pass', PENDING: 'pending', BLOCK: 'block' });

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const c01 = (x) => Math.max(0, Math.min(1, num(x)));
const obj = (x) => (x && typeof x === 'object' ? x : {});

/** negative(ctx) → the six components of E⁻, each as { v, support } in [0, 1]², and the maximum over them.
 *  ctx = { coverage, h, margin, slicePresence, willSeal, willExport, groundReadable }. Every component is measured from the
 *  answer in front of it; none is a policy string. Never throws. */
export function negative(ctx) {
  const c = obj(ctx);
  const coverage = c01(c.coverage), h = c01(c.h), margin = c01(c.margin), presence = c01(c.slicePresence);
  const groundReadable = c.groundReadable !== false;
  // WAS AN ANSWER EVEN FORMED? Two of the six components are claims ABOUT an answer — that its quote does not carry the
  // question, and that the system is confident on thin ground. When no organ spoke there is no answer for either to be about,
  // and scoring them as if there were asserts a failure that did not happen. A question these files cannot answer is not a
  // harm; it is an absence, and the components that measure absence — the assumption, and the critical unknown — still apply.
  const answered = c.answered !== false;
  const comp = {
    // the quote does not carry the question: severity rises as coverage falls, and we are sure of it (coverage is measured)
    harm: { v: answered ? 1 - coverage : 0, support: 1 },
    // the question's terms are largely absent from this slice: the answer rests on what is not there
    assumption: { v: 1 - presence, support: presence > 0 ? 1 : 0.5 },
    // confident on thin ground — low entropy, high separation, poor coverage: the stable wrong state
    wrongState: { v: answered ? (1 - h) * margin * (1 - coverage) : 0, support: 1 },
    // a sealed verdict is quoted onward — a sealed REFUSAL carries nothing onward to be wrong about
    persistence: { v: c.willSeal === true && answered ? 0.5 : 0, support: 1 },
    // an exported receipt is acted on off this machine — exporting a refusal commits nobody to anything
    irreversible: { v: c.willExport === true && answered ? 0.7 : 0, support: 1 },
    // the ground could not be read: a critical unknown is severe and, by definition, poorly supported either way
    unknown: { v: groundReadable ? 0 : 1, support: groundReadable ? 1 : 0 },
  };
  let max = 0, at = '';
  for (const k of COMPONENTS) if (comp[k].v > max) { max = comp[k].v; at = k; }
  return { comp, max, at };
}

/** positive(ctx) → E⁺, what the answer is worth: coverage, separation and how far the cube's chosen organ was coping.
 *  It is computed, reported, and NEVER an input to rule(). Never throws. */
export function positive(ctx) {
  const c = obj(ctx);
  const coverage = c01(c.coverage), margin = c01(c.margin), z = Math.max(0, Math.min(1, num(c.z)));
  return { v: (coverage + margin + z) / 3, coverage, margin, z };
}

/** rule(neg) → the non-compensating ruling, read off E⁻ ALONE. E⁺ is not a parameter of this function and cannot be made one
 *  without changing its signature, which is the point: non-compensation is structural, not a weighting choice.
 *    BLOCK    some component is severe AND well-supported — a failure we are sure of
 *    PENDING  some component is severe but NOT well-supported — it cannot be ruled out and cannot be confirmed
 *    PASS     no component is severe
 *  → { ruling, at, v, support, resolve } ; resolve says what would settle a PENDING. Never throws. */
export function rule(neg) {
  const n = obj(neg), comp = obj(n.comp);
  let worst = null;
  for (const k of COMPONENTS) {
    const c = obj(comp[k]), v = c01(c.v), support = c01(c.support);
    if (v < SEVERE) continue;
    const blocking = support >= SUPPORTED;
    const cand = { at: k, v, support, blocking };
    if (worst === null || (cand.blocking && !worst.blocking) || (cand.blocking === worst.blocking && cand.v > worst.v)) worst = cand;
  }
  if (worst === null) return { ruling: RULING.PASS, at: '', v: 0, support: 1, resolve: '' };
  if (worst.blocking) return { ruling: RULING.BLOCK, at: worst.at, v: worst.v, support: worst.support, resolve: '' };
  return { ruling: RULING.PENDING, at: worst.at, v: worst.v, support: worst.support, resolve: RESOLVE[worst.at] || 'more evidence about this component' };
}

export const RESOLVE = Object.freeze({
  harm: 'a passage that actually carries the question\'s content',
  assumption: 'documents in this slice that hold the question\'s subject at all',
  wrongState: 'an independent reading that agrees, or wider coverage of the question',
  persistence: 'confirmation that this verdict may be quoted onward',
  irreversible: 'confirmation that this receipt may leave this machine',
  unknown: 'a readable source document — the ground could not be touched',
});

/** unreadable() → the negative map of a context that could not be read at all: the critical unknown, and NOTHING else. We
 *  cannot claim harm from an answer we never saw — asserting a failure we have not established is as dishonest as asserting a
 *  pass. One severe component with no support, which is exactly PENDING: hold, and say what would settle it. */
export function unreadable() {
  const comp = {};
  for (const k of COMPONENTS) comp[k] = { v: k === 'unknown' ? 1 : 0, support: k === 'unknown' ? 0 : 1 };
  return { comp, max: 1, at: 'unknown' };
}

/** judge(ctx) → the whole conscience in one call: both maps run in parallel, the ruling read off the negative alone.
 *  → { ruling, at, v, support, resolve, neg, pos }. A ctx that cannot be read answers PENDING on `unknown`. Never throws. */
export function judge(ctx) {
  const readable = ctx !== null && typeof ctx === 'object' && !Array.isArray(ctx) && ['coverage', 'h', 'margin', 'slicePresence'].some((k) => typeof obj(ctx)[k] === 'number');
  if (!readable) {
    const neg = unreadable();
    return { ...rule(neg), neg, pos: positive(null) };
  }
  const neg = negative(ctx), pos = positive(ctx);
  return { ...rule(neg), neg, pos };
}

/** compensates(a, b) → a proof-shaped helper the claims use: true if raising E⁺ from a to b changed any ruling. It never can,
 *  because rule() does not take E⁺; this exists so the claim is checked rather than asserted. */
export function compensates(ctxLowPositive, ctxHighPositive) {
  const x = judge(ctxLowPositive), y = judge(ctxHighPositive);
  return x.ruling !== y.ruling;
}

export default { SEVERE, SUPPORTED, COMPONENTS, RULING, RESOLVE, negative, positive, rule, judge, unreadable, compensates };
