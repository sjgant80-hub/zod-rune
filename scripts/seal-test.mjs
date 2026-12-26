// seal-test.mjs — SEALS THE FRESH TEST BEFORE THE FIRST RUN. Nothing about this test is chosen after a number has been seen.
// It writes data/SEALED-TEST.json: the corpus, the task, the arms, the success criterion, the pre-registered prediction and the
// hashes, all fixed here and none of them touched again.
//
// THE CORPUS IS FRESH, and freshly fetched for this test. The estate holds 294 Project Gutenberg texts on this machine and
// prior rounds of the-weave have used 286 of them, so this test does not use that shelf at all: it fetches sixty public-domain
// books whose ids appear nowhere in it. No organ, threshold or parameter in this repository has ever seen a word of them. Every
// id is written into the seal, so a stranger fetches exactly these texts and re-runs the same test.
//
//   node scripts/seal-test.mjs            (writes data/SEALED-TEST.json and data/corpus-manifest.json)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const CORPUS = fileURLToPath(new URL('../data/corpus/', import.meta.url));
const OUT = fileURLToPath(new URL('../data/', import.meta.url));
const sha = (s) => createHash('sha256').update(s).digest('hex');

const files = readdirSync(CORPUS).filter((f) => f.endsWith('.txt')).sort();
console.log(`fresh books fetched for this test: ${files.length}`);

// trim Gutenberg's own boilerplate so the test is about the works and not the licence; keep what is long enough to hold a question
mkdirSync(OUT, { recursive: true });
const docs = [];
for (const f of files) {
  let t = readFileSync(join(CORPUS, f), 'utf8');
  const s = t.indexOf('*** START OF'), e = t.lastIndexOf('*** END OF');
  if (s >= 0) t = t.slice(t.indexOf('\n', s) + 1);
  if (e > 0) t = t.slice(0, t.lastIndexOf('*** END OF'));
  t = t.replace(/\r\n/g, '\n').trim();
  if (t.length < 4000) continue;
  const title = (t.split('\n').map((l) => l.trim()).find((l) => l.length > 3 && l.length < 90) || f).slice(0, 90);
  writeFileSync(join(CORPUS, f), t, 'utf8');
  docs.push({ id: f, pg: f.replace('.txt', '').replace('pg', ''), title, chars: t.length, sha: sha(t) });
}
const corpusSha = sha(docs.map((d) => `${d.id}:${d.sha}`).join('\n'));
console.log(`corpus: ${docs.length} documents, ${(docs.reduce((a, d) => a + d.chars, 0) / 1e6).toFixed(1)} M characters, seal ${corpusSha.slice(0, 16)}`);

const seal = {
  sealed: '2026-12-26',
  build: 'zod',
  round: 1,
  substrate: 'topology',
  what: 'A real distributed 8+1 Konomi cube with differentiated organs and a GEP entropy surface in the ninth seat, measured against the show of hands.',
  corpus: {
    what: 'Sixty public-domain Project Gutenberg texts, fetched for this test, whose ids appear in no prior round of any estate build. Nothing in this repository was fitted on them.',
    documents: docs.length,
    chars: docs.reduce((a, d) => a + d.chars, 0),
    sha: corpusSha,
    ids: docs.map((d) => d.pg),
    rederive: 'fetch https://www.gutenberg.org/cache/epub/<id>/pg<id>.txt for each id, cut everything up to and including the *** START OF *** line and everything from the *** END OF *** line, trim, and keep the texts over 4000 characters',
  },
  task: {
    what: 'Grounded citation. A question is a cue of distinctive words taken from one document; the organism must answer by QUOTING a passage, and the answer is RIGHT when the passage it quotes comes from the document the cue was taken from. Some questions are cues of words that appear in NO document: those must come back as a real null, and any answer to one is WRONG.',
    generator: 'konomi-mesh/src/quiz.mjs, vendored byte for byte — cue6, cue3, cue2, gist (answerable) and foreign, mixed (must refuse)',
    seed: 20261226,
    perKind: 40,
    unit: 'the document the quoted passage comes from',
  },
  arms: [
    { id: 'organism', what: 'the full 8+1: eight differentiated organs with the entropy surface in the ninth seat reading their FIELD and selecting which one speaks' },
    { id: 'vote', what: 'THE BASELINE. The same eight organs on the same slices with the same axes, combined in the OUTPUT lane by plurality over their answers — the show of hands that was femto-cube round 5\'s ceiling' },
    { id: 'best-single', what: 'the best single organ by its own coverage, no combiner at all — round 5 found the whole equalled the best part, so the best part is on the table' },
  ],
  criterion: {
    primary: 'On the answerable kinds (cue6, cue3, cue2, gist) the organism cites the right document on strictly MORE questions than the vote, and the difference is significant by an exact two-sided McNemar sign test at p < 0.05.',
    null: 'On the unanswerable kinds (foreign, mixed) the organism returns a real null on at least 95% of them.',
    cost: 'The ninth seat\'s field read costs under 5% of one organ\'s inference, measured as wall-clock over the whole test and reported against the MEDIAN organ, not the dearest.',
    tie: 'A tie or a loss against the vote is a RED, reported with its cause named. It does not stop the organism being reported as what it is.',
  },
  prereg: {
    what: 'A pre-registered prediction that is allowed to fail. It sets no parameter in this build: COAST is fixed at 0.25 in src/field.mjs — a quarter — and nothing here touches it.',
    prediction: 'The coasting threshold that maximises the organism\'s citation accuracy, swept over the gradient range after the sealed run, falls in [0.568, 0.668].',
    honesty: 'Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Entropy-Address Equivalence as a Candidate Bridge to Spacetime Geometry," September 2026, sections 6 and 12, forbid choosing a weighting metric because it makes a desired result appear, and forbid inserting a preferred geometry before the underlying bridge has earned it. This prediction is recorded before the run, reported whether it holds or fails, and is not permitted to change the build.',
  },
  parameters_fixed_before_the_run: { ALPHA: 1, BETA: 1, K: 1, W: 64, COAST: 0.25, PRIOR: { mean: 0.5, sd: 0.2, n: 4 }, MIN_COVERAGE: 0.75, MIN_MARGIN: 0.02, TOPK: 8, TOL: 64, SEVERE: 0.6, SUPPORTED: 0.6 },
};
seal.sha = sha(JSON.stringify({ ...seal, sha: undefined }));
writeFileSync(join(OUT, 'SEALED-TEST.json'), JSON.stringify(seal, null, 2), 'utf8');
writeFileSync(join(OUT, 'corpus-manifest.json'), JSON.stringify(docs, null, 2), 'utf8');
console.log(`\nSEALED · data/SEALED-TEST.json\nseal ${seal.sha}`);
