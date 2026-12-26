// organ.test.mjs — ONE VERTEX ORGAN. The three reading axes must genuinely differ, the two lanes must stay apart, and the
// grounding rule must refuse rather than guess.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOPK, MIN_MARGIN, ORDER_WEIGHT, HOME_BOOST, MAXUNITS, MAXPASSAGES, PAIR, capOf, grounded, REFUSAL, shingles, readTerms, units, indexOrgan, bm25, lightScore, rankOrgan, fieldOf, askOrgan } from '../src/organ.mjs';
import { bitsOf } from '../src/addr.mjs';
import { terms as weaveTerms, MIN_COVERAGE as MIN_COVERAGE_LINE } from '../vendor/weave/recall.mjs';

const DOCS = [
  { id: 'a.txt', title: 'A', text: 'The heron stood in the shallow water. It waited a long while for the fish.\n\nThe keeper counted seventeen herons before the frost came down on the fen that winter.\n\nNobody crossed the open water willingly.' },
  { id: 'b.txt', title: 'B', text: 'Water shallow the in stood heron the. A different arrangement entirely.\n\nThe badger left the holt at dusk and went along the hedge towards the barn.' },
];

test('shingles are adjacent pairs, and a single word makes none', () => {
  assert.deepEqual(shingles(['a', 'b', 'c']), [`a${PAIR}b`, `b${PAIR}c`]);
  // THE MARKER MUST SURVIVE THE INDEX'S OWN TOKENISER, or word order never reaches the index and a structural organ is
  // secretly a lexical one. The mutation gate found exactly that with an underscore.
  assert.equal(weaveTerms(shingles(['heron', 'stood']).join(' ')).length, 1, 'a pair must stay ONE token through terms()');
  assert.equal(weaveTerms(`heron${PAIR}stood`)[0], `heron${PAIR}stood`);
  assert.deepEqual(shingles(['a']), []);
  assert.deepEqual(shingles([]), []);
  assert.deepEqual(shingles(null), []);
});

test('a structural organ reads words AND order-weighted pairs — it is never pairs alone', () => {
  assert.equal(ORDER_WEIGHT, 3);
  const lex = readTerms('the heron stood waiting', 0);
  const str = readTerms('the heron stood waiting', 1);
  // every word a lexical organ reads is also read by a structural one: a structural organ is not blind to content
  for (const w of lex) assert.ok(str.includes(w), `structural lost the word "${w}" — that is the round-1 fault`);
  // and it reads pairs on top, repeated so order carries weight
  const pairs = shingles(lex);
  assert.ok(pairs.length > 0);
  for (const p of pairs) assert.equal(str.filter((x) => x === p).length, ORDER_WEIGHT);
  assert.deepEqual(readTerms(null, 1), []);
  assert.deepEqual(readTerms('', 0), []);
});

test('scope really changes the unit: sentences against paragraphs, each carrying its true offset', () => {
  const t = DOCS[0].text;
  const sent = units(t, 0), para = units(t, 1);
  assert.ok(sent.length > para.length, 'sentences must outnumber paragraphs or scope does nothing');
  for (const u of [...sent, ...para]) {
    assert.ok(u.at >= 0);
    assert.equal(t.slice(u.at, u.at + u.text.length), u.text, 'a unit must be findable at its own offset, or the ground cannot be re-touched');
  }
  assert.deepEqual(units('', 0), []);
  assert.deepEqual(units(null, 1), []);
});

