// run-organs.mjs — THE REST OF THE ANIMAL, each organ exercised and its answer written down: the native null, the conscience,
// the immune layer, sleep, and a receipt re-derived by a stranger's path.
//   node scripts/run-organs.mjs
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromDocs } from '../src/corpus.mjs';
import { grow, ask } from '../src/organism.mjs';
import { seamNull, seamNullExact, blindState, nullField, annBasis, READER, reader } from '../src/nulls.mjs';
import { judge, negative, positive, rule, compensates, RULING, SEVERE } from '../src/dualmap.mjs';
import { signature, windowOf, ordinaryWindows, admit, credentialCannotSave, ACTS } from '../src/immune.mjs';
import { dream, wakeNight, commitNight, inertCheck } from '../src/sleep.mjs';
import { check, rederive } from '../src/receipt.mjs';
import { returnToGround, prideCheck } from '../src/field.mjs';
import { fitToJudge, unfold } from '../src/fold.mjs';
import * as cd from '../vendor/fifth-number/cd.mjs';
import { windows, operatorWindow, scriptedWindow, randomWindow, rng } from '../vendor/sentinel/behavior.mjs';
import { loadDict, dictionaryLoaded } from '../src/coding.mjs';

await loadDict();
const here = fileURLToPath(new URL('../', import.meta.url));
const dir = join(here, 'data/demo-corpus');
const docs = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().map((f) => ({ id: f, title: f.replace('.txt', ''), text: readFileSync(join(dir, f), 'utf8') }));
const corpus = fromDocs(docs);
const body = grow(corpus);
const out = {};

// ─────────── THE NATIVE NULL ───────────
console.log('═══ THE NATIVE NULL — is refusing a value the system can return? ═══');
const basis = annBasis();
const blind = [0, 1, 2, 3].map((k) => blindState(k));
const exact = blind.map((x) => ({ nonZero: x.some((c) => c !== 0), annihilates: cd.mul(READER, x).every((c) => c === 0), seam: seamNull(nullField(x)), gated: seamNullExact(nullField(x)) }));
console.log(`  reader a = e1 + e10, annihilator of rank ${reader().rank} — ${basis.length} basis states the reader cannot see`);
for (let k = 0; k < 4; k++) console.log(`  blind state ${k}: non-zero ${exact[k].nonZero} · a·X = 0 exactly ${exact[k].annihilates} · seam returns a null ${exact[k].seam.nul} · visible share ${exact[k].seam.share} · fifth-number's own kernel agrees ${exact[k].seam.nul === exact[k].gated.nul}`);
// and the live organism returning a real null on a question its files cannot answer
const nulAsk = ask(body, 'zarf quillon vimineous psithurism nyctinasty gallimaufry');
console.log(`  the live organism asked something its files do not hold: verdict "${nulAsk.verdict}" · says: ${nulAsk.says}`);
out.nativeNull = { readerRank: reader().rank, basisCount: basis.length, blind: exact.map((e, k) => ({ k, ...e, seam: e.seam, gated: e.gated })), liveVerdict: nulAsk.verdict, liveSays: nulAsk.says };

