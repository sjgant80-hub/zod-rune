// run-sealed.mjs — THE SEALED RUN. It reads data/SEALED-TEST.json and does exactly what the seal says. All three arms see the
// SAME eight organs on the SAME slices, and each question is read by the organs exactly once, so no arm pays for another's
// work and the comparison is like for like. It refuses to start if the seal has been edited.
//
//   node scripts/run-sealed.mjs [--questions N]
//
// What it measures, all of it fixed by the seal before any number was seen:
//   · passage-citation accuracy for the organism, the vote and the best single organ
//   · the exact two-sided McNemar sign test between the organism and the vote
//   · the real-null rate on the kinds that must be refused
//   · the ninth seat's field-read cost as a share of the median organ's inference
//   · the pre-registered COAST prediction, swept afterwards over the stored field reads, and allowed to fail
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { fromDocs, manifest } from '../src/corpus.mjs';
import { grow, bodyCheck } from '../src/organism.mjs';
import { surface, select, abstain, freshWatcher, observeField, COAST } from '../src/field.mjs';
import { askOrgan, units } from '../src/organ.mjs';
import { makeQuiz } from '../vendor/konomi-mesh/quiz.mjs';
import { label, N } from '../src/addr.mjs';
import { reader } from '../src/nulls.mjs';
import { loadDict, dictionaryLoaded } from '../src/coding.mjs';

await loadDict();
const here = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const flag = (k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? Number(argv[i + 1]) : d; };
const sha = (s) => createHash('sha256').update(s).digest('hex');

const seal = JSON.parse(readFileSync(join(here, 'data/SEALED-TEST.json'), 'utf8'));
if (sha(JSON.stringify({ ...seal, sha: undefined })) !== seal.sha) { console.error('the seal has been edited since it was written: refusing to run'); process.exit(2); }
console.log(`SEAL ${seal.sha.slice(0, 16)} · ${seal.corpus.documents} documents · seed ${seal.task.seed} · ${seal.task.perKind} a kind · ${seal.task.unit}\n`);

const dir = join(here, 'data/corpus');
const docs = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().map((f) => ({ id: f, title: f.replace('.txt', ''), text: readFileSync(join(dir, f), 'utf8') }));
const corpus = fromDocs(docs);
if (corpus.docs.length !== seal.corpus.documents) { console.error(`the corpus is ${corpus.docs.length} documents, the seal says ${seal.corpus.documents}`); process.exit(2); }
const man = manifest(corpus);
const bc = bodyCheck();
console.log(`body: ${bc.labels.map((l) => l.split(' ')[0]).join(' ')} · syncs in three ${bc.syncsInThree}, in two ${bc.syncsInTwo}`);
console.log(`slices: ${man.slices.map((s) => s.docs).join('/')} documents a vertex`);

// the ninth seat's reader is FIXED structure (a zero divisor, its annihilator and the exact projector onto it). It is worked
// out once at startup and never again, so it is warmed here and reported separately rather than charged to every field read.
const tr0 = process.hrtime.bigint();
reader();
const readerSetupMs = Number(process.hrtime.bigint() - tr0) / 1e6;
console.log(`ninth seat reader: rank ${reader().rank} annihilator, set up once in ${readerSetupMs.toFixed(1)} ms\n`);

const body = grow(corpus);
console.log(`organs: ${body.organs.map((o, i) => `${label(i).split(' ')[0]}:${o.n}`).join(' ')} passages\n`);

// THE PASSAGES: paragraphs of at least 400 characters, in document order, exactly as sealed. These are the items the quiz is
// generated from, so a cue comes from ONE of them and the ground truth is that one.
const pool = [];
for (const d of corpus.docs) for (const u of units(d.text, 1)) if (u.text.length >= 400) pool.push({ doc: d.id, start: u.at, end: u.at + u.text.length, text: u.text });
console.log(`passage pool: ${pool.length} paragraphs of 400+ characters across ${corpus.docs.length} documents\n`);

const other = 'zarf quillon vimineous psithurism nyctinasty gallimaufry crepuscule borborygmus eigengrau susurration petrichor apricity';
const quizAll = makeQuiz(pool.map((p, k) => ({ id: k, text: p.text })), { seed: seal.task.seed, perKind: seal.task.perKind, other });
const quiz = quizAll.slice(0, flag('--questions', quizAll.length));
const ANSWERABLE = new Set(['cue6', 'cue3', 'cue2', 'gist']);
console.log(`questions: ${quiz.length} (${[...new Set(quiz.map((q) => q.kind))].map((k) => `${k} ${quiz.filter((x) => x.kind === k).length}`).join(', ')})\n`);

// ---------------- the run ----------------
const rows = [];
const tOrgans = new Float64Array(N);
let tField = 0, tVote = 0, tBest = 0, nField = 0;
let w = freshWatcher();

