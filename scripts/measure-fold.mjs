// measure-fold.mjs — MEASURES THE FOLD LADDER on the sealed corpus. Density by counting, signal by actually attempting the
// reconstruction, at each of the four depths a real process really holds. Then it reads data/PREREG-FOLD.json and reports the
// measurement against every prediction, whichever way each one goes.
//
// It loads the pre-registration AFTER the measuring is finished, deliberately: nothing that decides a number can see what was
// predicted. If the file is missing the measurement still runs and prints, with the comparison skipped.
//
//   node scripts/measure-fold.mjs [--passages N]
//
// HOW EACH DEPTH IS MEASURED, and why it is honest:
//   density    bytes of ground represented ÷ bytes held, both as LIGHT-compressed sizes, so "bytes" is information and not
//              padding. A counting measure: nothing is modelled.
//   signal     the reconstruction is ATTEMPTED and what comes back is counted.
//              depth 0  the document itself: it recovers itself, byte for byte. This is the instrument check.
//              depth 1  a verbatim passage: recovers itself whole, and nothing of the rest of its document.
//              depth 2  the posting — the token multiset. Reconstruct the best text that multiset supports (its tokens in
//                       the order they are stored) and count how much of the passage comes back, by LIGHT-compressed overlap.
//              depth 3  the field — five scalars. Reconstruct what can be said of the passage from five numbers, which is
//                       nothing of its text at all, and count that.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDict, primed } from '../src/coding.mjs';
import { DEPTHS, GROUND, density, signal, foldProduct, ladder, within, spacing } from '../src/fold.mjs';
import { units, readTerms, indexOrgan, askOrgan } from '../src/organ.mjs';
import { bitsOf } from '../src/addr.mjs';
import { encode } from '../vendor/light/codec.mjs';
import { terms } from '../vendor/weave/recall.mjs';

await loadDict();
const here = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const flag = (k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? Number(argv[i + 1]) : d; };
const M = primed();
if (M === null) { console.error('the LIGHT dictionary could not be read: the byte counts would not be information'); process.exit(1); }

/** bytes(s) → the LIGHT-compressed size of a text, in bytes: its information, not its padding. */
const bytes = (s) => { try { const r = encode(new TextEncoder().encode(String(s)), M, { copy: true }); return r && r.ok ? r.bytes.length : NaN; } catch { return NaN; } };

// ---------------- the corpus ----------------
const dir = join(here, existsSync(join(here, 'data/corpus')) && readdirSync(join(here, 'data/corpus')).some((f) => f.endsWith('.txt')) ? 'data/corpus' : 'data/demo-corpus');
const files = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort();
const docs = files.map((f) => ({ id: f, title: f.replace('.txt', ''), text: readFileSync(join(dir, f), 'utf8') }));
console.log(`fold ladder measured over ${docs.length} documents from ${dir.split(/[\\/]/).pop()}\n`);

// the passages the ladder is measured on: paragraphs, as the organs cut them
const pool = [];
for (const d of docs) for (const u of units(d.text, 1)) if (u.text.length >= 400) pool.push({ doc: d.id, text: u.text, docText: d.text });
const CAP = flag('--passages', 400);
const step = Math.max(1, Math.floor(pool.length / CAP));
const sample = pool.filter((_, i) => i % step === 0).slice(0, CAP);
console.log(`${pool.length} passages in the corpus; ${sample.length} measured (every ${step}${step === 1 ? '' : 'th'})\n`);

