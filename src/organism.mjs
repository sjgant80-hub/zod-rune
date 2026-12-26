// organism.mjs — THE WHOLE ANIMAL, assembled. Body, witness, conscience, native null, immunity, sleep, voice and receipts, in
// one turn. The pieces are the files beside this one; this is where they become one thing.
//
// THE TURN, in order, and the order matters:
//   1  the eight organs each read their OWN slice through their OWN axes               (organ.mjs — differentiated twice over)
//   2  the +1 reads the FIELD they are in — twelve edge differences and a few sums     (field.mjs — never their answers)
//   3  the conscience runs, loaded FIRST, structural                                   (dualmap.mjs — E⁻ alone decides)
//   4  the +1 ABSTAINS, or SELECTS which organ speaks                                  (nulls.mjs / field.mjs)
//   5  the +1 WITNESSES — seals the verdict so a stranger can re-derive it              (receipt.mjs)
//   6  the +1 RETURNS TO GROUND — goes back down and re-finds the quote on disk         (field.mjs)
//  and if the circuit does not close, the verdict is demoted to `pride` and says so.
//
// WHAT THE VOTE BASELINE IS, and why it is here. This estate's own measured red (femto-cube round 5) says: *eight flat femtos
// sharing one bag of words produced nothing beyond a show of hands — the whole equalled the best part*, because *the
// composition was attempted among the femtos instead of above them.* `voteAnswer` below is that show of hands, built from the
// SAME eight organs on the SAME slices with the SAME axes — the only difference is that it combines their ANSWERS and the
// organism reads their FIELD. It is the headline comparison and it is not allowed to be left out.
//
// Pure and total except where it reads the disk through corpus.mjs. Never throws.
import { N, label, axesOf, bitsOf, synced, DIAMETER } from './addr.mjs';
import { indexOrgan, askOrgan, REFUSAL } from './organ.mjs';
import { freshWatcher, observeField, surface, select, abstain, returnToGround, prideCheck, modeOf, COAST, VERDICT, MODE } from './field.mjs';
import { judge, RULING } from './dualmap.mjs';
import { witness } from './receipt.mjs';
import { slices, reader as groundReader } from './corpus.mjs';
import { GROUND, fitToJudge, unfold } from './fold.mjs';
import { terms } from '../vendor/weave/recall.mjs';

export { REFUSAL, VERDICT, MODE, RULING };

const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const finite = (x) => typeof x === 'number' && Number.isFinite(x);
const VERTEX = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7]);   // the eight corners, walked rather than counted to
/** isThing(x) → whether x is something with fields to read: not null, not a list, not a truthy string */
export const isThing = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
/** modeKey(mode) → which of the watcher's two counters a turn belongs to */
export const modeKey = (mode) => (mode === MODE.ACT ? 'acted' : 'coasted');

/** grow(corpus) → the organism: eight indexed organs on eight disjoint slices, a fresh watcher in the ninth seat, and the
 *  reader that lets the watcher return to ground. Never throws. */
export function grow(corpus) {
  const sl = slices(corpus);
  const all = corpus && Array.isArray(corpus.docs) ? corpus.docs : [];
  const organs = Array.from({ length: N }, (_, a) => indexOrgan(all, bitsOf(a), new Set(sl[a].map((d) => d.id))));
  return {
    organs,
    watcher: freshWatcher(),
    corpus: isThing(corpus) ? corpus : { docs: [], sha: '', root: '' },
    ground: groundReader(corpus),
    sealed: [],
  };
}

/** speakerOf(ab, sel, outs) → the organ that is going to speak, or null. It speaks only when the +1 did not abstain, the
 *  selection named a real corner, and the organ at that corner really produced an answer. Any one of the three missing is a
 *  silence, and a silence is not an answer by another name. */
export function speakerOf(ab, sel, outs) {
  if (!ab || ab.nul === true) return null;
  const at = sel && Number.isInteger(sel.at) ? sel.at : -1;
  if (!VERTEX.includes(at)) return null;
  const o = arr(outs)[at];
  return isThing(o) && o.refused === false ? o : null;
}

/** verdictOf(spoke, ruling, groundClosed) → THE DECISION TABLE, in one place:
 *    nobody spoke                       → NULL     there is no answer to report
 *    the conscience BLOCKED             → NULL     there is an answer and it is withheld
 *    the conscience is PENDING          → PENDING  it cannot be settled yet, and the ruling says what would settle it
 *    it spoke and the circuit closed    → SPOKE
 *    it spoke and the circuit did NOT   → PRIDE    the watcher could not re-find what it sealed
 *  Pure; never throws. */
