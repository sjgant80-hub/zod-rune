// organ.mjs — ONE VERTEX ORGAN of the cube. Eight of these sit on the corners; each reads the corpus through its OWN three
// reading axes and holds its OWN slice of the documents, so no two organs see the same thing. This is the fix for the named
// cause of this estate's own red (femto-cube round 5): *eight flat femtos sharing one bag of words produced nothing beyond a
// show of hands, because the composition was attempted among the femtos instead of above them.* Eight identical readers of one
// input can only ever vote. These eight are differentiated twice over — by axis and by slice — so there is something to select.
//
// An organ answers EXTRACTIVELY: it never generates. Its answer is a real passage of the user's own documents, quoted, with the
// document named — or an honest refusal. The retrieve → ground → quote-or-refuse turn is the-weave's gated recall kernel
// (vendor/weave/recall.mjs), reused unchanged; the scoring field below is this build's.
//
// THE TWO LANES. An organ returns both:
//   the OUTPUT lane  { refused, quote, source, answer }   — what it would say
//   the FIELD  lane  { h, coverage, margin, mass, reach } — the state of its reading, which the ninth seat reads
// The +1 reads the FIELD and never the output. Round 5 and round 6 of femto-cube both composed in the output lane — they
// combined the members' answers — and both ended at or below the best single member. Composing above the organs means reading
// the field they are in, not the answers they produced.
//
// Pure and total: hostile input never throws.
import { terms, buildIndex, REFUSAL, MIN_COVERAGE } from '../vendor/weave/recall.mjs';
import { codeCost } from './coding.mjs';

export { REFUSAL };
export const TOPK = 8;             // how many candidate passages an organ ranks; its field is read over these
export const MAXUNITS = 40000;     // the most passages one document may be cut into
export const MAXPASSAGES = 400000; // the most passages one organ may hold, over the whole corpus
export const MIN_MARGIN = 0.02;    // below this separation between the best and the second passage the organ is not deciding

const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => { try { return typeof x === 'string' ? x : x == null ? '' : String(x); } catch { return ''; } };
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
const prop = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
/** capOf(v, fallback) → a limit, or the file's own when what was offered is not a limit. One place, one comparison. */
export const capOf = (v, fallback) => (Number.isInteger(v) && v > 0 ? v : fallback);

// ---------------- the three reading axes ----------------
// bit 0 form: lexical reads content words; structural reads ADJACENT PAIRS of them, so word order carries.
// bit 1 scope: local splits a document into sentences and indexes those; global indexes whole paragraphs.
// bit 2 coding: literal weights a shared term by document statistics (BM25 idf); compressed weights it by its LIGHT code
//               length — how many bits the estate's own codec spends on it — so rare, information-dense terms lead and
//               surface frequency does not. Two different readings of the same text, not two settings of one.

export const PAIR = 'q7q';   // the marker that joins an adjacent pair into ONE token

/** shingles(ws) → adjacent pairs of content words, joined into a single token (the structural reading); [] when there are
 *  fewer than two.
 *  The marker is 'q7q' and not an underscore for a reason the mutation gate found: the index is built through the-weave's
 *  `terms`, which keeps only runs of letters and digits, so "heron_stood" was being split straight back into "heron" and
 *  "stood" and the word ORDER never reached the index at all — the structural organs were secretly lexical ones. A marker made
 *  of letters and digits survives that tokenisation, so a pair stays one token. No English word contains q7q. */
export function shingles(ws) {
  const w = arr(ws).map(str);
  const out = [];
  for (let i = 0; i + 1 < w.length; i++) out.push(`${w[i]}${PAIR}${w[i + 1]}`);
  return out;
}

export const ORDER_WEIGHT = 3;     // a structural organ counts a matching adjacent pair as worth this many matching words

/** readTerms(text, form) → the tokens an organ of that form reads.
 *    lexical (0)     the content words.
 *    structural (1)  the content words AND the adjacent pairs, the pairs repeated ORDER_WEIGHT times so word ORDER carries
 *                    the weight. A structural organ reads the same content as a lexical one and is rewarded when the order
 *                    matches too. (Round 1 indexed pairs ALONE, which made a structural organ unable to answer any query whose
 *                    words are not adjacent in the source — a reading axis that cannot answer is a broken organ, not an axis.
 *                    See data/SEAL-HISTORY.md.) */
export function readTerms(text, form) {
  const ws = terms(str(text));
  if (form !== 1) return ws;
  const out = ws.slice();
  for (const s of shingles(ws)) for (let k = 0; k < ORDER_WEIGHT; k++) out.push(s);
  return out;
}

/** units(text, scope) → the passages an organ of that scope indexes: sentences (0) or paragraphs (1).
 *  Every unit keeps the character offset where it starts, so a quote can be found again in the ground. */