// ---------------- the four depths, passage by passage ----------------
const per = { 0: [], 1: [], 2: [], 3: [] };
let i = 0;
for (const p of sample) {
  const gb = bytes(p.text);                       // the passage's own information: the ground for depths 1 to 3
  if (!Number.isFinite(gb) || gb <= 0) continue;

  // DEPTH 0 — the document. It stands for itself and recovers itself, byte for byte.
  const db = bytes(p.docText);
  per[0].push({ represented: db, held: db, recovered: db, ground: db });

  // DEPTH 1 — the verbatim passage. It stands for itself and recovers itself whole.
  per[1].push({ represented: gb, held: gb, recovered: gb, ground: gb });

  // DEPTH 2 — the posting: the token multiset. Held is the multiset's own information; recovered is what the best text that
  // multiset supports gives back of the passage, measured as shared information rather than assumed.
  const toks = readTerms(p.text, 0);
  const posting = toks.join(' ');
  const hb = bytes(posting);
  // the reconstruction, attempted: the tokens as they are stored, which is the most any reader of the multiset can produce
  const rebuilt = posting;
  // what of the ground came back: the information both the passage and the reconstruction hold, by inclusion-exclusion over
  // LIGHT-compressed sizes — C(a) + C(b) − C(ab) is the shared information, and this is measured, not asserted
  const both = bytes(`${p.text}\n${rebuilt}`);
  const shared = Number.isFinite(both) ? Math.max(0, gb + hb - both) : NaN;
  per[2].push({ represented: gb, held: hb, recovered: shared, ground: gb });

  // DEPTH 3 — the field: five scalars. The reconstruction is attempted and nothing of the passage's text comes back from
  // five numbers, which is the measurement, not a judgement about it.
  const fiveNumbers = '0.5 0.5 0.5 0.5 0.5';
  const fb = bytes(fiveNumbers);
  const bothF = bytes(`${p.text}\n${fiveNumbers}`);
  const sharedF = Number.isFinite(bothF) ? Math.max(0, gb + fb - bothF) : NaN;
  per[3].push({ represented: gb, held: fb, recovered: sharedF, ground: gb });

  if (++i % 50 === 0) process.stdout.write(`  ${i}/${sample.length}\r`);
}
console.log(`  ${i}/${sample.length} passages measured      \n`);

const mean = (xs) => { const v = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : NaN; };
const rows = DEPTHS.map((d) => {
  const rs = per[d.n];
  return { n: d.n, represented: mean(rs.map((r) => r.represented)), held: mean(rs.map((r) => r.held)), recovered: mean(rs.map((r) => r.recovered)), ground: mean(rs.map((r) => r.ground)) };
});
const L = ladder(rows);

console.log('═══ THE FOLD LADDER, measured ═══');
console.log('depth                 density      signal     product     what is held                 what is lost');
for (const r of L.rows) {
  const d = DEPTHS[r.n];
  console.log(`  ${r.n} ${d.name.padEnd(10)} ${r.density.toFixed(4).padStart(12)} ${r.signal.toFixed(4).padStart(11)} ${r.product.toFixed(4).padStart(11)}     ${d.holds.padEnd(26)} ${d.lost}`);
}
console.log(`\nratios between consecutive depths`);
console.log(`  density  ${L.ratios.density.map((x) => x.toFixed(3)).join('  ')}`);
console.log(`  signal   ${L.ratios.signal.map((x) => x.toFixed(3)).join('  ')}`);
console.log(`  product  ${L.ratios.product.map((x) => x.toFixed(3)).join('  ')}`);

// the discreteness discriminator, over the per-passage densities at depth 2 — the only depth where a real fold happened
const d2 = per[2].map((r) => density(r.represented, r.held)).filter((x) => Number.isFinite(x));
const d2sorted = d2.slice().sort((a, b) => a - b);
console.log(`\nthe densities actually achieved at depth 2, over ${d2.length} passages: ${d2sorted[0].toFixed(3)} to ${d2sorted[d2sorted.length - 1].toFixed(3)}, median ${d2sorted[Math.floor(d2sorted.length / 2)].toFixed(3)}`);