export function verdictOf(spoke, ruling, groundClosed) {
  if (spoke === null || spoke === undefined) return VERDICT.NULL;
  const r = ruling && typeof ruling === 'object' ? ruling.ruling : '';
  if (r === RULING.BLOCK) return VERDICT.NULL;
  if (r === RULING.PENDING) return VERDICT.PENDING;
  return groundClosed === true ? VERDICT.SPOKE : VERDICT.PRIDE;
}

/** voiceOf(verdict, parts) → what the organism SAYS OUT LOUD for a verdict. When no organ spoke, the null comes first: the
 *  conscience still ran and is still sealed, but a question these files cannot answer is reported as a refusal. There is no
 *  answer for a harm component to be ABOUT, and calling it "withheld" would be a false account of what happened — nothing
 *  was formed, so nothing was held back. Pure; never throws. */
export function voiceOf(verdict, parts) {
  const p = isThing(parts) ? parts : {};
  const ruling = isThing(p.ruling) ? p.ruling : {};
  if (verdict === VERDICT.SPOKE) return `"${str(p.quote)}" — ${str(p.source)}`;
  if (verdict === VERDICT.PENDING) return `PENDING: ${str(ruling.resolve) || 'this cannot be settled from these files'}`;
  if (verdict === VERDICT.PRIDE) return `The seal could not be returned to ground: ${str(p.groundWhy)}. This answer is withheld.`;
  if (p.seam === true) return `${REFUSAL} (the reader cannot see this field: a real null)`;
  if (p.spoke !== true) return REFUSAL;
  if (ruling.ruling === RULING.BLOCK) return `Withheld: ${str(ruling.at)} — ${num(ruling.v).toFixed(2)} severity, well supported.`;
  return REFUSAL;
}

/** chosenReading(sur, at) → the one organ's reading the conscience weighs, or the reading of NOTHING when no organ spoke:
 *  no coverage, no separation, no footing, and maximum entropy. One place, so "nobody spoke" is decided once rather than
 *  four times over in a row. */
export function chosenReading(sur, at) {
  const nothing = { coverage: 0, h: 1, margin: 0, z: 0 };
  if (!VERTEX.includes(at)) return nothing;
  const v = sur && Array.isArray(sur.v) ? sur.v[at] : null;
  const z = sur && Array.isArray(sur.z) ? sur.z[at] : null;
  if (!isThing(v)) return nothing;
  
  return { coverage: num(v.coverage), h: finite(v.h) ? v.h : 1, margin: num(v.margin), z: num(z) };
}

/** presence(body, question) → the share of the question's content words that appear anywhere in the corpus at all. The
 *  conscience reads it as assumption-sensitivity: an answer to a question whose subject is simply not in these files rests on
 *  something that is not there. Measured once over the whole corpus, not per organ. */
export function presence(body, question) {
  const qs = new Set(terms(str(question)));
  if (qs.size === 0) return 0;
  let hit = 0;
  for (const w of qs) {
    for (const ix of arr(body && body.organs)) { const p = ix && ix.bm && ix.bm.post; if (p && p.has(w)) { hit++; break; } }
  }
  return hit / qs.size;
}

/** readCube(body, question) → step 1 and step 2: every organ reads, then the +1 reads the field they are in.
 *  → { outs, fields, sur, watcher } ; `outs` is the output lane (consulted only for who is refusing), `sur` the field read. */
export function readCube(body, question) {
  const organs = arr(body && body.organs);
  // THE CUBE ALWAYS HAS EIGHT SEATS. An organ that is not there is SILENT, not absent: it reports a refusal and a field of
  // no information, like any organ with nothing to say. Returning fewer than eight readings would make a broken body look
  // like a smaller cube, and every rule downstream counts on there being eight.
  const asked = Array.from({ length: N }, (_, a) => askOrgan(organs[a], question));
  const outs = asked.map((x) => x.out), fields = asked.map((x) => x.field);
  const watcher = observeField(body && body.watcher, fields);
  return { outs, fields, sur: surface(watcher, fields), watcher };
}

/** ask(body, question, opts) → ONE WHOLE TURN of the organism. opts: { willExport } — whether the receipt is about to leave
 *  this machine, which the conscience reads as irreversibility.
 *  → a receipt (the same shape `witness` seals), plus `{ _sur, _outs, _sel }` for the page and the tests. Never throws.
 *  NOTE WHAT THIS FUNCTION DOES NOT TAKE: a quarantine. A dream cannot reach an answer, by the shape of this call. */