test('the eight indexes are not all the same: scope changes the passage count', () => {
  const ix = Array.from({ length: 8 }, (_, a) => indexOrgan(DOCS, bitsOf(a), new Set([DOCS[a % 2].id])));
  const counts = ix.map((x) => x.n);
  assert.ok(new Set(counts).size > 1, 'eight identical passage counts means eight identical readers');
  // sentence-scope organs (bits 0,1,4,5) hold more passages than paragraph-scope ones (2,3,6,7)
  assert.ok(Math.min(counts[0], counts[1], counts[4], counts[5]) > Math.max(counts[2], counts[3], counts[6], counts[7]));
  // and every organ sees the whole corpus, with its own slice marked home
  for (let a = 0; a < 8; a++) {
    assert.equal(new Set(ix[a].passages.map((p) => p.doc)).size, DOCS.length, 'an organ must read the whole corpus, not an eighth of it');
    assert.ok(ix[a].passages.some((p) => p.home === true));
    assert.ok(ix[a].passages.some((p) => p.home === false));
  }
  assert.equal(indexOrgan(null, null, null).n, 0);
  assert.equal(indexOrgan(DOCS, 'x', 'y').n > 0, true);
});

test('the two codings score differently on the same text', () => {
  const lit = indexOrgan(DOCS, { form: 0, scope: 1, coding: 0 }, new Set());
  const com = indexOrgan(DOCS, { form: 0, scope: 1, coding: 1 }, new Set());
  const q = readTerms('heron keeper frost', 0);
  const a = bm25(lit, q), b = lightScore(com, q);
  assert.ok(a.length > 0 && b.length > 0);
  // the two scoring functions are not the same function
  const keyA = JSON.stringify(a.map((x) => x.score.toFixed(6)));
  const keyB = JSON.stringify(b.map((x) => x.score.toFixed(6)));
  assert.notEqual(keyA, keyB, 'literal and compressed scored identically — the coding axis does nothing');
  assert.deepEqual(bm25(null, q), []);
  assert.deepEqual(lightScore(null, q), []);
  assert.deepEqual(bm25(lit, null), []);
});

test('home passages are boosted, which is why organs reading the same corpus still disagree', () => {
  assert.equal(HOME_BOOST, 1.25);
  const noHome = indexOrgan(DOCS, { form: 0, scope: 1, coding: 0 }, new Set());
  const homeB = indexOrgan(DOCS, { form: 0, scope: 1, coding: 0 }, new Set(['b.txt']));
  const q = 'water shallow heron stood';
  const r1 = rankOrgan(noHome, q), r2 = rankOrgan(homeB, q);
  assert.ok(r1.length > 0 && r2.length > 0);
  // the boost changes the scores; whether it changes the winner depends on the text, so check the scores
  assert.notEqual(JSON.stringify(r1.map((x) => x.score.toFixed(6))), JSON.stringify(r2.map((x) => x.score.toFixed(6))));
  assert.deepEqual(rankOrgan(null, q), []);
  assert.equal(rankOrgan(noHome, null).length >= 0, true);
});

test('the field is five scalars and carries no answer', () => {
  const f = fieldOf([{ score: 10 }, { score: 2 }, { score: 1 }], 0.8);
  assert.deepEqual(Object.keys(f).sort(), ['coverage', 'h', 'margin', 'mass', 'reach']);
  for (const k of Object.keys(f)) assert.ok(f[k] >= 0 && f[k] <= 1, `${k} out of range: ${f[k]}`);
  assert.ok(f.margin > 0.7);                                   // 10 clear of 2
  assert.equal(fieldOf([{ score: 5 }], 1).margin, 1);          // one candidate stands entirely clear
  assert.equal(fieldOf([{ score: 5 }], 1).h, 0);
  // a flat distribution is maximum entropy
  assert.ok(fieldOf([{ score: 1 }, { score: 1 }, { score: 1 }], 1).h > 0.99);
  const none = fieldOf([], 0);
  assert.equal(none.h, 1); assert.equal(none.mass, 0); assert.equal(none.reach, 0);
  assert.equal(fieldOf(null, null).h, 1);
  assert.equal(fieldOf([{ score: 'x' }], 'y').h, 1);
  assert.equal(fieldOf([{ score: 1 }], 99).coverage, 1);       // coverage is clamped
});

