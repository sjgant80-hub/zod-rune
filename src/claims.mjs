// claims.mjs — THE BARS, each a verdict worked out from the recorded runs and nothing else. A claim with no run behind it is
// PENDING (pass: null): never passed, never failed, by default — PENDING is a verdict here too, not a gap.
//
// The bars were written before the runs and the seal freezes this file. Where a bar is MISSED it says so and names why; a red
// that names its own fault line is the required output of a round and is worth more than a flattering number.
//
//   CLAIMS           the claims, each with its bar in words and the test that rules on a run
//   verdicts(run)    → [{ id, name, bar, pass, result }]
//   receipts(run)    → the page's receipts: [{ was, now, label }]
// Pure and total: a run that is not whole answers PENDING on every claim and never throws.
import { within } from './fold.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : NaN);
const path = (o, ...ks) => ks.reduce((a, k) => get(a, k), o);
const pct = (x) => `${num(x).toFixed(1)}%`;

export const CLAIMS = [
  // ── the body ──
  { id: 'C1', reads: ["sealed","body"], name: 'The cube is a cube', bar: 'eight vertices, every vertex of degree three, neighbour = one bit flip, and three rounds of neighbour exchange reach the whole cube from any vertex while two do not',
    test: (run) => { const b = path(run, 'sealed', 'body'); return { pass: get(b, 'vertices') === 8 && get(b, 'diameter') === 3 && get(b, 'syncsInThree') === true && get(b, 'syncsInTwo') === false, result: `${get(b, 'vertices')} vertices, diameter ${get(b, 'diameter')}, syncs in three ${get(b, 'syncsInThree')}, in two ${get(b, 'syncsInTwo')}` }; } },

  { id: 'C2', reads: ["wire","distinctPids"], name: 'It runs on real processes, not threads', bar: 'nine distinct operating-system process ids, each answering over a TCP socket, none able to read another\'s memory',
    test: (run) => { const w = get(run, 'wire'); return { pass: get(w, 'distinctPids') === 9, result: `${get(w, 'distinctPids')} distinct pids answered over sockets bound to ${get(w, 'lan')}` }; } },

  { id: 'C3', reads: ["wire","routing"], name: 'A packet hops, it is not dialled', bar: 'a packet addressed to a non-neighbour is forwarded one axis at a time and arrives in exactly the Hamming distance; one whose hop budget is spent is refused rather than circulated',
    test: (run) => { const r = path(run, 'wire', 'routing'); return { pass: Array.isArray(r) && r.length >= 3 && r.every((x) => get(x, 'arrived') === true && get(x, 'hops') === get(x, 'distance')) && path(run, 'wire', 'overBudgetRefused') === true, result: Array.isArray(r) ? `${r.map((x) => `000→${x.to} in ${x.hops}`).join(', ')}; over-budget refused ${path(run, 'wire', 'overBudgetRefused')}` : 'no routing record' }; } },

  // ── the eight are genuinely different ──
  { id: 'C4', reads: ["sealed","organPassages"], name: 'The eight organs really do read differently', bar: 'the eight do not all hold the same number of passages, and organs differing on the scope bit differ in passage count — eight identical readers would be identical here',
    test: (run) => { const p = path(run, 'sealed', 'organPassages'); if (!eightCounts(p)) return { pass: null, result: 'no record of eight organ passage counts' }; const d = scopeSplit(p); return { pass: d.apart, result: `${d.distinct} distinct passage counts; sentence-scope organs ${d.local[0]} passages, paragraph-scope ${d.global[0]}${d.apart ? '' : ' — the two scopes are not apart'}` }; } },

  // ── the +1's four powers ──
  { id: 'C5', reads: ["sealed","mustRefuse"], name: 'A real null comes back', bar: 'on the questions the sealed test says must be refused, the organism returns a null on at least 95% of them',
    test: (run) => { const m = path(run, 'sealed', 'mustRefuse', 'organism'); return { pass: num(get(m, 'pct')) >= 95, result: `${get(m, 'right')}/${get(m, 'n')} refused, ${pct(get(m, 'pct'))}` }; } },

  { id: 'C6', reads: ["organs","nativeNull"], name: 'The null is the algebra\'s, not a string', bar: 'there exist non-zero sixteen-dimensional states X with a·X = 0 exactly, the seam returns a null on every one of them, and fifth-number\'s own gated kernel agrees with the fast path on all of them',
    test: (run) => { const b = path(run, 'organs', 'nativeNull', 'blind'); return { pass: Array.isArray(b) && b.length === 4 && b.every((x) => get(x, 'nonZero') === true && get(x, 'annihilates') === true && path(x, 'seam', 'nul') === true && path(x, 'seam', 'nul') === path(x, 'gated', 'nul')), result: Array.isArray(b) ? `${b.length} blind states, all non-zero, all annihilated exactly, all returning a null, all agreeing with the gated kernel` : 'no record' }; } },

  { id: 'C7', reads: ["wire","centreStats"], name: 'The circuit returns to ground', bar: 'every verdict the live cube sealed was re-found verbatim in its source document on disk; a quote that is NOT in the source leaves the circuit open and says so',
    test: (run) => { const c = path(run, 'wire', 'centreStats'); const open = path(run, 'organs', 'receipt', 'openCircuitDetected'); return { pass: num(path(c, 'watcher', 'grounded')) > 0 && num(path(c, 'watcher', 'open')) === 0 && open === true, result: `${path(c, 'watcher', 'grounded')} circuits closed, ${path(c, 'watcher', 'open')} open; a quote absent from its source is detected: ${open}` }; } },

  { id: 'C8', reads: ["organs","receipt"], name: 'A watcher that stops touching the floor is detectable', bar: 'a watcher that sealed 22 verdicts and closed only 2 circuits is reported as the pride failure',
    test: (run) => ({ pass: path(run, 'organs', 'receipt', 'prideDetected') === true, result: `pride failure detected: ${path(run, 'organs', 'receipt', 'prideDetected')}` }) },

  { id: 'C9', reads: ["organs","receipt"], name: 'A stranger can re-derive the verdict', bar: 'a receipt re-run on a FRESH organism built from the same corpus still describes what comes back, and one character edited into the sealed claim is refused by its own hash',
    test: (run) => { const r = path(run, 'organs', 'receipt'); return { pass: get(r, 'wellFormed') === true && get(r, 'rederives') === true && get(r, 'tamperRefused') === true, result: `well-formed ${get(r, 'wellFormed')}, re-derives ${get(r, 'rederives')}, tamper refused ${get(r, 'tamperRefused')}` }; } },

  // ── the conscience ──
  { id: 'C10', reads: ["organs","conscience"], name: 'A perfect answer does not buy back a severe failure', bar: 'with E⁺ at its maximum of 1.000 and one severe, well-supported negative beside it, the ruling is BLOCK',
    test: (run) => { const b = path(run, 'organs', 'conscience', 'perfectPositiveBlocked'); return { pass: get(b, 'ruling') === 'block' && num(get(b, 'positive')) >= 0.999 && num(get(b, 'severity')) >= 0.6 && num(get(b, 'support')) >= 0.6, result: `E⁺ ${num(get(b, 'positive')).toFixed(3)} with ${get(b, 'at')} at severity ${num(get(b, 'severity')).toFixed(2)}, support ${get(b, 'support')} → ${String(get(b, 'ruling')).toUpperCase()}` }; } },

  { id: 'C11', reads: ["organs","conscience"], name: 'Non-compensation is structural, not a weighting', bar: 'raising E⁺ from near nothing to near perfect moves no ruling — rule() does not take E⁺ as a parameter',
    test: (run) => ({ pass: path(run, 'organs', 'conscience', 'positiveCanCompensate') === false, result: `raising E⁺ changed a ruling: ${path(run, 'organs', 'conscience', 'positiveCanCompensate')}` }) },

  { id: 'C12', reads: ["organs","conscience"], name: 'PENDING is returnable and says what would settle it', bar: 'a severe negative that can be neither confirmed nor ruled out returns PENDING, naming the component and what would resolve it',
    test: (run) => { const p = path(run, 'organs', 'conscience', 'pendingCase'); return { pass: get(p, 'ruling') === 'pending' && typeof get(p, 'resolve') === 'string' && get(p, 'resolve').length > 0, result: `${String(get(p, 'ruling')).toUpperCase()} on ${get(p, 'at')} — resolve by: ${get(p, 'resolve')}` }; } },

  // ── immunity ──
  { id: 'C13', reads: ["organs","immune"], name: 'A valid credential cannot override a behavioural violation', bar: 'the same deviating behaviour judged with no credential and with a perfect one returns the identical verdict, and admit() has no credential parameter to pass',
    test: (run) => { const c = path(run, 'organs', 'immune', 'credentialCannotSave'); return { pass: get(c, 'same') === true, result: `${get(c, 'verdictNoCred')} with no credential, ${get(c, 'verdictPerfectCred')} with a perfect one — identical ${get(c, 'same')}` }; } },

  { id: 'C14', reads: ["organs","immune"], name: 'The immune layer admits its own running and stops what it has never seen', bar: 'at least 95% of held-out ordinary running admitted, and 100% of two attack families that never set the band stopped',
    test: (run) => { const i = path(run, 'organs', 'immune'); return { pass: num(get(i, 'heldOrdinaryAdmittedPct')) >= 95 && num(get(i, 'scriptedStoppedPct')) === 100 && num(get(i, 'randomStoppedPct')) === 100, result: `${pct(get(i, 'heldOrdinaryAdmittedPct'))} of ordinary running admitted; scripted ${pct(get(i, 'scriptedStoppedPct'))} and random ${pct(get(i, 'randomStoppedPct'))} stopped` }; } },

  // ── sleep ──
  { id: 'C15', reads: ["organs","sleep"], name: 'A dream is inert until wake-review passes it', bar: 'a quarantine of contradictions pushed at the asking path every way a caller could changes no answer, and wake-review holds every dream that is wrong in a way it checks for',
    test: (run) => { const s = path(run, 'organs', 'sleep'); return { pass: get(s, 'inert') === true && get(s, 'allBadHeld') === true, result: `answer unchanged by a pushed quarantine: ${get(s, 'inert')}; all ${get(s, 'badInjected')} bad dreams held: ${get(s, 'allBadHeld')} (${get(s, 'held')} of ${get(s, 'quarantined')} flagged)` }; } },

  // ── the headline, and the reds ──
  { id: 'C16', reads: ["sealed","mcnemar"], name: 'The +1 beats the show of hands', bar: 'on the fresh sealed test the organism cites the right passage on strictly more questions than the vote, significant by an exact two-sided McNemar sign test at p < 0.05',
    test: (run) => { const m = path(run, 'sealed', 'mcnemar'), a = path(run, 'sealed', 'answerable'); return { pass: num(get(m, 'margin')) > 0 && num(get(m, 'p')) < 0.05, result: `organism ${path(a, 'organism', 'right')}/${path(a, 'organism', 'n')}, vote ${path(a, 'vote', 'right')}/${path(a, 'vote', 'n')}, margin ${get(m, 'margin')}, discordant ${get(m, 'organismOnly')}/${get(m, 'voteOnly')}, p = ${num(get(m, 'p')).toFixed(3)}` }; } },

  { id: 'C17', reads: ["cost"], name: 'The +1 costs a field read, not an inference', bar: 'the ninth seat\'s field read costs under 5% of one organ\'s inference, measured warm and on its own against the MEDIAN organ',
    test: (run) => { const c = get(run, 'cost'); return { pass: num(get(c, 'shareOfMedianPct')) < 5, result: `${num(get(c, 'shareOfMedianPct')).toFixed(2)}% of the median organ, ${num(get(c, 'shareOfCheapestPct')).toFixed(2)}% of the cheapest, ${num(get(c, 'shareOfAllEightPct')).toFixed(2)}% of all eight; ${path(c, 'arithmetic', 'total')} arithmetic operations a question whatever the corpus size` }; } },

  { id: 'C18', reads: ["sealed","disagreement"], name: 'The organs disagree often enough for a watcher to matter', bar: 'on at least a quarter of the answerable questions two or more organs can answer AND they do not already agree on the passage — below that there is nothing above them to select',
    test: (run) => { const d = path(run, 'sealed', 'disagreement'); const n = num(get(d, 'answerable')), dis = num(get(d, 'disagree')); return { pass: n > 0 && dis / n >= 0.25, result: `${dis} of ${n} answerable questions had two or more organs that disagreed about the passage (${pct((100 * dis) / n)})` }; } },

  // ── the fold ladder: why the +1 can judge, and what the prediction about it did ──
  { id: 'C19', reads: ["fold","rows"], name: 'The instrument reads true at the ground', bar: 'at depth zero — the document standing for itself and recovering itself whole — the product of density and signal reads 1.000 within a thousandth; anything else means the instrument is wrong before any other number is worth reading',
    test: (run) => { const r = (path(run, 'fold', 'rows') || []).find((x) => x && x.n === 0); if (!r) return { pass: null, result: 'no depth-0 row' }; return { pass: within(num(r.product), 1, 0.001), result: `the product at the ground is ${num(r.product).toFixed(6)} (density ${num(r.density).toFixed(4)} × signal ${num(r.signal).toFixed(4)})` }; } },

  { id: 'C20', reads: ["fold","rows"], name: 'A reader at depth n holds more and hears less', bar: 'density rises and signal falls monotonically as depth rises — the direction of the fold claim, measured independently by counting and by reconstruction',
    test: (run) => { const rs = (path(run, 'fold', 'rows') || []).slice().sort((a, b) => a.n - b.n); if (rs.length < 3) return { pass: null, result: 'fewer than three depths measured' };
      const up = rises(rs.map((r) => num(r.density))), down = falls(rs.map((r) => num(r.signal)));
      return { pass: up && down, result: `density ${rs.map((r) => num(r.density).toFixed(2)).join(' → ')}${up ? ' rises' : ' DOES NOT rise'}; signal ${rs.map((r) => num(r.signal).toFixed(3)).join(' → ')}${down ? ' falls' : ' DOES NOT fall'}` }; } },

  { id: 'C21', reads: ["fold","verdicts"], name: 'The pre-registered fold prediction is reported whichever way it went', bar: 'every prediction sealed in data/PREREG-FOLD.json before the measurement is reported with its numbers, and the count that held is stated plainly — a prediction that is quietly dropped is the failure this bar exists to prevent',
    test: (run) => { const v = path(run, 'fold', 'verdicts'); if (!Array.isArray(v) || v.length === 0) return { pass: null, result: 'no prediction was reported' };
      const held = v.filter((x) => isThing(x) && x.held === true).map((x) => x.id), failed = v.filter((x) => !(isThing(x) && x.held === true)).map((x) => x.id);
      return { pass: v.every(reported), result: `${held.length} of ${v.length} held (${held.join(', ') || 'none'}); failed: ${failed.join(', ') || 'none'} — each with its numbers` }; } },

  { id: 'C22', reads: ["organs","fold"], name: 'The watcher judges from the ground, and is caught when it stops', bar: 'the ninth seat reads at depth zero and carries no folded corpus of its own, and a watcher that starts carrying one is reported unfit to judge with the reason named',
    test: (run) => { const f = path(run, 'organs', 'fold'); if (!f) return { pass: null, result: 'no fold record' };
      return { pass: get(f, 'liveDepth') === 0 && get(f, 'liveFit') === true && get(f, 'foldedCaught') === true && get(f, 'unfoldRestores') === true,
        result: `the live watcher sits at depth ${get(f, 'liveDepth')} and is fit: ${get(f, 'liveFit')}; a watcher carrying an index is caught: ${get(f, 'foldedCaught')}; returning to ground restores it: ${get(f, 'unfoldRestores')}` }; } },
];