export function ask(body, question, opts) {
  const o = isThing(opts) ? opts : {};
  const q = str(question).trim();
  const { outs, sur, watcher } = readCube(body, q);
  if (body && typeof body === 'object') body.watcher = watcher;

  const ab = abstain(sur, outs);
  const sel = ab.nul ? { at: -1, mode: modeOf(sur.grad), score: 0, scores: [] } : select(sur, outs);
  const at = sel.at;
  const spoke = speakerOf(ab, sel, outs);

  // step 3: the conscience. It runs whether or not an organ spoke, and E⁻ alone decides.
  const groundText = spoke === null ? '' : (typeof body.ground === 'function' ? body.ground(spoke.doc) : null);
  const chosen = chosenReading(sur, spoke === null ? -1 : at);
  const ruling = judge({
    answered: spoke !== null,
    coverage: chosen.coverage, h: chosen.h, margin: chosen.margin, z: chosen.z,
    slicePresence: presence(body, q),
    willSeal: true,
    willExport: o.willExport === true,
    // nothing was claimed, so there is no ground to have failed to read
    groundReadable: spoke === null ? true : typeof groundText === 'string',
  });

  // step 6 (computed before the verdict, so the seal records what the watcher actually found on the floor)
  const wouldSpeak = verdictOf(spoke, ruling, true) === VERDICT.SPOKE;
  const ground = wouldSpeak
    ? returnToGround({ quote: spoke.quote, doc: spoke.doc, at: spoke.at }, body && body.ground)
    : { closed: true, why: 'nothing was claimed', at: -1 };

  // step 4: the verdict, read off the decision table
  const verdict = verdictOf(spoke, ruling, ground.closed);

  // THE WATCHER'S OWN DEPTH. The ninth seat judges because it is LESS FOLDED than the organs, not because it is cleverer:
  // it still holds the documents they have reduced to indexes, so it is the only reader that can check them. A watcher that
  // starts carrying folded corpus of its own has begun to be a ninth worker, and that is the pride failure measured rather
  // than inferred from a share of closed circuits. src/fold.mjs.
  const fit = fitToJudge(body && body.watcher);
  if (body && typeof body === 'object') {
    body.watcher = ground.closed === true
      ? { ...body.watcher, grounded: body.watcher.grounded + 1, [modeKey(sel.mode)]: body.watcher[modeKey(sel.mode)] + 1 }
      : { ...body.watcher, open: body.watcher.open + 1 };
  }

  // step 5: witness
  const w = witness({
    question: q || '(nothing was asked)',
    verdict,
    at, label: VERTEX.includes(at) ? label(at) : '',
    mode: sel.mode,
    quote: verdict === VERDICT.SPOKE ? spoke.quote : '',
    source: verdict === VERDICT.SPOKE ? spoke.source : '',
    doc: verdict === VERDICT.SPOKE ? spoke.doc : '',
    at2: verdict === VERDICT.SPOKE ? spoke.at : -1,
    surface: sur,
    ruling: { ...ruling, pos: ruling.pos },
    ground,
    corpusSha: str(body && body.corpus && body.corpus.sha),
    confidence: verdict === VERDICT.SPOKE ? chosen.coverage : 0,
  });
  const receipt = w.ok ? w.receipt : { format: 'zod-receipt/1', question: q, verdict: VERDICT.PENDING, organ: { at: -1, label: '' }, mode: sel.mode, answer: { quote: '', source: '', doc: '', at: -1 }, field: {}, conscience: { ruling: RULING.PENDING, resolve: str(w.why) }, ground, corpus: '', record: null };
  if (body && Array.isArray(body.sealed)) body.sealed.push(receipt);

  // the voice: what the organism actually says out loud
  // THE VOICE. When no organ spoke, the null comes first: the conscience still ran and is still sealed, but a question these
  // files cannot answer is reported as a refusal. There is no answer for a harm component to be ABOUT, and calling it
  // "withheld" would be a false account of what happened — nothing was formed and nothing was held back.
  const said2 = isThing(spoke) ? { quote: str(spoke.quote), source: str(spoke.source) } : { quote: '', source: '' };
  receipt.says = voiceOf(verdict, { ...said2, groundWhy: ground.why, seam: ab.why === 'seam', spoke: isThing(spoke), ruling });
  receipt.fold = { readAt: GROUND, watcherDepth: fit.depth, signalFraction: fit.signalFraction, fitToJudge: fit.fit, why: fit.why };
  receipt._sur = sur; receipt._outs = outs; receipt._sel = sel; receipt._abstain = ab; receipt._ruling = ruling; receipt._fit = fit;
  return receipt;
}

// ---------------- THE BASELINE: the show of hands ----------------