export function units(text, scope, cap) {
  const t = str(text);
  const max = capOf(cap, MAXUNITS);
  if (t === '') return [];
  const out = [];
  if (scope === 1) {
    let at = 0;
    for (const p of t.split(/\n[ \t]*\n+/)) {
      const s = p.trim();
      if (s.length > 1) out.push({ text: s, at: t.indexOf(s, at) });
      at += p.length + 2;
      if (out.length > max) break;
    }
  } else {
    const re = /[^.!?\n]+[.!?]*/g;
    let m;
    while ((m = re.exec(t)) !== null) {
      const s = m[0].trim();
      if (s.length > 1) out.push({ text: s, at: m.index + m[0].indexOf(s[0]) });
      if (out.length > max) break;
    }
  }
  return out;
}

// ---------------- the organ's index ----------------

export const HOME_BOOST = 1.25;    // an organ scores a passage from its OWN slice this much higher: its emphasis, not its blinkers

/** indexOrgan(docs, axes, home) → an organ's own index. docs = [{ id, title, text }] — the WHOLE corpus; `home` is the set of
 *  document ids in this organ's own slice, which it scores HOME_BOOST higher. axes = { form, scope, coding }.
 *
 *  Why every organ reads the whole corpus. Round 1 gave each organ a DISJOINT eighth of the documents, and the measurement
 *  that came back said exactly what that does: on 239 of 240 questions there were fewer than two organs able to answer at all,
 *  so there was nothing above them to select and the +1 tied the vote by construction. A cube whose vertices cannot both be
 *  candidates for the same question is not a mind, it is a filing cabinet. The eight stay differentiated by their three
 *  reading axes and by which slice they hold at home; they are no longer differentiated by being blind to each other's files.
 *  (data/SEAL-HISTORY.md carries the measurement and the reasoning.)
 *
 *  passages carry { doc, title, at, text, home } so the ground can be re-touched later. Never throws. */
export function indexOrgan(docs, axes, home, caps) {
  const maxPassages = capOf(prop(caps, 'passages'), MAXPASSAGES);
  const maxUnits = capOf(prop(caps, 'units'), MAXUNITS);
  const a = axes && typeof axes === 'object' ? axes : {};
  const form = a.form === 1 ? 1 : 0, scope = a.scope === 1 ? 1 : 0, coding = a.coding === 1 ? 1 : 0;
  const mine = home instanceof Set ? home : new Set(arr(home).map(str));
  const passages = [], texts = [];
  for (const d of arr(docs)) {
    const id = str(d && d.id), title = str(d && d.title) || id, text = str(d && d.text);
    const atHome = mine.has(id);
    for (const u of units(text, scope, maxUnits)) { passages.push({ doc: id, title, at: u.at, text: u.text, home: atHome }); texts.push({ text: readTerms(u.text, form).join(' ') }); }
    if (passages.length > maxPassages) break;
  }
  // the-weave's gated BM25 index, built over this organ's own tokenisation
  const bm = buildIndex(texts);
  // the compressed reading needs each token's LIGHT code length; it is cached per index, computed on demand
  const costs = new Map();
  return { form, scope, coding, passages, bm, costs, n: passages.length };
}

// ---------------- scoring: the two codings ----------------

/** bm25(index, qs) → [{ i, score }] over the passages, by the-weave's index statistics (the literal reading) */
export function bm25(index, qs) {
  const ix = index && index.bm, q = arr(qs).map(str);
  if (!ix || !ix.post) return [];
  const k1 = 1.5, b = 0.75, acc = new Map();
  for (const w of new Set(q)) {
    const post = ix.post.get(w);
    if (!post) continue;
    const idf = Math.log(1 + (ix.n - post.length + 0.5) / (post.length + 0.5));
    for (const [i, c] of post) {
      const dl = ix.len[i] || 0, s = idf * ((c * (k1 + 1)) / (c + k1 * (1 - b + (b * dl) / (ix.avg || 1))));
      acc.set(i, (acc.get(i) || 0) + s);
    }
  }
  return [...acc].map(([i, score]) => ({ i, score }));
}

/** lightScore(index, qs) → [{ i, score }] by LIGHT code length (the compressed reading): a shared token is worth the bits the
 *  estate's codec spends on it, so a rare, information-dense token leads. Length-normalised, so a long passage does not win by size. */
export function lightScore(index, qs) {
  const ix = index && index.bm, q = arr(qs).map(str);
  if (!ix || !ix.post) return [];
  const acc = new Map();
  for (const w of new Set(q)) {
    const post = ix.post.get(w);
    if (!post) continue;
    let cost = index.costs.get(w);
    if (cost === undefined) { cost = codeCost(w); index.costs.set(w, cost); }
    for (const [i, c] of post) {
      const dl = ix.len[i] || 1, s = (cost * Math.min(c, 3)) / Math.sqrt(dl);
      acc.set(i, (acc.get(i) || 0) + s);
    }
  }
  return [...acc].map(([i, score]) => ({ i, score }));
}