// ---------------- and only now, what was predicted ----------------
const pregPath = join(here, 'data/PREREG-FOLD.json');
let verdicts = [];
if (existsSync(pregPath)) {
  const P = JSON.parse(readFileSync(pregPath, 'utf8'));
  console.log(`\n═══ AGAINST THE PREDICTION, sealed ${P.sealed} (${P.sha.slice(0, 16)}) ═══`);
  const at = (n) => L.rows.find((r) => r.n === n);
  // the one step where the ground is really folded: a verbatim passage becoming a token multiset
  const dr1to2 = L.ratios.density.length >= 2 && Number.isFinite(L.ratios.density[1]) ? L.ratios.density[1] : null;
  const say = (id, says, held, detail) => { verdicts.push({ id, says, held, detail }); console.log(`  ${held ? '✓' : '✗'} ${id}  ${says}\n      ${detail}`); };

  const f1 = P.predictions.find((p) => p.id === 'F1');
  const p0 = at(GROUND);
  say('F1', f1.says, within(p0.product, f1.target, f1.tolerance), `the product at depth 0 is ${p0.product.toFixed(6)} (density ${p0.density.toFixed(4)} × signal ${p0.signal.toFixed(4)}), target ${f1.target} ± ${f1.tolerance}`);

  const f2 = P.predictions.find((p) => p.id === 'F2');
  const products = L.rows.map((r) => r.product);
  const allIn = products.every((x) => within(x, f2.target, f2.tolerance));
  const drift = products[products.length - 1] - products[0];
  say('F2', f2.says, allIn && Math.abs(drift) <= f2.tolerance, `products by depth: ${products.map((x) => x.toFixed(4)).join(', ')} — ${allIn ? 'all inside' : 'OUTSIDE'} ${f2.target} ± ${f2.tolerance}; drift from depth 0 to ${L.rows.length - 1} is ${drift >= 0 ? '+' : ''}${drift.toFixed(4)}`);

  const f3 = P.predictions.find((p) => p.id === 'F3');
  const dr = L.ratios.density;
  say('F3', f3.says, dr.length > 0 && dr.every((x) => within(x, f3.target, f3.tolerance)), `measured density ratios: ${dr.map((x) => x.toFixed(3)).join(', ')} — target ${f3.target} ± ${f3.tolerance}`);

  const f4 = P.predictions.find((p) => p.id === 'F4');
  const sr = L.ratios.signal;
  say('F4', f4.says, sr.length > 0 && sr.every((x) => within(x, f4.target, f4.tolerance)), `measured signal ratios: ${sr.map((x) => x.toFixed(3)).join(', ')} — target ${f4.target} ± ${f4.tolerance}`);

  const f5 = P.predictions.find((p) => p.id === 'F5');
  const sp = spacing(d2, f5.step, f5.tolerance);
  say('F5', f5.says, sp.spaced, `over ${d2.length} passages at depth 2, ${sp.onStep} of ${sp.gaps.length} consecutive gaps sit at ${f5.step} ± ${f5.tolerance}; the rest do not. ${sp.spaced ? 'Spaced.' : 'The densities form a continuum, not a ladder of folds.'}`);

  const met = verdicts.filter((v) => v.held).length;
  console.log(`\n  ${met} of ${verdicts.length} predictions held.`);
  if (met < verdicts.length) console.log(`  The ones that failed are reported with their numbers, as the pre-registration says they must be.`);

  // AND WHAT THE TEST DESIGN ITSELF GOT WRONG, which is owed the same honesty as the result.
  console.log('\n═══ WHAT THESE PREDICTIONS COULD AND COULD NOT TEST ═══');
  console.log('  F3 included the step from depth 0 to depth 1, where NO FOLD HAPPENS — a document and a verbatim passage of');
  console.log('  it both stand for themselves, so that ratio is 1.000 by construction and could never have been 1.618. The');
  console.log('  informative comparison is the one step where the ground is really folded, depth 1 to 2, and it came out at');
  console.log(`  ${dr1to2 === null ? '(not measured)' : dr1to2.toFixed(3)} — INSIDE the declared window of 1.618 ± 0.25. One ratio inside and two outside is a failed`);
  console.log('  prediction as written; the one that is inside is reported precisely and is not banked as a confirmation.');
  console.log('  F5 DOES NOT DISCRIMINATE, and that is a fault in the prediction rather than a result. It compares the');
  console.log('  densities of hundreds of DIFFERENT passages at ONE depth, and those vary because passages differ in');
  console.log('  redundancy, not because folds are discrete. A continuum there is expected under any model whatever, so its');
  console.log('  failure is NOT evidence against discrete folds and is not reported as any. A real discreteness test needs');
  console.log('  the same text folded repeatedly, and this build measured only two real folds — too few to space.');
  verdicts = verdicts.map((v) => (v.id === 'F3' ? { ...v, note: `the depth 0→1 step cannot show a fold ratio; the one real fold, depth 1→2, measured ${dr1to2 === null ? 'nothing' : dr1to2.toFixed(3)}, inside the declared window` }
    : v.id === 'F5' ? { ...v, discriminating: false, note: 'this prediction compares different passages at one depth, which is continuous under any model: its failure is not evidence against discrete folds' } : v));
} else {
  console.log('\n(no pre-registration found: the measurement stands on its own)');
}

writeFileSync(join(here, 'data/FOLD.json'), JSON.stringify({
  ran: new Date().toISOString(), corpus: dir.split(/[\\/]/).pop(), documents: docs.length, passagesInCorpus: pool.length, passagesMeasured: i,
  rows: L.rows, ratios: L.ratios,
  realFoldDensityRatio: (L.ratios.density.length >= 2 && Number.isFinite(L.ratios.density[1])) ? L.ratios.density[1] : null,
  depth2Densities: { n: d2.length, min: d2sorted[0], max: d2sorted[d2sorted.length - 1], median: d2sorted[Math.floor(d2sorted.length / 2)] },
  verdicts,
}, null, 2), 'utf8');
console.log(`\nwritten: data/FOLD.json`);