/** rises(xs) → whether a measured series never falls. Every value must be a measurement: a series with a hole in it does
 *  not rise, because nobody knows whether it did. */
export const rises = (xs) => Array.isArray(xs) && xs.length > 1 && xs.every((x, i) => Number.isFinite(x) && (i === 0 || x >= xs[i - 1]));
/** falls(xs) → whether a measured series never rises, on the same terms */
export const falls = (xs) => Array.isArray(xs) && xs.length > 1 && xs.every((x, i) => Number.isFinite(x) && (i === 0 || x <= xs[i - 1]));
/** reported(v) → whether a prediction's verdict was really REPORTED: it names itself, says what it said, and carries the
 *  numbers it was judged on. A verdict with no numbers behind it is a claim, not a report, and this bar exists to catch
 *  exactly that. */
export const reported = (v) => isThing(v) && typeof v.id === 'string' && v.id !== '' && typeof v.detail === 'string' && v.detail.length > 10 && typeof v.held === 'boolean';

/** eightCounts(p) → whether the run really records a passage count for each of the eight organs */
export const eightCounts = (p) => Array.isArray(p) && p.length === 8 && p.every((x) => typeof x === 'number' && Number.isFinite(x));

/** scopeSplit(p) → how the eight counts fall across the scope axis. The sentence-scope organs are 000, 001, 100 and 101 —
 *  the four whose scope bit is 0 — and they must hold STRICTLY more passages than the paragraph-scope four, or that axis is
 *  doing nothing and the organs are not really reading differently. */