test('an organ quotes a real passage of a real document, or refuses honestly', () => {
  const ix = indexOrgan(DOCS, { form: 0, scope: 1, coding: 0 }, new Set(['a.txt']));
  const hit = askOrgan(ix, 'keeper counted seventeen herons frost fen winter');
  assert.equal(hit.out.refused, false);
  assert.ok(hit.out.quote.length > 0);
  assert.equal(hit.out.doc, 'a.txt');
  // the quote is really in the document, at the offset it reports
  const doc = DOCS.find((d) => d.id === hit.out.doc);
  assert.equal(doc.text.slice(hit.out.at, hit.out.at + hit.out.quote.length), hit.out.quote);
  assert.match(hit.out.answer, /^".*" — /);
  // a question these files cannot answer is refused, not guessed at
  const miss = askOrgan(ix, 'zarf quillon vimineous psithurism nyctinasty');
  assert.equal(miss.out.refused, true);
  assert.equal(miss.out.answer, REFUSAL);
  assert.equal(miss.out.at, -1);
  assert.equal(miss.out.quote, '');
});

test('askOrgan never throws, whatever it is handed', () => {
  const ix = indexOrgan(DOCS, { form: 1, scope: 0, coding: 1 }, new Set());
  for (const bad of [null, undefined, '', 0, {}, [], 'x'.repeat(50000)]) {
    const r = askOrgan(ix, bad);
    assert.equal(typeof r.out.refused, 'boolean');
    assert.equal(typeof r.field.h, 'number');
  }
  for (const badIx of [null, undefined, {}, { passages: 'x' }, { passages: [] }]) {
    const r = askOrgan(badIx, 'anything');
    assert.equal(r.out.refused, true);
  }
});

test('the declared constants are the declared ones', () => {
  assert.equal(TOPK, 8);
  assert.equal(MIN_MARGIN, 0.02);
  assert.equal(REFUSAL, "I don't have that in my memory.");
});

test('a one-character sentence or paragraph is not a passage', () => {
  // "a" alone carries nothing to quote; a two-character one does
  const t = 'a\nbc\nthe heron stood in the shallow water and waited.';
  const sent = units(t, 0);
  assert.ok(!sent.some((u) => u.text === 'a'), 'a bare single character was taken as a passage');
  assert.ok(sent.some((u) => u.text === 'bc'), 'a two-character passage must be kept');
  const paras = units('a\n\nbc\n\nthe heron stood in the water.', 1);
  assert.ok(!paras.some((u) => u.text === 'a'), 'a one-character paragraph was taken as a passage');
  assert.ok(paras.some((u) => u.text === 'bc'));
  // and every kept unit is still findable where it says it is
  for (const u of [...sent, ...paras]) assert.ok(u.text.length > 1);
});

test('the passage caps are real limits a caller may lower, and they hold', () => {
  assert.equal(MAXUNITS, 40000);
  assert.equal(MAXPASSAGES, 400000);
  const many = 'ab. '.repeat(50);
  assert.equal(units(many, 0, 10).length, 11, 'the cap must stop one past itself, not run on');
  assert.equal(units(many, 0, 1).length, 2);
  assert.ok(units(many, 0).length > 11, 'without a cap it reads them all');
  const manyParas = 'ab\n\n'.repeat(50);
  assert.equal(units(manyParas, 1, 10).length, 11);
  // and an organ's own cap, over the whole corpus
  const big = Array.from({ length: 6 }, (_, i) => ({ id: `d${i}.txt`, title: `D${i}`, text: many }));
  const capped = indexOrgan(big, { form: 0, scope: 0, coding: 0 }, new Set(), { passages: 20 });
  assert.ok(capped.n <= 20 + 50, `the organ cap did not hold: ${capped.n} passages`);
  assert.ok(capped.n < indexOrgan(big, { form: 0, scope: 0, coding: 0 }, new Set()).n);
  // a cap that is not a cap falls back to the file's own
  assert.equal(units(many, 0, 0).length, units(many, 0).length);
  assert.equal(units(many, 0, -5).length, units(many, 0).length);
  assert.equal(units(many, 0, 'x').length, units(many, 0).length);
});

