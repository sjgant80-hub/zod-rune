// immune.test.mjs — BEHAVIOUR OVER CREDENTIALS. The signature is calibrated on the organism's own ordinary running and on
// nothing else, the window generator produces the behaviour it claims to, and the admission decision has no credential
// parameter to argue with. The layer fails CLOSED: when it cannot read behaviour, it stops rather than waves through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WINDOW, VERDICTS, PASS, ACTS, TURN, NIGHT_IN_HUNDRED, entriesOf, sigOf, event, windowOf, ordinaryWindows, signature, admit, credentialCannotSave, pressure } from '../src/immune.mjs';
import { windows, operatorWindow, scriptedWindow, randomWindow } from '../vendor/sentinel/behavior.mjs';
import { readFile } from 'node:fs/promises';

test('an action becomes a window entry only when it is one of the organism\'s own acts', () => {
  assert.ok(Object.keys(ACTS).length >= 9);
  for (const act of Object.keys(ACTS)) {
    const e = event(0, act, 9);
    assert.notEqual(e, null, `${act} is one of the organism's acts and must map`);
    assert.equal(e.command, ACTS[act].command);
    assert.equal(e.priv, ACTS[act].priv);
    assert.equal(e.hour, 9);
  }
  // anything else is NOT an action: it must not be quietly mapped to something that looks ordinary
  for (const bad of ['', 'read', 'login', 'sudo', null, undefined, 7, {}]) assert.equal(event(0, bad, 9), null, `${String(bad)} was accepted as an act`);
});

test('the vertex and the hour are read at both ends of their range, and anything outside falls back', () => {
  // every vertex of the cube has its own region, and they are all different
  const regions = new Set();
  for (let a = 0; a < 8; a++) { const e = event(a, 'ask', 9); assert.notEqual(e, null); regions.add(e.region); }
  assert.equal(regions.size, 8, 'the eight vertices must map to eight different regions, or the layer cannot tell them apart');
  assert.notEqual(event(0, 'ask', 9).region, event(7, 'ask', 9).region, 'vertex 0 and vertex 7 must differ');
  // AN IMPOSSIBLE ACTION IS REFUSED, not folded into a real vertex's profile where it would teach the signature that the
  // impossible is ordinary. Both ends of the cube exist; nothing outside it does.
  assert.notEqual(event(7, 'ask', 9), null, 'vertex 7 exists');
  assert.equal(event(8, 'ask', 9), null, 'there is no ninth vertex');
  assert.equal(event(-1, 'ask', 9), null);
  assert.equal(event(1.5, 'ask', 9), null);
  assert.equal(event(null, 'ask', 9), null);
  // the hour: both ends of the clock are real hours, nothing outside it is
  assert.equal(event(0, 'ask', 0).hour, 0, 'midnight is an hour');
  assert.equal(event(0, 'ask', 23).hour, 23, 'eleven at night is an hour');
  assert.equal(event(0, 'ask', 24), null, 'there is no twenty-fourth hour');
  assert.equal(event(0, 'ask', -1), null);
  assert.equal(event(0, 'ask', 9.5), null, 'half past nine is not an hour of the clock');
  assert.equal(event(0, 'ask', null), null);
  // and a window of impossible actions is empty, which the layer reads as nothing to judge and therefore stops
  assert.deepEqual(windowOf([{ at: 99, act: 'ask', hour: 9 }, { at: 0, act: 'ask', hour: 99 }]), []);
});

test('windowOf keeps the actions and silently drops nothing else', () => {
  const acts = [{ at: 0, act: 'ask', hour: 9 }, { at: 1, act: 'rank', hour: 9 }, { at: 2, act: 'not-an-act', hour: 9 }, null, 'x', {}];
  const w = windowOf(acts);
  assert.equal(w.length, 2, 'only the real actions belong in a window');
  assert.deepEqual(windowOf(null), []);
  assert.deepEqual(windowOf('x'), []);
});