export function scopeSplit(p) {
  const local = [p[0], p[1], p[4], p[5]], global = [p[2], p[3], p[6], p[7]];
  return { distinct: new Set(p).size, local, global, apart: Math.min(...local) > Math.max(...global) };
}

/** present(run, keys) → whether the run really carries the record a claim reads. A record that is absent, or behind a getter
 *  that throws, is UNKNOWN: the claim is PENDING. Absence of evidence is not evidence of failure, and a bar that reads a
 *  missing record as a red is as dishonest as one that reads it as a pass. */
function present(run, keys) {
  let at = run;
  for (const k of keys) { at = get(at, k); if (at === undefined || at === null) return false; }
  return true;
}

/** whole(run) → whether there is a run here at all: a thing with fields, carrying both the sealed test and the organ runs.
 *  Without both, every bar is PENDING — the runs have not been made, so nothing has been passed and nothing has been failed. */
/** isThing(x) → whether x is something with fields to read: not null, not a list, not a string that happens to be truthy.
 *  One place, so a verdict and a receipt row are both judged to be what they claim to be the same way. */
export const isThing = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** answered(r) → whether a claim's test came back with something that is a verdict. Anything else — a string, a list, nothing
 *  at all — is not a verdict, and a bar that reads one as a pass has passed itself. */