test('two candidates are two candidates: the entropy and the separation are real, not the single-candidate defaults', () => {
  const two = fieldOf([{ score: 3 }, { score: 1 }], 1);
  assert.ok(two.h > 0, 'two candidates must carry real entropy, not the one-candidate zero');
  assert.ok(two.h <= 1);
  assert.equal(Math.round(two.margin * 1e12) / 1e12, Math.round((2 / 3) * 1e12) / 1e12, 'the separation must be measured, not assumed to be total');
  // exactly one candidate stands entirely clear, by definition
  assert.equal(fieldOf([{ score: 3 }], 1).h, 0);
  assert.equal(fieldOf([{ score: 3 }], 1).margin, 1);
  // and two equal candidates are maximum entropy and no separation at all
  const tie = fieldOf([{ score: 2 }, { score: 2 }], 1);
  assert.equal(Math.round(tie.h * 1e9) / 1e9, 1);
  assert.equal(tie.margin, 0);
});

test('the grounding thresholds are the lines they say they are, at the boundary', () => {
  // coverage exactly at MIN_COVERAGE must be accepted: the rule is "below this it refuses"
  const field = (coverage, margin) => ({ coverage, margin, h: 0.2, mass: 0.5, reach: 1 });
  // build a passage whose coverage against a four-word question is exactly 0.75 (three of four words)
  const docs = [{ id: 'a.txt', title: 'A', text: 'The heron badger otter stood here in the water and waited a while for something.\n\nAn unrelated paragraph about ploughs and harrows entirely, with nothing of interest to anyone.' }];
  const ix = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  const r = askOrgan(ix, 'heron badger otter marten');     // three of the four content words are in the first paragraph
  assert.equal(Math.round(r.field.coverage * 100) / 100, 0.75, `the crafted question must land exactly on the line, got ${r.field.coverage}`);
  assert.equal(r.out.refused, false, 'coverage exactly at the grounding line must be accepted, not refused');
  // and one word fewer must be refused
  const r2 = askOrgan(ix, 'heron badger marten stoat raven');
  assert.ok(r2.field.coverage < 0.75);
  assert.equal(r2.out.refused, true);
  assert.equal(MIN_MARGIN, 0.02);
});

test('each of the three axes changes the reading on its own', () => {
  const docs = [{ id: 'a.txt', title: 'A', text: 'The heron stood in the shallow water. It waited a long while for the fish.\n\nThe keeper counted seventeen herons before the frost came down on the fen that winter.' }];
  const ix = (form, scope, coding) => indexOrgan(docs, { form, scope, coding }, new Set());
  // SCOPE changes how many passages there are
  assert.ok(ix(0, 0, 0).n > ix(0, 1, 0).n, 'sentence scope must hold more passages than paragraph scope');
  assert.equal(ix(0, 0, 0).scope, 0);
  assert.equal(ix(0, 1, 0).scope, 1);
  // FORM changes what is indexed: a structural organ holds the pairs as well as the words
  const lex = ix(0, 1, 0), str2 = ix(1, 1, 0);
  assert.equal(lex.form, 0); assert.equal(str2.form, 1);
  assert.ok(str2.bm.post.has(`heron${PAIR}stood`), 'a structural organ must index adjacent pairs as ONE token');
  assert.ok(!lex.bm.post.has(`heron${PAIR}stood`), 'a lexical organ must not');
  assert.ok(str2.bm.post.has('heron'), 'and it must still index the words themselves');
  // CODING changes which scorer runs
  const lit = ix(0, 1, 0), com = ix(0, 1, 1);
  assert.equal(lit.coding, 0); assert.equal(com.coding, 1);
  const q = readTerms('keeper frost fen', 0);
  assert.notEqual(JSON.stringify(bm25(lit, q).map((x) => x.score.toFixed(9))), JSON.stringify(lightScore(com, q).map((x) => x.score.toFixed(9))));
  // and rankOrgan really uses the one its coding names
  const ranked = rankOrgan(com, 'keeper frost fen');
  const byLight = lightScore(com, q).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, 8);
  assert.deepEqual(ranked.map((x) => x.i), byLight.map((x) => x.i), 'a compressed organ must rank by LIGHT code length');
  const rankedLit = rankOrgan(lit, 'keeper frost fen');
  const byBm = bm25(lit, q).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, 8);
  assert.deepEqual(rankedLit.map((x) => x.i), byBm.map((x) => x.i), 'a literal organ must rank by document statistics');
});

