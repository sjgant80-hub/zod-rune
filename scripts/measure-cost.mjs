// measure-cost.mjs — THE NINTH SEAT'S COST, measured on its own. The sealed run times the field read inside the same pass as
// the organs, which charges the organs' garbage collection to whichever timer happens to be open; this measures each on its
// own, warm, over many repetitions, and also counts the arithmetic, which no amount of GC noise can move.
//   node scripts/measure-cost.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDocs } from '../src/corpus.mjs';
import { grow } from '../src/organism.mjs';
import { askOrgan } from '../src/organ.mjs';
import { surface, select, abstain, freshWatcher, observeField, EDGES } from '../src/field.mjs';
import { reader, H } from '../src/nulls.mjs';
import { label, N } from '../src/addr.mjs';
import { makeQuiz } from '../vendor/konomi-mesh/quiz.mjs';
import { units } from '../src/organ.mjs';
import { loadDict, dictionaryLoaded } from '../src/coding.mjs';

await loadDict();
const here = fileURLToPath(new URL('../', import.meta.url));
const dir = join(here, 'data/corpus');
const docs = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().map((f) => ({ id: f, title: f.replace('.txt', ''), text: readFileSync(join(dir, f), 'utf8') }));
const corpus = fromDocs(docs);
reader();
const body = grow(corpus);
const pool = [];
for (const d of corpus.docs) for (const u of units(d.text, 1)) if (u.text.length >= 400) pool.push({ text: u.text });
const quiz = makeQuiz(pool.map((p, k) => ({ id: k, text: p.text })), { seed: 20261226, perKind: 40, other: 'zarf quillon vimineous psithurism' }).filter((q) => q.kind !== 'foreign' && q.kind !== 'mixed');
const qs = quiz.slice(0, 60).map((q) => q.q);

// ---- warm both sides: the organs cache their LIGHT code costs, the reader is already built ----
const fieldsFor = [];
for (const q of qs) { const f = []; for (let a = 0; a < N; a++) f.push(askOrgan(body.organs[a], q)); fieldsFor.push(f); }
console.log(`warm: ${qs.length} questions, ${N} organs\n`);

const time = (reps, fn) => { const t0 = process.hrtime.bigint(); for (let i = 0; i < reps; i++) fn(i); return Number(process.hrtime.bigint() - t0) / 1e6 / reps; };

// ---- one organ's inference, warm, each organ on its own ----
const organMs = [];
for (let a = 0; a < N; a++) organMs.push(time(qs.length * 3, (i) => askOrgan(body.organs[a], qs[i % qs.length])));
const sortedOrgan = organMs.slice().sort((x, y) => x - y);
const medianOrgan = (sortedOrgan[3] + sortedOrgan[4]) / 2;
const cheapestOrgan = sortedOrgan[0];

// ---- the +1's field read, warm, over the same questions' stored field vectors ----
let w = freshWatcher();
const plusMs = time(qs.length * 50, (i) => {
  const k = i % qs.length;
  const fs = fieldsFor[k].map((x) => x.field), outs = fieldsFor[k].map((x) => x.out);
  w = observeField(w, fs);
  const sur = surface(w, fs);
  const ab = abstain(sur, outs);
  if (!ab.nul) select(sur, outs);
});

console.log('WARM, each measured on its own, milliseconds per question');
for (let a = 0; a < N; a++) console.log(`  organ ${label(a)}  ${organMs[a].toFixed(4)} ms`);
console.log(`  median organ                       ${medianOrgan.toFixed(4)} ms`);
console.log(`  cheapest organ                     ${cheapestOrgan.toFixed(4)} ms`);
console.log(`  THE +1's FIELD READ                ${plusMs.toFixed(4)} ms`);
console.log(`\n  the +1 costs ${((100 * plusMs) / medianOrgan).toFixed(2)}% of the MEDIAN organ`);
console.log(`  the +1 costs ${((100 * plusMs) / cheapestOrgan).toFixed(2)}% of the CHEAPEST organ (the hardest test of the claim)`);
console.log(`  the +1 costs ${((100 * plusMs) / organMs.reduce((a, x) => a + x, 0)).toFixed(3)}% of all eight together`);

// ---- the arithmetic, counted: no clock involved ----
const ops = { edgeDifferences: EDGES.length, fieldScalars: 5 * N, surfaceTerms: 6, projector: H * H, selectScores: N * 5, baselines: N * 3 };
const total = Object.values(ops).reduce((a, x) => a + x, 0);
console.log(`\nTHE ARITHMETIC, counted rather than timed — the field read is a fixed amount of work whatever the corpus is:`);
for (const [k, v] of Object.entries(ops)) console.log(`  ${k.padEnd(18)} ${v}`);
console.log(`  ${'TOTAL'.padEnd(18)} ${total} arithmetic operations, every question, any corpus size`);
console.log(`  an organ's inference walks its posting lists: it grows with the corpus. The +1's does not.`);

writeFileSync(join(here, 'data/COST.json'), JSON.stringify({
  measured: 'warm, each on its own, no interleaving', questions: qs.length,
  organMs, medianOrganMs: medianOrgan, cheapestOrganMs: cheapestOrgan, plusOneMs: plusMs,
  shareOfMedianPct: (100 * plusMs) / medianOrgan, shareOfCheapestPct: (100 * plusMs) / cheapestOrgan,
  shareOfAllEightPct: (100 * plusMs) / organMs.reduce((a, x) => a + x, 0),
  arithmetic: { ...ops, total }, readerSetupOnceMs: null,
}, null, 2), 'utf8');
console.log(`\nwritten: data/COST.json`);