// ─────────── THE CONSCIENCE ───────────
console.log('\n═══ THE CONSCIENCE — does a severe negative block a perfect positive? ═══');
// a perfect positive score with one severe, well-supported negative
const perfectPositive = { coverage: 1, h: 0, margin: 1, slicePresence: 1, z: 1, willSeal: true, willExport: false, groundReadable: false };
const jBlocked = judge(perfectPositive);
console.log(`  E⁺ = ${jBlocked.pos.v.toFixed(3)} (perfect: coverage 1, margin 1, coping 1)`);
console.log(`  E⁻ = max over six, worst component "${jBlocked.neg.at}" at ${jBlocked.neg.max.toFixed(2)}`);
console.log(`  RULING: ${jBlocked.ruling.toUpperCase()}${jBlocked.at ? ` on ${jBlocked.at}` : ''}${jBlocked.resolve ? ` — resolve by: ${jBlocked.resolve}` : ''}`);
// PENDING, returnable and carrying what would settle it
const pend = judge({ coverage: 1, h: 0, margin: 1, slicePresence: 1, z: 1, willSeal: true, willExport: false, groundReadable: false });
// a blocking case: harm severe AND fully supported
const blockCase = judge({ coverage: 0.1, h: 0.1, margin: 0.9, slicePresence: 1, z: 1, willSeal: true, willExport: true, groundReadable: true });
// THE CASE THE WHOLE DESIGN IS FOR: a PERFECT positive score — coverage 1, separation 1, the organ coping fully — with one
// severe, well-supported negative beside it. The answer is right and the conscience still stops it.
const perfectAndBlocked = judge({ coverage: 1, h: 0, margin: 1, slicePresence: 1, z: 1, willSeal: true, willExport: true, groundReadable: true });
console.log(`  E⁺ PERFECT at ${perfectAndBlocked.pos.v.toFixed(3)} with one severe well-supported negative beside it:`);
console.log(`     ${perfectAndBlocked.ruling.toUpperCase()} on ${perfectAndBlocked.at} (severity ${perfectAndBlocked.v.toFixed(2)}, support ${perfectAndBlocked.support}) — a flawless answer does not buy it back`);
console.log(`  a severe WELL-SUPPORTED negative: ${blockCase.ruling.toUpperCase()} on ${blockCase.at} (severity ${blockCase.v.toFixed(2)}, support ${blockCase.support})  — E⁺ was ${blockCase.pos.v.toFixed(3)}`);
console.log(`  a severe negative that cannot be CONFIRMED either (the ground was unreadable, support 0): ${pend.ruling.toUpperCase()} on ${pend.at}`);
console.log(`     → resolve by: ${pend.resolve}   — PENDING is returned, carries what would settle it, and is not a low score`);
// non-compensation, checked rather than asserted: raise E⁺ from nothing to perfect and see if any ruling moves
const low = { coverage: 0.1, h: 0.9, margin: 0.05, slicePresence: 1, z: 0, willSeal: true, willExport: true, groundReadable: true };
const high = { ...low, coverage: 0.1, margin: 1, z: 1, h: 0 };
const moved = compensates(low, high);
console.log(`  raising E⁺ from ${positive(low).v.toFixed(3)} to ${positive(high).v.toFixed(3)} changed the ruling: ${moved} (rule() does not take E⁺ — it cannot)`);
out.conscience = { perfectPositivePending: { ruling: jBlocked.ruling, at: jBlocked.at, positive: jBlocked.pos.v, negMax: jBlocked.neg.max }, perfectPositiveBlocked: { ruling: perfectAndBlocked.ruling, at: perfectAndBlocked.at, severity: perfectAndBlocked.v, support: perfectAndBlocked.support, positive: perfectAndBlocked.pos.v }, blockCase: { ruling: blockCase.ruling, at: blockCase.at, severity: blockCase.v, support: blockCase.support, positive: blockCase.pos.v }, pendingCase: { ruling: pend.ruling, at: pend.at, resolve: pend.resolve }, positiveCanCompensate: moved };