test('the compressed reading really costs bits: its scores are finite and a cached token costs the same as a fresh one', () => {
  const docs = [{ id: 'a.txt', title: 'A', text: 'The keeper counted seventeen herons before the frost came down on the fen.\n\nPloughs and harrows and a long dull paragraph with none of those words in it at all.' }];
  const com = indexOrgan(docs, { form: 0, scope: 1, coding: 1 }, new Set());
  const q = readTerms('keeper herons frost', 0);
  const first = lightScore(com, q);
  assert.ok(first.length > 0);
  for (const s of first) assert.ok(Number.isFinite(s.score) && s.score > 0, `a compressed score came back as ${s.score} — the token cost was never computed`);
  // the cache must now hold those tokens, and a second read must give the identical scores
  assert.ok(com.costs.size > 0, 'the token costs were never cached');
  for (const [, cost] of com.costs) assert.ok(Number.isFinite(cost) && cost > 0);
  assert.deepEqual(lightScore(com, q).map((x) => x.score), first.map((x) => x.score));
});

test('an organ\'s own slice is boosted, not its neighbours\'', () => {
  // the same sentence in two documents: whichever is at home must outrank the other
  const same = 'The heron stood in the shallow water and waited for the fish to come.';
  const docs = [{ id: 'a.txt', title: 'A', text: same }, { id: 'b.txt', title: 'B', text: same }];
  const homeA = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(['a.txt']));
  const homeB = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(['b.txt']));
  const topA = homeA.passages[rankOrgan(homeA, 'heron shallow water waited fish')[0].i];
  const topB = homeB.passages[rankOrgan(homeB, 'heron shallow water waited fish')[0].i];
  assert.equal(topA.doc, 'a.txt', 'the home document must win a tie, or the boost is on the wrong passages');
  assert.equal(topB.doc, 'b.txt');
  assert.equal(topA.home, true);
  assert.equal(topB.home, true);
});

test('a document with no title is named by its id, never left blank', () => {
  const ix = indexOrgan([{ id: 'a.txt', text: 'The heron stood in the shallow water and waited.' }], { form: 0, scope: 1, coding: 0 }, new Set());
  assert.equal(ix.passages[0].title, 'a.txt', 'a passage with no title must be named by its document');
  const r = askOrgan(ix, 'heron shallow water waited');
  if (!r.out.refused) assert.equal(r.out.source, 'a.txt');
  // a document with neither is not read at all rather than read as an unnamed thing
  const none = indexOrgan([{ text: 'orphan text with no identity whatsoever here' }], { form: 0, scope: 1, coding: 0 }, new Set());
  assert.equal(none.passages.every((p) => p.doc === ''), true);
  assert.equal(askOrgan(none, 'orphan identity').out.source, '');
});