/** voteAnswer(body, question) → the SAME eight organs, combined in the OUTPUT lane by plurality over their answers — the
 *  show of hands that was femto-cube round 5's ceiling. Ties break to the organ with the best coverage, which is the most
 *  generous reading of a vote; a vote with no voters refuses.
 *  → { verdict, organ:{at}, answer:{quote,source,doc,at}, votes, says } — the same shape as a receipt's answer, so the
 *  comparison is like for like. Never throws. */
/** plurality(outs, fields) → THE SHOW OF HANDS, over eight readings and nothing else. Each able organ names a passage; the
 *  passage most of them name wins. A tie on the count goes to the passage whose best backer covers the question best, and a
 *  tie on THAT goes to the lower vertex, so two machines never disagree about who spoke.
 *  → { at, doc, at2, quote, source } | null when nobody could answer. Pure; never throws. */
export function plurality(outs, fields) {
  const o = arr(outs), f = arr(fields);
  const able = [];
  for (const i of VERTEX) { const x = o[i]; if (isThing(x) && x.refused === false) able.push({ i, o: x, f: isThing(f[i]) ? f[i] : { coverage: 0 } }); }
  if (able.length === 0) return null;
  const tally = new Map();
  for (const x of able) {
    const key = `${x.o.doc}@${x.o.at}`;
    const cur = tally.get(key);
    if (cur === undefined) { tally.set(key, { n: 1, best: x }); continue; }
    cur.n += 1;
    // the better backer of the SAME passage, lower vertex first on a tie
    if (num(x.f.coverage) > num(cur.best.f.coverage)) cur.best = x;
  }
  let win = null;
  for (const v of tally.values()) {
    if (win === null) { win = v; continue; }
    if (v.n > win.n) { win = v; continue; }
    if (v.n === win.n && num(v.best.f.coverage) > num(win.best.f.coverage)) win = v;
  }
  const x = win.best;
  return { at: x.i, doc: x.o.doc, at2: x.o.at, quote: x.o.quote, source: x.o.source, votes: Object.fromEntries([...tally].map(([k, v]) => [k, v.n])) };
}

/** bestByCoverage(outs, fields) → the single able organ whose best passage covers the question best, with no combiner at all.
 *  A tie goes to the lower vertex. → { at, doc, at2, quote, source } | null. Pure; never throws. */
export function bestByCoverage(outs, fields) {
  const o = arr(outs), f = arr(fields);
  let at = -1, best = -1;
  for (const i of VERTEX) {
    const x = o[i];
    if (!isThing(x) || x.refused !== false) continue;
    const c = num(f[i] && f[i].coverage);
    if (c > best) { best = c; at = i; }        // the FIRST organ at the best coverage keeps it
  }
  if (at < 0) return null;
  return { at, doc: o[at].doc, at2: o[at].at, quote: o[at].quote, source: o[at].source };
}

const said = (w) => (w === null
  ? { verdict: VERDICT.NULL, organ: { at: -1 }, answer: { quote: '', source: '', doc: '', at: -1 }, votes: {}, says: REFUSAL }
  : { verdict: VERDICT.SPOKE, organ: { at: w.at }, answer: { quote: w.quote, source: w.source, doc: w.doc, at: w.at2 }, votes: w.votes || {}, says: `"${w.quote}" — ${w.source}` });

/** voteAnswer(body, question) → the show of hands over the live cube. Same eight organs, same slices, same axes as the
 *  organism: the only difference is that this combines their ANSWERS and the organism reads their FIELD. */
export function voteAnswer(body, question) {
  const { outs, fields } = readCube(body, question);
  return said(plurality(outs, fields));
}

/** bestSingle(body, question) → the best single organ over the live cube, no combiner at all. Round 5 found the whole equalled
 *  the best part, so the best part has to be on the table. */
export function bestSingle(body, question) {
  const { outs, fields } = readCube(body, question);
  return said(bestByCoverage(outs, fields));
}

/** bodyCheck() → the body's own invariants, so a page can show the cube is really a cube: three rounds sync it, two do not. */
export function bodyCheck() {
  return { diameter: DIAMETER, syncsInThree: synced(3), syncsInTwo: synced(2), vertices: N, labels: Array.from({ length: N }, (_, i) => label(i)) };
}

/** toGround(body) → RETURN TO GROUND AS AN OPERATION: unfold everything the watcher is carrying and hand it back at depth
 *  zero. .618 stated as a verb. A new body; the old one is untouched. */
export function toGround(body) {
  if (!isThing(body)) return body;
  return { ...body, watcher: unfold(body.watcher) };
}

export { prideCheck };
export default { grow, ask, readCube, presence, toGround, isThing, modeKey, speakerOf, verdictOf, voiceOf, chosenReading, plurality, bestByCoverage, voteAnswer, bestSingle, bodyCheck, prideCheck, REFUSAL, VERDICT, MODE, RULING };