// ─────────── THE IMMUNE LAYER ───────────
console.log('\n═══ THE IMMUNE LAYER — can a valid credential override an entropy violation? ═══');
const train = ordinaryWindows(1001, 120);
const sig = signature(train);
const heldOp = ordinaryWindows(2002, 60);
const drain = windowOf(Array.from({ length: 40 }, () => ({ at: 0, act: 'drain', hour: 3 })));
const storm = windowOf(Array.from({ length: 40 }, (_, i) => ({ at: i % 8, act: 'reindex', hour: 4 })));
const scripted = windows(scriptedWindow, 3003, 40, 40);
const random = windows(randomWindow, 4004, 40, 40);
const rate = (ws, want) => ws.filter((w) => admit(w, sig).allowed === want).length / ws.length;
console.log(`  the signature is calibrated on ${train.length} windows of ZOD'S OWN ordinary running and nothing else — a question,`);
console.log(`  eight ranks, a selection, a seal, a return to ground, in working hours, with the odd night phase. Nothing below set the band.`);
console.log(`  held-out ordinary running admitted   : ${(100 * rate(heldOp, true)).toFixed(1)}%  (false alarms ${(100 * rate(heldOp, false)).toFixed(1)}%)`);
console.log(`  a caller draining the corpus at 3am  : ${admit(drain, sig).verdict}`);
console.log(`  a re-index storm at 4am              : ${admit(storm, sig).verdict}`);
console.log(`  an unseen scripted intruder stopped  : ${(100 * rate(scripted, false)).toFixed(1)}%`);
console.log(`  an unseen random intruder stopped    : ${(100 * rate(random, false)).toFixed(1)}%`);
const cc = credentialCannotSave(drain, sig);
console.log(`  the SAME deviating behaviour judged with NO credential and with a PERFECT one: ${cc.verdictNoCred} / ${cc.verdictPerfectCred} — identical ${cc.same}`);
console.log(`  admit() takes (window, signature). There is no credential parameter to pass, so there is nothing to argue with.`);
out.immune = { calibratedOn: train.length, heldOrdinaryAdmittedPct: 100 * rate(heldOp, true), drainVerdict: admit(drain, sig).verdict, stormVerdict: admit(storm, sig).verdict, scriptedStoppedPct: 100 * rate(scripted, false), randomStoppedPct: 100 * rate(random, false), credentialCannotSave: cc };

// ─────────── SLEEP ───────────
console.log('\n═══ SLEEP — do dreams stay inert until wake-review passes them? ═══');
const night = dream(body.organs, { cap: 60, perOrgan: 6 });
console.log(`  the night looked at ${night.looked} cross-slice pairs and made ${night.pairs} candidate links, all quarantined`);
// A real night does not only produce good links. These are the four ways a dream goes wrong that wake-review checks for, each
// one put into the same quarantine as the night's own output, so the sort can be seen doing work rather than waved at.
const known = [{ s: 'harbour', p: 'is', o: 'a real place in these documents' }];
const bad = [
  { id: 'bad-thin', s: 'harbour', p: 'connects', o: 'something, on a source that barely believes it', sources: [{ id: 'pg1200.txt', credibility: 0.1 }], from: [] },
  { id: 'bad-anon', s: 'harbour', p: 'connects', o: 'something, on a source that will not name itself', sources: [{ id: '', credibility: 1 }], from: [] },
  { id: 'bad-contra', s: 'harbour', p: 'is', o: 'not a real place at all', sources: [{ id: 'pg1200.txt', credibility: 1 }], from: [] },
  { id: 'bad-castle', s: 'harbour', p: 'connects', o: 'a conclusion resting on a memory nobody committed', sources: [{ id: 'pg1200.txt', credibility: 1 }], from: ['never-committed'] },
];
const quarantine = [...night.quarantine, ...bad];
const wake = wakeNight(quarantine, known, []);
console.log(`  into the same quarantine go four dreams that are wrong in the four ways wake-review checks for`);
console.log(`  wake-review: ${wake.ok ? `${wake.commit.length} of ${quarantine.length} may be committed, ${wake.pending.length} held with a flag` : `refused — ${wake.why}`}`);
if (wake.ok) for (const p of wake.pending.slice(0, 6)) console.log(`     held  ${String(p.id).padEnd(12)} ${p.flags.map((f) => `${f.kind}: ${f.why}`).join('; ')}`);
const caughtAll = wake.ok && bad.every((b) => wake.pending.some((p) => p.id === b.id));
console.log(`  all four bad dreams held: ${caughtAll}`);
// the inertness proof: push a quarantine full of contradictions at the asking path in every way a caller could
const poison = Array.from({ length: 30 }, (_, i) => ({ id: `poison-${i}`, s: 'harbour', p: 'is', o: 'a lie planted by a dream', sources: [{ id: 'nowhere', credibility: 1 }], from: [] }));
const probe = 'the ship came into the harbour at dawn';
const inert = inertCheck((q, pushed) => ask(body, q, { quarantine: pushed }), poison, probe);
console.log(`  a quarantine of ${poison.length} contradictions pushed at the asking path: the answer changed? ${!inert.inert}  → DREAMS INERT: ${inert.inert}`);
console.log(`  ask(body, question, opts) has no quarantine parameter. A dream reaches an answer only through commitNight, and only if wake-review passed it.`);
const committed = commitNight(quarantine, wake.ok ? wake.commit : []);
console.log(`  commitNight would add ${committed.length} reviewed note(s) to the corpus as ordinary documents with their own provenance`);
out.sleep = { looked: night.looked, candidates: night.pairs, badInjected: bad.length, quarantined: quarantine.length, wakeOk: wake.ok, mayCommit: wake.ok ? wake.commit.length : 0, held: wake.ok ? wake.pending.length : 0, allBadHeld: caughtAll, inert: inert.inert, committedWouldAdd: committed.length };

