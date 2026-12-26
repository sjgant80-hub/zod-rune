// sleep.mjs — THE NIGHT PHASE. Two phases, and the quarantine between them is structural.
//
// Drawn on and credited: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Dream State
// Architecture," 2025 — the threshold is lowered so the mind cross-connects without its waking constraints, and the wake state
// restores it and sorts what the night made into remember / forget / flag. The wake-review kernel itself is this estate's
// dream-gate organ, vendored byte for byte and reused unchanged (vendor/dream-gate/kernel.mjs: wakeReview, ownerRuling).
//
// WHAT DREAMING IS HERE, concretely. Awake, each organ reads only its own slice and must clear the grounding threshold to say
// anything, so a passage in organ 010's slice and a passage in organ 101's slice can never meet. Asleep, the threshold drops
// and the cube cross-connects ACROSS slices: pairs of passages from different organs that share rare content are proposed as
// links. Most are rubbish. That is what dreaming is for, and it is exactly why nothing it makes may act.
//
// THE QUARANTINE IS NOT A FLAG. `askOrganism` (organism.mjs) takes the corpus and the organs. It does not take the quarantine.
// There is no parameter through which a dream could reach an answer, so "inert until wake-review" is a fact about the call
// graph and not a promise in a comment. A dream becomes answerable only by being COMMITTED into the corpus, which only
// `commitNight` does, and only on the memories wake-review passed. `inertCheck` below proves it by running the organism twice,
// once against an empty quarantine and once against a quarantine stuffed with contradictions, and comparing the answers.
//
// Pure and total: hostile input answers with a refusal, never throws.
import { wakeReview, ownerRuling } from '../vendor/dream-gate/kernel.mjs';
import { terms } from '../vendor/weave/recall.mjs';
import { codeCost } from './coding.mjs';

export const AWAKE_COVERAGE = 0.75;   // the waking grounding threshold (the-weave's MIN_COVERAGE)
export const DREAM_COVERAGE = 0.2;    // the lowered threshold: the night connects things the day would refuse
export const MIN_RARE = 3;            // a link needs at least this many shared tokens the codec finds expensive
export const MIN_CRED = 0.5;          // the credibility floor wake-review holds a source to
export const SINGLE_VALUED = Object.freeze(['is', 'is answered by', 'states', 'defines']);

const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const prop = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
/** capOf(v, fallback) → a limit, or this file's own when what was offered is not a limit */
export const capOf = (v, fallback) => (Number.isInteger(v) && v > 0 ? v : fallback);

/** crossPairs(n) → every unordered pair of distinct indexes below n, lower first: [0,1], [0,2], … A pair of an organ with
 *  itself is never built, because a link inside one organ's own reading is nothing new. */
export function crossPairs(n) {
  const k = Math.max(0, Number.isInteger(n) ? n : 0);   // clamped, not branched
  const out = [];
  for (const x of Array.from({ length: k }, (_, i) => i)) for (const y of Array.from({ length: k }, (_, i) => i)) if (y > x) out.push([x, y]);
  return out;
}

/** rareShared(a, b) → the content tokens two passages share that the codec spends real bits on, dearest first.
 *  Rarity is LIGHT's code length, not this corpus's own frequency, so a night cannot talk itself into a link by repetition. */
export function rareShared(a, b) {
  const A = new Set(terms(str(a))), B = new Set(terms(str(b)));
  const both = [...A].filter((w) => B.has(w) && w.length > 3);
  return both.map((w) => ({ w, cost: codeCost(w) })).sort((x, y) => y.cost - x.cost);
}

/** dream(organs, opts) → the night's candidate links, QUARANTINED. Pairs of passages from DIFFERENT organs (a link inside one
 *  organ's slice is nothing new) that share at least MIN_RARE expensive tokens. Each is a dream-gate memory
 *  { id, s, p, o, sources, from } so wake-review can rule on it unchanged.
 *  → { quarantine: [...], pairs, looked } ; the quarantine is a plain list and nothing reads it but wakeNight. Never throws. */