test('the organism\'s own ordinary running is what the signature is built from', () => {
  const ws = ordinaryWindows(1001, 12);
  assert.equal(ws.length, 12);
  for (const w of ws) {
    assert.equal(w.length, WINDOW, `every window must be exactly ${WINDOW} actions long, got ${w.length}`);
    for (const e of w) {
      assert.equal(typeof e.region, 'string');
      assert.ok(e.hour >= 0 && e.hour < 24);
      assert.ok(['user', 'elevated', 'root'].includes(e.priv));
    }
  }
  // it is a TURN that is being described: a question, eight ranks, a selection, a seal, a return to ground
  const all = ws.flat();
  const commands = new Set(all.map((e) => e.command));
  assert.ok(commands.has(ACTS.ask.command), 'an ordinary window must contain the asking');
  assert.ok(commands.has(ACTS.select.command), 'and the selecting');
  assert.ok(commands.has(ACTS.seal.command), 'and the sealing');
  assert.ok(commands.has(ACTS.ground.command), 'and the return to ground');
  // the reads outnumber everything else: eight organs rank for every one question
  const reads = all.filter((e) => e.command === ACTS.rank.command).length;
  assert.ok(reads > all.length / 3, `the ranking must dominate an ordinary window, it was ${reads} of ${all.length}`);
  // more than one vertex acts: a window where only vertex 0 ever moves is not this organism
  assert.ok(new Set(all.map((e) => e.region)).size > 1, 'an ordinary window must show more than one vertex acting');
  // and the night phase appears sometimes, at night
  const nights = all.filter((e) => e.command === ACTS.dream.command);
  assert.ok(nights.length > 0, 'the night phase must appear in ordinary running');
  for (const n of nights) assert.ok(n.hour < 6, `the night phase must happen at night, not at ${n.hour}`);
  // and the ordinary turns happen in working hours
  const asks = all.filter((e) => e.command === ACTS.ask.command);
  for (const a of asks) assert.ok(a.hour >= 8 && a.hour < 20, `a question arrived at ${a.hour}`);
});

test('the generator is seeded: the same seed gives the same windows, a different seed does not', () => {
  assert.deepEqual(ordinaryWindows(7, 4), ordinaryWindows(7, 4), 'the same seed must give the same windows on any machine');
  assert.notDeepEqual(ordinaryWindows(7, 4), ordinaryWindows(8, 4), 'two seeds must give two different sets');
  // the count is honoured at both ends, and anything that is not a count falls back
  assert.equal(ordinaryWindows(1, 1).length, 1, 'one window is a count');
  assert.equal(ordinaryWindows(1, 0).length, 80, 'zero is not a count');
  assert.equal(ordinaryWindows(1, -5).length, 80);
  assert.equal(ordinaryWindows(1, 1.5).length, 80);
  assert.equal(ordinaryWindows(1).length, 80);
  assert.equal(ordinaryWindows(1, 10000).length, 500, 'the count is capped');
  assert.equal(ordinaryWindows('x', 3).length, 3, 'a seed that is not a number still generates');
});

test('a signature needs windows with something in them', () => {
  assert.notEqual(signature(ordinaryWindows(1, 20)), null);
  assert.equal(signature([]), null);
  assert.equal(signature(null), null);
  assert.equal(signature('x'), null);
  assert.equal(signature([[]]), null, 'a window with nothing in it teaches nothing');
  assert.equal(signature([[], []]), null);
  assert.notEqual(signature([[], ...ordinaryWindows(1, 3)]), null, 'an empty window among real ones is simply dropped');
  const s = signature(ordinaryWindows(1, 20));
  assert.ok(s.base && s.th);
  assert.ok(Number.isFinite(s.th.allow) && Number.isFinite(s.th.block) && Number.isFinite(s.th.isolate));
  assert.ok(s.th.allow <= s.th.block && s.th.block <= s.th.isolate, 'the bands must be in order');
});