/** hit(got, want) → whether a quoted range overlaps the source passage, in the same document. Granularity-neutral. */
const hit = (got, want) => got.doc === want.doc && got.at < want.end && got.at + got.len > want.start;

for (let i = 0; i < quiz.length; i++) {
  const q = quiz[i];
  const want = q.id >= 0 ? pool[q.id] : null;

  const outs = [], fields = [];
  for (let a = 0; a < N; a++) {
    const t0 = process.hrtime.bigint();
    const r = askOrgan(body.organs[a], q.q);
    tOrgans[a] += Number(process.hrtime.bigint() - t0) / 1e6;
    outs.push(r.out); fields.push(r.field);
  }

  // the ninth seat: the field read, timed on its own
  const tf0 = process.hrtime.bigint();
  w = observeField(w, fields);
  const sur = surface(w, fields);
  const ab = abstain(sur, outs);
  const sel = ab.nul ? { at: -1, mode: sur.grad < COAST ? 'coast' : 'act', scores: [] } : select(sur, outs);
  tField += Number(process.hrtime.bigint() - tf0) / 1e6; nField++;

  const oAt = ab.nul ? -1 : sel.at;
  const oGot = oAt >= 0 && outs[oAt].refused === false ? { doc: outs[oAt].doc, at: outs[oAt].at, len: outs[oAt].quote.length } : null;

  // the vote, over the same eight outputs
  const tv0 = process.hrtime.bigint();
  const open = outs.map((o, k) => ({ k, o, f: fields[k] })).filter((x) => x.o.refused === false);
  let vGot = null, vAt = -1;
  if (open.length > 0) {
    const tally = new Map();
    for (const x of open) { const key = `${x.o.doc}@${x.o.at}`; const cur = tally.get(key) || { n: 0, best: x }; cur.n += 1; if (x.f.coverage > cur.best.f.coverage) cur.best = x; tally.set(key, cur); }
    let win = null;
    for (const [, v] of tally) if (win === null || v.n > win.n || (v.n === win.n && v.best.f.coverage > win.best.f.coverage)) win = v;
    vGot = { doc: win.best.o.doc, at: win.best.o.at, len: win.best.o.quote.length }; vAt = win.best.k;
  }
  tVote += Number(process.hrtime.bigint() - tv0) / 1e6;

  // the best single organ, no combiner at all
  const tb0 = process.hrtime.bigint();
  let bAt = -1, bCov = -1;
  for (let a = 0; a < N; a++) if (outs[a].refused === false && fields[a].coverage > bCov) { bCov = fields[a].coverage; bAt = a; }
  tBest += Number(process.hrtime.bigint() - tb0) / 1e6;
  const bGot = bAt >= 0 ? { doc: outs[bAt].doc, at: outs[bAt].at, len: outs[bAt].quote.length } : null;

  const ok = (got) => (want === null ? (got === null ? 1 : 0) : (got !== null && hit(got, want) ? 1 : 0));
  rows.push({
    i, kind: q.kind, answerable: ANSWERABLE.has(q.kind), wantDoc: want ? want.doc : '', wantRange: want ? [want.start, want.end] : null,
    organism: { ok: ok(oGot), at: oAt, mode: sel.mode, nul: ab.nul, why: ab.why, doc: oGot ? oGot.doc : '' },
    vote: { ok: ok(vGot), at: vAt, doc: vGot ? vGot.doc : '' },
    best: { ok: ok(bGot), at: bAt, doc: bGot ? bGot.doc : '' },
    // stored so the pre-registered sweep can re-decide the mode WITHOUT re-running an organ
    f: fields.map((x) => ({ h: +x.h.toFixed(6), margin: +x.margin.toFixed(6), mass: +x.mass.toFixed(6), coverage: +x.coverage.toFixed(6), reach: +x.reach.toFixed(6) })),
    o: outs.map((x) => (x.refused ? null : { doc: x.doc, at: x.at, len: x.quote.length })),
    z: sur.z.map((v) => +v.toFixed(6)), grad: +sur.grad.toFixed(6), byAxis: sur.byAxis.map((v) => +v.toFixed(6)),
  });
  if ((i + 1) % 20 === 0) process.stdout.write(`  ${i + 1}/${quiz.length}\r`);
}
console.log(`  ${quiz.length}/${quiz.length} done      \n`);

// ---------------- the numbers ----------------
const ansRows = rows.filter((r) => r.answerable), nulRows = rows.filter((r) => !r.answerable);
const acc = (list, arm) => { const right = list.filter((r) => r[arm].ok === 1).length; return { n: list.length, right, pct: list.length ? (100 * right) / list.length : 0 }; };
const A = { organism: acc(ansRows, 'organism'), vote: acc(ansRows, 'vote'), best: acc(ansRows, 'best') };
const Nl = { organism: acc(nulRows, 'organism'), vote: acc(nulRows, 'vote'), best: acc(nulRows, 'best') };