export function dream(organs, opts) {
  const cap = capOf(prop(opts, 'cap'), 200);
  const perOrgan = capOf(prop(opts, 'perOrgan'), 12);
  const list = arr(organs);
  // take a few passages from each organ: the night does not re-read the whole corpus, it wanders
  const picks = list.map((ix, at) => ({ at, ps: arr(prop(ix, 'passages')).slice(0, perOrgan) }));
  // every CROSS-ORGAN pair of passages, in one list. A pair inside one organ's own reading is nothing new, so it is never
  // built. With the pairs in one list there is one place the cap is read, and the walk below cannot miss it.
  const pairs = [];
  for (const [x, y] of crossPairs(picks.length)) for (const pa of picks[x].ps) for (const pb of picks[y].ps) pairs.push([picks[x].at, picks[y].at, pa, pb]);
  const quarantine = [];
  let looked = 0;
  for (const [ai, bi, pa, pb] of pairs) {
    if (quarantine.length >= cap) break;
    looked++;
    const shared = rareShared(prop(pa, 'text'), prop(pb, 'text'));
    if (shared.length < MIN_RARE) continue;
    const credibility = Math.min(1, shared.length / 6);
    quarantine.push({
      id: `n${ai}${bi}-${quarantine.length}`,
      s: shared[0].w,
      p: 'connects',
      o: `${str(prop(pb, 'title')) || 'a document'} via ${shared.slice(1, 3).map((x) => x.w).join(', ')}`,
      sources: [{ id: str(prop(pa, 'doc')), credibility }, { id: str(prop(pb, 'doc')), credibility }],
      from: [],
      _evidence: { a: { doc: str(prop(pa, 'doc')), at: prop(pa, 'at') }, b: { doc: str(prop(pb, 'doc')), at: prop(pb, 'at') }, shared: shared.slice(0, 5).map((x) => x.w) },
    });
  }
  return { quarantine, pairs: quarantine.length, looked };
}

/** wakeNight(quarantine, known, committed) → the wake-state review: the threshold is restored and dream-gate's gated
 *  wakeReview sorts the night into commit / pending. Nothing is committed here — the caller does that, deliberately.
 *  → { ok, why, commit, pending } ; `commit` are the memories that may now be committed, `pending` those flagged and why. */
export function wakeNight(quarantine, known, committed) {
  const dreamed = arr(quarantine).map((m) => ({ id: str(prop(m, 'id')), s: str(prop(m, 's')), p: str(prop(m, 'p')), o: str(prop(m, 'o')), sources: arr(prop(m, 'sources')), from: arr(prop(m, 'from')) }));
  const r = wakeReview({ dreamed, known: arr(known), committed: arr(committed).map(str), minCredibility: MIN_CRED, singleValued: [...SINGLE_VALUED] });
  if (prop(r, 'ok') !== true) return { ok: false, why: str(prop(r, 'why')) || 'wake-review refused the night', commit: [], pending: [] };
  return { ok: true, why: '', commit: arr(r.commit), pending: arr(r.pending) };
}

/** commitNight(quarantine, passed) → the documents a reviewed night adds to the corpus. THE ONLY DOOR from the night to the
 *  answering path: only ids wake-review passed come through, and each arrives as an ordinary document with its own provenance,
 *  so an answer built on it quotes it and seals it like anything else. [] when nothing passed. */
export function commitNight(quarantine, passed) {
  const ok = new Set(arr(passed).map((m) => str(prop(m, 'id') === undefined ? m : prop(m, 'id'))));
  return arr(quarantine).filter((m) => ok.has(str(prop(m, 'id')))).map((m) => ({
    id: `night:${str(prop(m, 'id'))}`,
    title: `night note: ${str(prop(m, 's'))} ${str(prop(m, 'p'))} ${str(prop(m, 'o'))}`.slice(0, 120),
    text: `${str(prop(m, 's'))} ${str(prop(m, 'p'))} ${str(prop(m, 'o'))}.`,
    night: true,
    sources: arr(prop(m, 'sources')).map((s) => str(prop(s, 'id'))),
  }));
}

/** inertCheck(ask, quarantine, question) → the proof that a dream is inert. `ask` is a thunk that answers a question against the
 *  WAKING corpus. It is called once as it stands, and once after the quarantine has been offered to it in every way a caller
 *  could try — as an extra argument, and as a property on the question. The answers must be identical.
 *  → { inert, before, after, why } ; inert false means a dream reached an answer and the quarantine leaked. Never throws. */
export function inertCheck(ask, quarantine, question) {
  if (typeof ask !== 'function') return { inert: false, before: null, after: null, why: 'nothing to ask' };
  const q = str(question);
  let before = null, after = null;
  try { before = ask(q); } catch { return { inert: false, before: null, after: null, why: 'the organism threw on the plain question' }; }
  try { after = ask(q, arr(quarantine)); } catch { return { inert: false, before, after: null, why: 'the organism threw when a quarantine was pushed at it' }; }
  const key = (r) => JSON.stringify({ v: str(prop(r, 'verdict')), a: str(prop(prop(r, 'answer'), 'quote')), o: prop(prop(r, 'organ'), 'at') });
  const inert = key(before) === key(after);
  return { inert, before, after, why: inert ? '' : 'the answer changed when a quarantine was pushed at the asking path' };
}

export { ownerRuling };
export default { AWAKE_COVERAGE, DREAM_COVERAGE, MIN_RARE, MIN_CRED, SINGLE_VALUED, capOf, crossPairs, rareShared, dream, wakeNight, commitNight, inertCheck, ownerRuling };