test('ordinary running is admitted, and behaviour the signature has never seen is stopped', () => {
  const sig = signature(ordinaryWindows(1001, 120));
  const held = ordinaryWindows(2002, 60);                       // held out: never used to set the band
  const admitted = held.filter((w) => admit(w, sig).allowed).length;
  assert.ok(admitted / held.length >= 0.95, `only ${admitted} of ${held.length} ordinary windows were admitted`);
  // a caller pulling the whole corpus out at three in the morning
  const drain = windowOf(Array.from({ length: WINDOW }, () => ({ at: 0, act: 'drain', hour: 3 })));
  const d = admit(drain, sig);
  assert.equal(d.allowed, false, 'a corpus drain was admitted');
  assert.ok(VERDICTS.includes(d.verdict));
  assert.ok(d.why.length > 0, 'a refusal must say why');
  assert.ok(d.E > 0, 'the instability must be reported with the verdict');
  // a re-index storm, and two attack families that never set the band
  const storm = windowOf(Array.from({ length: WINDOW }, (_, i) => ({ at: i % 8, act: 'reindex', hour: 4 })));
  assert.equal(admit(storm, sig).allowed, false);
  for (const fam of [windows(scriptedWindow, 3003, 20, WINDOW), windows(randomWindow, 4004, 20, WINDOW)]) {
    const stopped = fam.filter((w) => !admit(w, sig).allowed).length;
    assert.equal(stopped, fam.length, `an unseen attack family got through: ${stopped} of ${fam.length} stopped`);
  }
});

test('THE HARD RULE: admit() has no credential parameter, so a valid key cannot reach the decision', () => {
  const sig = signature(ordinaryWindows(1001, 60));
  assert.equal(admit.length, 2, 'admit must take exactly (window, signature) — a third parameter is a door');
  const drain = windowOf(Array.from({ length: WINDOW }, () => ({ at: 0, act: 'drain', hour: 3 })));
  const cc = credentialCannotSave(drain, sig);
  assert.equal(cc.same, true, 'the same behaviour judged with and without a credential came back differently');
  assert.equal(cc.verdictNoCred, cc.verdictPerfectCred);
  assert.ok(VERDICTS.includes(cc.verdictNoCred));
  // and on behaviour that IS admitted, the two still agree
  const ok = credentialCannotSave(ordinaryWindows(5, 1)[0], sig);
  assert.equal(ok.same, true);
});

test('the layer fails CLOSED: with nothing to read it stops, it does not wave through', () => {
  const sig = signature(ordinaryWindows(1001, 20));
  assert.equal(admit([], sig).allowed, false, 'an empty window must be stopped, not admitted');
  assert.equal(admit(null, sig).allowed, false);
  assert.equal(admit('x', sig).allowed, false);
  assert.equal(admit([null, 'x', 7], sig).allowed, false, 'a window of rubbish must be stopped');
  assert.equal(admit(ordinaryWindows(5, 1)[0], null).allowed, false, 'with no signature it must stop');
  assert.equal(admit(ordinaryWindows(5, 1)[0], {}).allowed, false);
  assert.equal(admit(ordinaryWindows(5, 1)[0], 'x').allowed, false);
  assert.equal(admit(null, null).verdict, 'BLOCK');
  assert.ok(admit(null, null).why.length > 0);
  // and the pressure it reports is the maximum when it cannot read anything
  assert.equal(pressure(null, null), 1);
  assert.equal(pressure([], sig), 1);
  assert.equal(pressure(ordinaryWindows(5, 1)[0], null), 1);
  const p = pressure(ordinaryWindows(5, 1)[0], sig);
  assert.ok(p >= 0 && p < 1, `ordinary running must read as low pressure, got ${p}`);
});

test('the verdict vocabulary and what counts as a pass are the declared ones', () => {
  assert.equal(WINDOW, 40);
  assert.deepEqual([...VERDICTS], ['ALLOW', 'THROTTLE', 'STEP-UP', 'BLOCK', 'ISOLATE']);
  assert.deepEqual([...PASS], ['ALLOW', 'THROTTLE']);
  assert.ok(!PASS.includes('STEP-UP'), 'a step-up is not a pass: something has to happen first');
  assert.ok(!PASS.includes('BLOCK'));
  assert.ok(!PASS.includes('ISOLATE'));
});