test('BM25 normalises by passage length: a long passage does not win on size alone', () => {
  const shortP = 'The heron waited.';
  const longP = `The heron waited. ${'A sentence about something else entirely. '.repeat(40)}`;
  const docs = [{ id: 'short.txt', title: 'short', text: shortP }, { id: 'long.txt', title: 'long', text: longP }];
  const ix = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  const r = rankOrgan(ix, 'heron waited');
  assert.ok(r.length >= 2);
  assert.equal(ix.passages[r[0].i].doc, 'short.txt', 'the long padded passage outranked the short exact one: length normalisation is not working');
  assert.ok(r[0].score > r[1].score);
  // the index really recorded the two lengths
  assert.ok(Math.max(...ix.bm.len) > Math.min(...ix.bm.len) * 5);
});

test('a field whose numbers are not numbers reads as nothing, never as NaN', () => {
  for (const bad of [NaN, Infinity, -Infinity, 'x', null, undefined, {}]) {
    const f = fieldOf([{ score: 5 }, { score: 2 }], bad);
    assert.ok(Number.isFinite(f.coverage), `coverage became ${f.coverage}`);
    for (const k of ['h', 'margin', 'mass', 'reach']) assert.ok(Number.isFinite(f[k]), `${k} became ${f[k]}`);
    const g = fieldOf([{ score: bad }, { score: bad }], 1);
    for (const k of ['h', 'margin', 'mass', 'reach']) assert.ok(Number.isFinite(g[k]), `${k} became ${g[k]} for scores of ${String(bad)}`);
  }
});

test('word ORDER changes a structural organ\'s answer, and does not change a lexical one\'s', () => {
  // two passages with the same words in different orders; the question asks for one of those orders
  const docs = [
    { id: 'fwd.txt', title: 'forward', text: 'The heron stood beside the water, and the badger watched from the bank nearby.' },
    { id: 'rev.txt', title: 'reversed', text: 'The badger stood beside the water, and the heron watched from the bank nearby.' },
  ];
  const q = 'heron stood badger watched';
  const str2 = indexOrgan(docs, { form: 1, scope: 1, coding: 0 }, new Set());
  const lex = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  // the lexical organ cannot tell them apart: the same bag of words is in both
  const lexScores = bm25(lex, readTerms(q, 0)).map((x) => Math.round(x.score * 1e9));
  assert.equal(new Set(lexScores).size, 1, 'a lexical organ must be unable to tell two orderings apart');
  // the structural organ must prefer the one whose pairs match
  const top = str2.passages[rankOrgan(str2, q)[0].i];
  assert.equal(top.doc, 'fwd.txt', 'a structural organ did not prefer the matching word order — order is not reaching the index');
  const strScores = bm25(str2, readTerms(q, 1)).map((x) => Math.round(x.score * 1e9));
  assert.ok(new Set(strScores).size > 1, 'a structural organ must score the two orderings differently');
});

test('capOf is the one place a limit is decided, and it refuses anything that is not a limit', () => {
  assert.equal(capOf(10, 999), 10);
  assert.equal(capOf(1, 999), 1, 'a limit of one is a limit');
  assert.equal(capOf(0, 999), 999, 'zero is not a limit: it would stop everything');
  assert.equal(capOf(-5, 999), 999);
  assert.equal(capOf(1.5, 999), 999, 'half a passage is not a limit');
  assert.equal(capOf(NaN, 999), 999);
  assert.equal(capOf('10', 999), 999);
  assert.equal(capOf(null, 999), 999);
  assert.equal(capOf(undefined, 999), 999);
  // and a cap of zero handed to an organ reads the whole corpus rather than nothing of it
  const docs = Array.from({ length: 4 }, (_, i) => ({ id: `d${i}.txt`, title: `D${i}`, text: 'The heron stood in the shallow water and waited for a while.' }));
  const full = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), { passages: 0 }).n, full.n);
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), { units: 0 }).n, full.n);
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), 'x').n, full.n);
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), 0).n, full.n);
});

