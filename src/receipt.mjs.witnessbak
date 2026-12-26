// receipt.mjs — POWER THREE: WITNESS. The +1 seals what was concluded and by whom, so a stranger can RE-DERIVE the verdict
// instead of trusting the machine. This is a separate organ on purpose: in this estate the thing that certifies is never the
// thing that acts, and the seal is not written by the cube that answered.
//
// The crossing record is the estate's own published bridge format, reused unchanged: dsi-bridge's gated `seal` / `intact`
// (vendor/dsi-bridge/assertion.mjs) — `{ claim: {s, p, o}, provenance, check_method, status, confidence, sha256 }`, where the
// hash covers the claim, where it came from and how it was checked, so a status can change without changing WHICH claim it is
// and an edit after sealing is caught. Around that record the receipt carries the field read itself, so the selection can be
// re-run: the twelve edge differences, the surface terms, which organ spoke, and in which mode.
//
// A receipt re-derives. `rederive(receipt, answerAgain)` re-runs the organism on the sealed question and checks the seal still
// describes what comes back. A receipt that cannot be re-derived is reported as such; it is never quietly accepted.
//
// Pure and total except for the hash, which is node:crypto through the vendored kernel. Never throws.
import { seal as sealClaim, intact } from './seal.mjs';
import { VERDICT } from './field.mjs';

export const FORMAT = 'zod-receipt/1';
const str = (x) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const r6 = (x) => Math.round(num(x) * 1e6) / 1e6;     // the field is sealed to six places, so a re-derivation matches exactly
/** objOf(x) → x when it is really a thing with fields to read, and an empty one otherwise. One place, so a receipt cannot be
 *  half-read off a string that happened to be truthy. */
export const objOf = (x) => (x !== null && typeof x === 'object' && !Array.isArray(x) ? x : {});

/** witness(args) → the sealed receipt of one answer. args:
 *    question   what was asked
 *    verdict    'spoke' | 'null' | 'pending' | 'pride'
 *    at         which organ spoke (-1 for none), and `label` its plain name
 *    mode       'coast' | 'act' — whether the +1 stayed transparent or intervened
 *    quote,source,doc,at  what was claimed and where it came from
 *    surface    the field read { D, C, R, E, grad, byAxis, dS, z }
 *    ruling     the dual map's ruling
 *    ground     the return-to-ground result
 *    corpusSha  the seal of the corpus the answer came out of
 *  → { ok, receipt } | { ok: false, why }. Never throws. */
export function witness(args) {
  const a = objOf(args);
  const q = str(a.question).trim();
  if (q === '') return { ok: false, why: 'a receipt needs the question it answers' };
  const verdict = Object.values(VERDICT).includes(a.verdict) ? a.verdict : VERDICT.PENDING;
  const quote = str(a.quote), source = str(a.source), doc = str(a.doc);
  const sur = objOf(a.surface);
  const ruling = objOf(a.ruling);
  const ground = objOf(a.ground);
  // the crossing record: the claim is "this question is answered by this passage of this document"
  const sealed = sealClaim({
    claim: { s: q, p: verdict === VERDICT.SPOKE ? 'is answered by' : `is not answered (${verdict})`, o: verdict === VERDICT.SPOKE ? `${quote} — ${source}` : str(ruling.resolve) || 'no organ should speak' },
    provenance: verdict === VERDICT.SPOKE ? `${doc}@${num(a.at)}` : 'the cube returned no organ',
    check_method: `zod 8+1 · organ ${num(a.at)} · mode ${str(a.mode)} · grad ${r6(sur.grad)} · corpus ${str(a.corpusSha).slice(0, 16)}`,
    status: verdict === VERDICT.SPOKE && ground.closed === true ? 'retained' : 'outstanding',
    confidence: verdict === VERDICT.SPOKE ? Math.max(0, Math.min(1, num(ruling.v) ? 1 - num(ruling.v) : num(a.confidence))) : 0,
  });
  if (!sealed.ok) return { ok: false, why: sealed.why };
  return {
    ok: true,
    receipt: {
      format: FORMAT,
      question: q,
      verdict,
      organ: { at: num(a.at), label: str(a.label) },
      mode: str(a.mode),
      answer: verdict === VERDICT.SPOKE ? { quote, source, doc, at: num(a.at2) } : { quote: '', source: '', doc: '', at: -1 },
      field: { D: r6(sur.D), C: r6(sur.C), R: r6(sur.R), E: r6(sur.E), grad: r6(sur.grad), dS: r6(sur.dS), byAxis: (Array.isArray(sur.byAxis) ? sur.byAxis : []).map(r6), z: (Array.isArray(sur.z) ? sur.z : []).map(r6) },
      conscience: { ruling: str(ruling.ruling), at: str(ruling.at), severity: r6(ruling.v), support: r6(ruling.support), resolve: str(ruling.resolve), positive: r6(ruling.pos && ruling.pos.v) },
      ground: { closed: ground.closed === true, why: str(ground.why) },
      corpus: str(a.corpusSha),
      record: sealed.record,
    },
  };
}

/** check(receipt) → { ok, why }: the receipt is well-formed and its crossing record still matches its own hash (so no field of
 *  the claim was edited after sealing). Never throws. */
export function check(receipt) {
  const r = objOf(receipt);
  if (receipt !== r) return { ok: false, why: 'not a receipt' };
  if (r.format !== FORMAT) return { ok: false, why: `not ${FORMAT}` };
  if (!r.record || !intact(r.record)) return { ok: false, why: 'the record does not match its own hash' };
  if (typeof r.question !== 'string' || r.question.trim() === '') return { ok: false, why: 'no question' };
  return { ok: true, why: '' };
}

/** rederive(receipt, answerAgain) → re-run the organism on the sealed question and check the seal still describes what comes
 *  back: the same verdict, the same organ, the same quote, and a field read that matches to six places. answerAgain(question)
 *  returns a fresh { verdict, organ:{at}, answer:{quote}, field:{grad,dS} } shaped like a receipt. Never throws.
 *  → { ok, why, differs: [...] } */
export function rederive(receipt, answerAgain) {
  const c = check(receipt);
  if (!c.ok) return { ok: false, why: c.why, differs: [] };
  if (typeof answerAgain !== 'function') return { ok: false, why: 'nothing to re-derive with', differs: [] };
  let fresh = null;
  try { fresh = answerAgain(receipt.question); } catch { fresh = null; }
  const f = objOf(fresh);
  if (fresh !== f) return { ok: false, why: 'the organism did not answer', differs: [] };
  const differs = [];
  if (str(f.verdict) !== str(receipt.verdict)) differs.push('verdict');
  if (num(f.organ && f.organ.at) !== num(receipt.organ && receipt.organ.at)) differs.push('organ');
  if (str(f.answer && f.answer.quote) !== str(receipt.answer && receipt.answer.quote)) differs.push('quote');
  if (r6(f.field && f.field.grad) !== r6(receipt.field && receipt.field.grad)) differs.push('gradient');
  if (r6(f.field && f.field.dS) !== r6(receipt.field && receipt.field.dS)) differs.push('surface');
  return { ok: differs.length === 0, why: differs.length === 0 ? '' : `re-derivation differs: ${differs.join(', ')}`, differs };
}

export default { FORMAT, objOf, witness, check, rederive };