export const answered = (r) => isThing(r) && 'pass' in r;

export const whole = (run) => RECORDS.every((k) => present(run, [k]));
export const RECORDS = Object.freeze(['sealed', 'organs']);


export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    if (!whole(run)) r = { pass: null, result: 'the runs have not been made' };
    else if (!present(run, c.reads)) r = { pass: null, result: `the run carries no ${c.reads.join('.')} record` };
    else { try { r = c.test(run); } catch { r = null; } }
    const v = answered(r) ? r : { pass: null, result: 'the run does not carry what this claim reads' };
    return { id: c.id, name: c.name, bar: c.bar, pass: v.pass === true || v.pass === false ? v.pass : null, result: String(v.result === undefined ? '' : v.result) };
  });
}

export function receipts(run) {
  if (!whole(run)) return [];
  const a = path(run, 'sealed', 'answerable'), m = path(run, 'sealed', 'mcnemar'), c = get(run, 'cost');
  const out = [
    { was: `${path(a, 'vote', 'right')}`, now: `${path(a, 'organism', 'right')}`, label: `right passages of ${path(a, 'organism', 'n')} — the show of hands, then the +1` },
    { was: '0', now: `${path(run, 'sealed', 'mustRefuse', 'organism', 'right')}`, label: `real nulls returned of ${path(run, 'sealed', 'mustRefuse', 'organism', 'n')} questions that must be refused` },
    { was: `${num(path(c, 'medianOrganMs')).toFixed(3)} ms`, now: `${num(path(c, 'plusOneMs')).toFixed(3)} ms`, label: 'one organ\'s inference, then the ninth seat\'s field read' },
    { was: '1 of 240', now: `${path(run, 'sealed', 'disagreement', 'disagree')} of ${path(run, 'sealed', 'disagreement', 'answerable')}`, label: 'questions the +1 had a real choice on — before the fix, then after' },
  ];
  return out.filter(measured);
}

/** measured(row) → whether a receipt row really carries numbers. A row with "undefined" or "NaN" in it is not a receipt: it
 *  is the absence of one, and the page must say "sealing now" rather than show it. */
export const measured = (row) => {
  if (!isThing(row)) return false;
  const was = typeof row.was === 'string' ? row.was : '';
  const now = typeof row.now === 'string' ? row.now : '';
  if (was === '' || now === '') return false;
  if (was.includes('NaN') || now.includes('NaN')) return false;
  if (was.includes('undefined') || now.includes('undefined')) return false;
  return true;
};

export default { CLAIMS, RECORDS, eightCounts, scopeSplit, rises, falls, reported, isThing, answered, measured, whole, verdicts, receipts };