/** rankOrgan(index, question) → the top candidate passages for this organ, best first: [{ i, score }]. A passage from the
 *  organ's own slice is scored HOME_BOOST higher: that is the organ's emphasis, and it is why two organs reading the same
 *  corpus still disagree about which passage answers. */
export function rankOrgan(index, question) {
  if (!index || !Array.isArray(index.passages)) return [];
  const qs = readTerms(question, index.form);
  const scored = index.coding === 1 ? lightScore(index, qs) : bm25(index, qs);
  for (const s of scored) { const p = index.passages[s.i]; if (p && p.home === true) s.score *= HOME_BOOST; }
  return scored.sort((x, y) => y.score - x.score || x.i - y.i).slice(0, TOPK);
}

// ---------------- the field: what the ninth seat reads ----------------

/** fieldOf(ranked, coverage) → the state of one organ's reading, five scalars, no answer among them:
 *    h         the normalised entropy of the organ's score distribution over its candidates — 0 it is sure which passage, 1 it cannot tell
 *    margin    how far the best candidate stands clear of the second, as a share of the best (0 when it is not separating them)
 *    mass      the total score it found at all, log-damped into [0, 1) — near 0 the question landed nowhere in its slice
 *    coverage  the share of the question's own content words its best passage actually carries
 *    reach     how many candidates it found, as a share of TOPK
 *  Pure arithmetic over at most TOPK numbers: this is the field read, and it is all the +1 ever sees of an organ. */
export function fieldOf(ranked, coverage) {
  const r = arr(ranked).map((x) => num(x && x.score)).filter((s) => s > 0);
  if (r.length === 0) return { h: 1, margin: 0, mass: 0, coverage: 0, reach: 0 };
  const tot = r.reduce((a, x) => a + x, 0);
  const p = r.map((x) => x / tot);
  // every p is positive: r was filtered to scores above zero above, so there is no log of zero to guard against
  const h = r.length < 2 ? 0 : -p.reduce((a, x) => a + x * Math.log(x), 0) / Math.log(r.length);
  const margin = r.length < 2 ? 1 : (r[0] - r[1]) / r[0];
  return { h, margin, mass: tot / (1 + tot), coverage: Math.max(0, Math.min(1, num(coverage))), reach: r.length / TOPK };
}

/** grounded(coverage, margin) → whether an organ has earned the right to speak: its best passage must carry at least
 *  MIN_COVERAGE of the question's own content words, AND it must be separating its candidates by at least MIN_MARGIN. Below
 *  either line it refuses. AT either line it speaks — the rule is "below this", and a rule whose boundary nobody can name is a
 *  rule nobody can check. */
export const grounded = (coverage, margin) => num(coverage) >= MIN_COVERAGE && num(margin) >= MIN_MARGIN;

/** askOrgan(index, question) → { out, field }. out is the OUTPUT lane (what it would say); field is the FIELD lane (what the
 *  ninth seat reads). An organ refuses on its own account when its best passage does not cover enough of the question
 *  (the-weave's MIN_COVERAGE, reused) or when it cannot separate its candidates. Never throws. */
export function askOrgan(index, question) {
  const q = str(question);
  const empty = { out: { refused: true, quote: '', source: '', at: -1, answer: REFUSAL }, field: { h: 1, margin: 0, mass: 0, coverage: 0, reach: 0 } };
  if (!index || !Array.isArray(index.passages)) return empty;          // not an index
  if (index.passages.length === 0) return empty;                       // an organ holding nothing
  if (q === '') return empty;                                          // nothing was asked
  const ranked = rankOrgan(index, q);
  if (ranked.length === 0) return empty;
  const best = index.passages[ranked[0].i];
  if (!best) return empty;
  // coverage is measured in plain content words, the same way for every organ, so the axes cannot flatter one of them
  const qw = new Set(terms(q)), bw = new Set(terms(best.text));
  let hit = 0; for (const w of qw) if (bw.has(w)) hit++;
  const coverage = qw.size === 0 ? 0 : hit / qw.size;
  const field = fieldOf(ranked, coverage);
  const refused = !grounded(coverage, field.margin);
  return {
    out: refused
      ? { refused: true, quote: '', source: '', at: -1, answer: REFUSAL }
      : { refused: false, quote: best.text, source: best.title, doc: best.doc, at: best.at, answer: `"${best.text}" — ${best.title}` },
    field,
  };
}

export default { TOPK, MIN_MARGIN, ORDER_WEIGHT, HOME_BOOST, MAXUNITS, MAXPASSAGES, PAIR, capOf, grounded, REFUSAL, shingles, readTerms, units, indexOrgan, bm25, lightScore, rankOrgan, fieldOf, askOrgan };