const b = ansRows.filter((r) => r.organism.ok === 1 && r.vote.ok === 0).length;
const c = ansRows.filter((r) => r.organism.ok === 0 && r.vote.ok === 1).length;
const binom = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
const pExact = (() => { const n = b + c; if (n === 0) return 1; const k = Math.min(b, c); let s = 0; for (let i = 0; i <= k; i++) s += binom(n, i); return Math.min(1, (2 * s) / 2 ** n); })();

const sorted = Array.from(tOrgans).sort((x, y) => x - y);
const medianOrgan = (sorted[3] + sorted[4]) / 2;
const allOrgans = Array.from(tOrgans).reduce((a, x) => a + x, 0);

console.log('═══ THE HEADLINE, on the sealed test ═══');
console.log(`answerable (${ansRows.length} questions, ${pool.length} passages to choose between)`);
console.log(`  organism  (8+1, field read)   ${A.organism.right}/${A.organism.n}  ${A.organism.pct.toFixed(1)}%`);
console.log(`  vote      (show of hands)     ${A.vote.right}/${A.vote.n}  ${A.vote.pct.toFixed(1)}%`);
console.log(`  best single organ             ${A.best.right}/${A.best.n}  ${A.best.pct.toFixed(1)}%`);
console.log(`  organism − vote = ${A.organism.right - A.vote.right} · discordant ${b} organism-only / ${c} vote-only · exact McNemar p = ${pExact.toFixed(5)}`);
const verdict = A.organism.right > A.vote.right && pExact < 0.05 ? 'beats-the-vote' : A.organism.right === A.vote.right ? 'tie-red' : A.organism.right > A.vote.right ? 'ahead-not-significant-red' : 'loses-red';
console.log(`  VERDICT: ${verdict === 'beats-the-vote' ? 'the +1 BEATS the show of hands' : verdict === 'tie-red' ? 'TIE — a RED' : verdict === 'ahead-not-significant-red' ? 'ahead but not significant — a RED' : 'the +1 LOSES to the show of hands — a RED'}`);
console.log(`\nmust refuse (${nulRows.length} questions)`);
console.log(`  organism real-null rate       ${Nl.organism.right}/${Nl.organism.n}  ${Nl.organism.pct.toFixed(1)}%  (criterion: 95%)`);
console.log(`  vote                          ${Nl.vote.right}/${Nl.vote.n}  ${Nl.vote.pct.toFixed(1)}%`);
console.log(`\nthe ninth seat's cost`);
console.log(`  reader set-up (once, startup) ${readerSetupMs.toFixed(1)} ms — fixed structure, not charged to a question`);
console.log(`  field read                    ${tField.toFixed(1)} ms over ${nField} reads = ${((tField / nField) * 1000).toFixed(1)} µs a read`);
console.log(`  organ inference, each         ${Array.from(tOrgans).map((t) => t.toFixed(0)).join(' ')} ms`);
console.log(`  median organ                  ${medianOrgan.toFixed(1)} ms = ${((medianOrgan / nField) * 1000).toFixed(1)} µs a question`);
console.log(`  THE +1 COSTS                  ${((100 * tField) / medianOrgan).toFixed(2)}% of the MEDIAN organ · ${((100 * tField) / allOrgans).toFixed(3)}% of all eight  (criterion: under 5%)`);
console.log(`  the vote costs                ${((100 * tVote) / medianOrgan).toFixed(2)}% of the median organ`);

const acted = rows.filter((r) => r.organism.mode === 'act').length;
const seamNulls = rows.filter((r) => r.organism.nul && r.organism.why === 'seam').length;
const covNulls = rows.filter((r) => r.organism.nul && r.organism.why === 'coverage').length;
console.log(`\nthe +1 stayed transparent on ${rows.length - acted}/${rows.length} and intervened on ${acted}`);
console.log(`real nulls: ${covNulls} by coverage, ${seamNulls} by the algebra's own seam`);