test('the organ cap stops one past itself, exactly', () => {
  // one passage a document, so the count is the number of documents read
  const docs = Array.from({ length: 10 }, (_, i) => ({ id: `d${i}.txt`, title: `D${i}`, text: 'The heron stood in the shallow water and waited for a while to come.' }));
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set()).n, 10);
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), { passages: 3 }).n, 4, 'the cap must break AFTER it is passed, not at it');
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), { passages: 1 }).n, 2);
  assert.equal(indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set(), { passages: 20 }).n, 10);
});

test('the separation line is <, not <=: an organ exactly AT the minimum separation still speaks', () => {
  // two candidates whose separation is exactly MIN_MARGIN: scores of 1 and 1 - MIN_MARGIN
  const f = fieldOf([{ score: 1 }, { score: 1 - MIN_MARGIN }], 1);
  assert.equal(Math.round(f.margin * 1e12) / 1e12, MIN_MARGIN, `the crafted field must sit on the line, got ${f.margin}`);
  // and just under it
  const under = fieldOf([{ score: 1 }, { score: 1 - MIN_MARGIN / 2 }], 1);
  assert.ok(under.margin < MIN_MARGIN);
  // the refusal rule reads "below this it refuses", so AT the line it does not
  const docs = [{ id: 'a.txt', title: 'A', text: 'The heron badger otter marten stood here together in the shallow water and waited.' }];
  const ix = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  const r = askOrgan(ix, 'heron badger otter marten');
  assert.equal(r.field.coverage, 1);
  assert.equal(r.field.margin, 1, 'a single candidate stands entirely clear');
  assert.equal(r.out.refused, false);
});

test('a compressed organ and a literal organ rank the same question differently', () => {
  // a corpus where corpus-rarity and language-rarity disagree: "the" is everywhere, "psithurism" is nowhere in English
  const docs = [
    { id: 'a.txt', title: 'A', text: 'Psithurism among the pines, and the keeper counted them all before the frost.\n\nPloughs and harrows and nothing else of any interest to anybody at all here.' },
    { id: 'b.txt', title: 'B', text: 'The keeper counted the sheep and the keeper counted the cattle and the keeper counted again.\n\nMore ploughs and more harrows and still nothing of interest here either.' },
  ];
  const lit = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  const com = indexOrgan(docs, { form: 0, scope: 1, coding: 1 }, new Set());
  const q = 'psithurism keeper counted';
  const litTop = lit.passages[rankOrgan(lit, q)[0].i];
  const comTop = com.passages[rankOrgan(com, q)[0].i];
  // both must rank SOMETHING, and the two scorers must be the ones their coding names
  const qs = readTerms(q, 0);
  assert.deepEqual(rankOrgan(lit, q).map((x) => x.i), bm25(lit, qs).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, TOPK).map((x) => x.i), 'a literal organ must rank by bm25');
  assert.deepEqual(rankOrgan(com, q).map((x) => x.i), lightScore(com, qs).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, TOPK).map((x) => x.i), 'a compressed organ must rank by LIGHT code length');
  // and the two scorers really do produce different orders on this corpus
  const litOrder = bm25(lit, qs).sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.i).join(',');
  const comOrder = lightScore(com, qs).sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.i).join(',');
  assert.notEqual(litOrder, comOrder, 'the two codings agreed on every passage: the axis is doing nothing on this corpus');
  assert.ok(litTop && comTop);
});