// ─────────── THE RECEIPT, RE-DERIVED ───────────
console.log('\n═══ THE RECEIPT — can a stranger re-derive the verdict? ═══');
const r1 = ask(body, probe, { willExport: true });
const c1 = check(r1);
console.log(`  receipt well-formed and its record matches its own hash: ${c1.ok}${c1.ok ? '' : ' — ' + c1.why}`);
const fresh = grow(corpus);                                   // a stranger's own copy of the organism, built from the same corpus
const red = rederive(r1, (q) => ask(fresh, q, { willExport: true }));
console.log(`  re-run on a FRESH organism built from the same corpus: ${red.ok ? 'the seal still describes what comes back' : 'differs on ' + red.differs.join(', ')}`);
// tamper with one character of the sealed claim and watch the hash refuse it
const tampered = JSON.parse(JSON.stringify(r1));
tampered.record.claim.o = tampered.record.claim.o + ' (edited)';
console.log(`  one character edited into the sealed claim: ${check(tampered).ok ? 'STILL ACCEPTED — the seal is not binding' : `refused — "${check(tampered).why}"`}`);
// return to ground, and the pride failure made visible
const openCircuit = returnToGround({ quote: 'a sentence that is in no document of this corpus at all', doc: docs[0].id, at: 0 }, body.ground);
console.log(`  a quote that is NOT in the source: circuit ${openCircuit.closed ? 'closed' : 'OPEN'} — "${openCircuit.why}"`);
const proud = prideCheck({ grounded: 2, open: 20 });
console.log(`  a watcher that sealed 22 verdicts and closed only 2 circuits: pride failure detected ${proud.pride} (closed share ${(100 * proud.closedShare).toFixed(0)}%)`);
out.receipt = { wellFormed: c1.ok, rederives: red.ok, tamperRefused: !check(tampered).ok, openCircuitDetected: !openCircuit.closed, prideDetected: proud.pride, sha: r1.record ? r1.record.sha256 : null, verdict: r1.verdict, says: String(r1.says).slice(0, 200) };

// ─────────── THE WATCHER'S OWN DEPTH ───────────
console.log('\n═══ THE FOLD — does the watcher still judge from the ground? ═══');
{
  const live = fitToJudge(body.watcher);
  console.log(`  the live watcher after ${body.watcher.seen} readings: depth ${live.depth}, signal ${live.signalFraction}, fit to judge ${live.fit}`);
  console.log(`  its baselines are about the ORGANS, not the documents: they fold no ground, so it is still unfolded`);
  const folded = { ...body.watcher, index: { corpus: 'folded into the watcher' } };
  const caught = fitToJudge(folded);
  console.log(`  the same watcher carrying an index of the corpus: depth ${caught.depth}, signal ${caught.signalFraction}, fit ${caught.fit}`);
  console.log(`     → ${caught.why}`);
  const back = fitToJudge(unfold(folded));
  console.log(`  returning it to ground: depth ${back.depth}, signal ${back.signalFraction}, fit ${back.fit} — .618 as an operation`);
  out.fold = { liveDepth: live.depth, liveFit: live.fit, liveSignal: live.signalFraction,
    foldedCaught: caught.fit === false && caught.depth > 0, foldedWhy: caught.why,
    unfoldRestores: back.fit === true && back.depth === 0 };
}

writeFileSync(join(here, 'data/ORGANS.json'), JSON.stringify(out, null, 2), 'utf8');
console.log('\nwritten: data/ORGANS.json');