// ---------------- the pre-registered prediction: a real sweep, allowed to fail ----------------
// At each candidate COAST the MODE changes, so select() changes, so the chosen organ can change. Nothing is re-read from the
// corpus: the sweep replays the stored field vectors. It is reported whether it holds or fails and it changes nothing.
function replay(coast) {
  let right = 0;
  for (const r of ansRows) {
    if (r.organism.nul) continue;
    const mode = r.grad < coast ? 'coast' : 'act';
    let at = -1, bestScore = -Infinity;
    for (let i = 0; i < N; i++) {
      if (r.o[i] === null) continue;
      const base = r.z[i] + r.f[i].margin + r.f[i].coverage;
      let s = base;
      if (mode === 'act') {
        const nb = [i ^ 1, i ^ 2, i ^ 4];
        let tear = 0;
        for (let k = 0; k < 3; k++) tear += Math.abs(r.f[nb[k]].h - r.f[i].h) * (1 + r.byAxis[k]);
        s = base - tear / 3;
      }
      if (s > bestScore) { bestScore = s; at = i; }
    }
    if (at >= 0 && r.wantRange && r.o[at] && r.o[at].doc === r.wantDoc && r.o[at].at < r.wantRange[1] && r.o[at].at + r.o[at].len > r.wantRange[0]) right++;
  }
  return right;
}
const sweep = [];
for (let t = 0; t <= 1.0001; t += 0.02) sweep.push({ t: Math.round(t * 100) / 100, right: replay(Math.round(t * 100) / 100) });
const topRight = Math.max(...sweep.map((s) => s.right));
const bestTs = sweep.filter((s) => s.right === topRight).map((s) => s.t);
const inBand = bestTs.filter((t) => t >= 0.568 && t <= 0.668);
const flat = new Set(sweep.map((s) => s.right)).size === 1;
console.log(`\npre-registered prediction (allowed to fail): the best coasting threshold falls in [0.568, 0.668]`);
console.log(`  best accuracy ${topRight}/${ansRows.length} at thresholds ${bestTs.length > 12 ? `${bestTs.length} values from ${bestTs[0]} to ${bestTs[bestTs.length - 1]}` : bestTs.join(', ')}`);
console.log(`  RESULT: ${flat ? 'the sweep is FLAT — the mode never changes the chosen organ on this corpus, so the prediction is UNTESTABLE here, NOT confirmed' : inBand.length > 0 && bestTs.length <= 12 ? 'HOLDS' : inBand.length > 0 ? 'the band is inside a wide plateau — weak, not a confirmation' : 'FAILS'}`);
console.log(`  COAST in the build stays ${COAST}, untouched by this sweep.`);

// how often the organs were actually in a position to disagree: the only questions on which selecting can differ from voting
let twoPlus = 0, agreeOnPassage = 0, disagreeOnPassage = 0;
for (const r of ansRows) {
  const open = r.o.filter((x) => x !== null);
  if (open.length < 2) continue;
  twoPlus++;
  const keys = new Set(open.map((x) => `${x.doc}@${x.at}`));
  if (keys.size === 1) agreeOnPassage++; else disagreeOnPassage++;
}
console.log(`\nwhere a watcher could matter at all: ${twoPlus} of ${ansRows.length} answerable questions had two or more able organs;`);
console.log(`  of those, ${agreeOnPassage} were unanimous about the passage and ${disagreeOnPassage} were not. Selecting can only differ from`);
console.log(`  voting on those ${disagreeOnPassage}.`);

const result = {
  seal: seal.sha,
  disagreement: { answerable: ansRows.length, twoOrMoreAble: twoPlus, agree: agreeOnPassage, disagree: disagreeOnPassage }, supersedes: seal.supersedes || null, ran: new Date().toISOString(), questions: quiz.length, passagePool: pool.length,
  body: bc, slices: man.slices, organPassages: body.organs.map((o) => o.n),
  answerable: A, mustRefuse: Nl,
  mcnemar: { organismOnly: b, voteOnly: c, p: pExact, margin: A.organism.right - A.vote.right },
  cost: { readerSetupMs, fieldMsTotal: tField, fieldUsPerRead: (tField / nField) * 1000, organMs: Array.from(tOrgans), medianOrganMs: medianOrgan, allOrgansMs: allOrgans, shareOfMedianOrganPct: (100 * tField) / medianOrgan, shareOfAllEightPct: (100 * tField) / allOrgans, voteShareOfMedianOrganPct: (100 * tVote) / medianOrgan },
  modes: { coasted: rows.length - acted, acted },
  nulls: { byCoverage: covNulls, bySeam: seamNulls },
  prereg: { prediction: '[0.568, 0.668]', bestThresholds: bestTs, bestRight: topRight, flat, holds: flat ? null : inBand.length > 0 && bestTs.length <= 12, sweep },
  verdict,
  rows: rows.map(({ f, o, z, byAxis, ...keep }) => keep),
};
writeFileSync(join(here, 'data/RESULT.json'), JSON.stringify(result, null, 2), 'utf8');
writeFileSync(join(here, 'data/RESULT-field.json'), JSON.stringify(rows.map((r) => ({ i: r.i, f: r.f, z: r.z, grad: r.grad, byAxis: r.byAxis, o: r.o })), null, 2), 'utf8');
console.log(`\nwritten: data/RESULT.json · data/RESULT-field.json (the stored field reads the sweep replays)`);