test('the generator is pinned: a fixed seed produces one exact window, entry for entry', async () => {
  // A GOLDEN FIXTURE. Every piece of arithmetic in the generator — the turn's shape, the hour range, the night's share, the
  // slice to exactly WINDOW entries, the order the random stream is drawn in — shows up in this one window. A change to any
  // of them changes it, which is the point: "the same seed gives the same windows" passes even when the windows are wrong.
  const golden = JSON.parse(await readFile(new URL('../data/golden-window.json', import.meta.url), 'utf8'));
  const golden2 = JSON.parse(await readFile(new URL('../data/golden-window-2.json', import.meta.url), 'utf8'));
  const got = ordinaryWindows(20261226, 3);
  assert.equal(got[0].length, WINDOW);
  assert.deepEqual(got[0], golden, 'the generator no longer produces the window this build was measured on');
  // THE SECOND WINDOW TOO. The first window alone cannot catch a generator that draws one turn too many and then slices it
  // away: the overshoot shows up only in where the random stream has reached by the next window.
  assert.equal(got[1].length, WINDOW);
  assert.deepEqual(got[1], golden2, 'the second window differs: the generator is drawing from the stream differently');
  assert.notDeepEqual(got[1], golden, 'every window in a set must not be the same window');
  // the turn is the turn: one question, eight ranks, a selection, a seal, a return to ground
  assert.equal(TURN.length, 12);
  assert.deepEqual(TURN.map((s) => s.act), ['ask', 'rank', 'rank', 'rank', 'rank', 'rank', 'rank', 'rank', 'rank', 'select', 'seal', 'ground']);
  assert.deepEqual(TURN.filter((s) => s.act === 'rank').map((s) => s.at), [0, 1, 2, 3, 4, 5, 6, 7], 'all eight organs must rank, one each');
  assert.equal(TURN[0].at, 0, 'a question arrives at the centre');
  assert.equal(NIGHT_IN_HUNDRED, 8, 'the night\'s share is a whole count in a hundred, so its boundary is a real one');
  assert.ok(Number.isInteger(NIGHT_IN_HUNDRED));
});

test('the readable-entry and signature helpers are the one place each is decided', () => {
  const e = { region: 'LON', command: 'read', hour: 9, priv: 'user' };
  assert.deepEqual(entriesOf([e]), [e]);
  assert.deepEqual(entriesOf([e, null, 'x', 7, undefined, [1]]), [e], 'only readable entries belong in a window');
  assert.deepEqual(entriesOf(null), []);
  assert.deepEqual(entriesOf('x'), []);
  const sig = signature(ordinaryWindows(1, 10));
  assert.equal(sigOf(sig), sig);
  assert.equal(sigOf({}), null, 'a signature with no baseline in it is not a signature');
  assert.equal(sigOf({ base: null }), null);
  assert.equal(sigOf([]), null);
  assert.equal(sigOf('x'), null);
  assert.equal(sigOf(null), null);
  assert.notEqual(sigOf({ base: { x: 1 } }), null);
});

test('sixty windows of ordinary running hash to one recorded digest', async () => {
  // One window cannot catch a generator that overshoots the window length and slices the extra away, nor one whose night
  // share is off by a single draw in a hundred: both show up only in where the random stream has reached several windows
  // later. Sixty windows catch both, and one digest pins every piece of arithmetic in the generator at once.
  const { createHash } = await import('node:crypto');
  const recorded = JSON.parse(await readFile(new URL('../data/golden-windows-digest.json', import.meta.url), 'utf8'));
  const ws = ordinaryWindows(recorded.seed, recorded.count);
  assert.equal(ws.length, recorded.count);
  for (const w of ws) assert.equal(w.length, WINDOW, 'every window must be exactly the declared length');
  const got = createHash('sha256').update(JSON.stringify(ws)).digest('hex');
  assert.equal(got, recorded.sha256, 'the generator no longer produces the ordinary running this build\'s signature was calibrated on');
});