test('the grounding rule is exactly its two lines, at both boundaries', () => {
  assert.equal(MIN_COVERAGE_LINE, 0.75);
  // coverage: at the line it speaks, below it refuses
  assert.equal(grounded(0.75, 1), true, 'coverage exactly at the line must speak');
  assert.equal(grounded(0.7499999, 1), false);
  assert.equal(grounded(1, 1), true);
  assert.equal(grounded(0, 1), false);
  // separation: at the line it speaks, below it refuses
  assert.equal(grounded(1, MIN_MARGIN), true, 'separation exactly at the line must speak');
  assert.equal(grounded(1, MIN_MARGIN - 1e-9), false, 'separation just under the line must refuse');
  assert.equal(grounded(1, 0), false, 'an organ that is not separating its candidates must refuse');
  // both must hold: neither alone is enough
  assert.equal(grounded(0.74, 1), false);
  assert.equal(grounded(1, 0.01), false);
  // and numbers that are not numbers refuse, they do not pass by being unmeasured
  for (const bad of [NaN, 'x', null, undefined, Infinity, {}]) {
    assert.equal(grounded(bad, 1), false, `coverage of ${String(bad)} was allowed to speak`);
    assert.equal(grounded(1, bad), false, `a separation of ${String(bad)} was allowed to speak`);
  }
});

test('an organ holding nothing and a question asking nothing are two different silences, and both are silent', () => {
  const docs = [{ id: 'a.txt', title: 'A', text: 'The heron stood in the shallow water and waited for the fish.' }];
  const ix = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  const empty = indexOrgan([], { form: 0, scope: 1, coding: 0 }, new Set());
  assert.equal(empty.n, 0);
  // an organ with passages, asked nothing
  assert.equal(askOrgan(ix, '').out.refused, true);
  assert.equal(askOrgan(ix, '   ').out.refused, true);
  // an organ with nothing, asked something real
  assert.equal(askOrgan(empty, 'heron shallow water waited fish').out.refused, true);
  assert.equal(askOrgan(empty, 'heron shallow water waited fish').field.h, 1);
  // neither must be mistaken for an answer
  assert.equal(askOrgan(empty, '').out.quote, '');
  assert.equal(askOrgan(ix, '').out.at, -1);
  // and the one that CAN answer still does
  assert.equal(askOrgan(ix, 'heron shallow water waited fish').out.refused, false);
});

test('the compressed reading normalises by length too: a padded passage does not win on size', () => {
  const docs = [
    { id: 'short.txt', title: 'short', text: 'Psithurism among the pines.' },
    { id: 'long.txt', title: 'long', text: `Psithurism among the pines. ${'A sentence about ploughs and harrows and nothing else. '.repeat(40)}` },
  ];
  const com = indexOrgan(docs, { form: 0, scope: 1, coding: 1 }, new Set());
  const r = rankOrgan(com, 'psithurism pines');
  assert.ok(r.length >= 2);
  assert.equal(com.passages[r[0].i].doc, 'short.txt', 'the padded passage outranked the short exact one: the compressed reading is not normalising by length');
  assert.ok(r[0].score > r[1].score);
  // and a passage of no length at all does not divide by zero
  for (const s of lightScore(com, readTerms('psithurism', 0))) assert.ok(Number.isFinite(s.score), `a compressed score came back as ${s.score}`);
});

test('bm25 is bm25: the saturation constant is the one declared, not any constant that keeps the order', () => {
  // one passage, one query term: the score is idf · (c(k1+1)) / (c + k1(1 − b + b·dl/avg)), and with one passage dl = avg
  const docs = [{ id: 'a.txt', title: 'A', text: 'heron heron badger otter marten stoat raven hare owl kite' }];
  const ix = indexOrgan(docs, { form: 0, scope: 1, coding: 0 }, new Set());
  assert.equal(ix.bm.n, 1);
  const r = bm25(ix, ['heron']);
  assert.equal(r.length, 1);
  const k1 = 1.5, b = 0.75, c = 2, dl = ix.bm.len[0], avg = ix.bm.avg;
  const idf = Math.log(1 + (1 - 1 + 0.5) / (1 + 0.5));
  const want = idf * ((c * (k1 + 1)) / (c + k1 * (1 - b + (b * dl) / avg)));
  assert.equal(Math.round(r[0].score * 1e12) / 1e12, Math.round(want * 1e12) / 1e12, `bm25 returned ${r[0].score}, the formula gives ${want}`);
  assert.ok(r[0].score > 0);
});
