// measure-scaling.mjs — DOES THE NINTH SEAT PAY FOR ITSELF? The field read is a fixed 378 arithmetic operations whatever the
// corpus is; an organ's inference walks posting lists that grow with it. This measures both at four corpus sizes so the claim
// is a curve and not an argument.
//   node scripts/measure-scaling.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDocs } from '../src/corpus.mjs';
import { grow } from '../src/organism.mjs';
import { askOrgan, units } from '../src/organ.mjs';
import { surface, select, abstain, freshWatcher, observeField } from '../src/field.mjs';
import { reader } from '../src/nulls.mjs';
import { N } from '../src/addr.mjs';
import { makeQuiz } from '../vendor/konomi-mesh/quiz.mjs';
import { loadDict, dictionaryLoaded } from '../src/coding.mjs';

await loadDict();
const here = fileURLToPath(new URL('../', import.meta.url));
const dir = join(here, 'data/corpus');
const files = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort();
reader();
const time = (reps, fn) => { const t0 = process.hrtime.bigint(); for (let i = 0; i < reps; i++) fn(i); return Number(process.hrtime.bigint() - t0) / 1e6 / reps; };
const out = [];

for (const size of [8, 15, 30, 60]) {
  const docs = files.slice(0, size).map((f) => ({ id: f, title: f.replace('.txt', ''), text: readFileSync(join(dir, f), 'utf8') }));
  const corpus = fromDocs(docs);
  const body = grow(corpus);
  const pool = [];
  for (const d of corpus.docs) for (const u of units(d.text, 1)) if (u.text.length >= 400) pool.push({ text: u.text });
  const quiz = makeQuiz(pool.map((p, k) => ({ id: k, text: p.text })), { seed: 20261226, perKind: 12, other: 'zarf quillon vimineous psithurism' }).filter((q) => q.kind === 'cue6' || q.kind === 'cue3');
  const qs = quiz.slice(0, 20).map((q) => q.q);
  if (qs.length === 0) continue;
  const stored = qs.map((q) => Array.from({ length: N }, (_, a) => askOrgan(body.organs[a], q)));   // also warms the caches
  const organMs = Array.from({ length: N }, (_, a) => time(qs.length * 3, (i) => askOrgan(body.organs[a], qs[i % qs.length])));
  const sorted = organMs.slice().sort((x, y) => x - y);
  const medianOrgan = (sorted[3] + sorted[4]) / 2;
  let w = freshWatcher();
  const plusMs = time(qs.length * 50, (i) => {
    const k = i % qs.length, fs = stored[k].map((x) => x.field), outs = stored[k].map((x) => x.out);
    w = observeField(w, fs);
    const sur = surface(w, fs);
    const ab = abstain(sur, outs);
    if (!ab.nul) select(sur, outs);
  });
  const chars = corpus.docs.reduce((a, d) => a + d.text.length, 0);
  const passages = body.organs.reduce((a, o) => a + o.n, 0);
  out.push({ documents: size, millionChars: +(chars / 1e6).toFixed(2), passagesAllOrgans: passages, medianOrganMs: +medianOrgan.toFixed(4), plusOneMs: +plusMs.toFixed(4), sharePct: +((100 * plusMs) / medianOrgan).toFixed(2) });
  console.log(`${String(size).padStart(3)} documents · ${(chars / 1e6).toFixed(1)}M chars · median organ ${medianOrgan.toFixed(4)} ms · the +1 ${plusMs.toFixed(4)} ms · the +1 is ${((100 * plusMs) / medianOrgan).toFixed(2)}% of one organ`);
}
writeFileSync(join(here, 'data/SCALING.json'), JSON.stringify(out, null, 2), 'utf8');
console.log(`\nwritten: data/SCALING.json`);
