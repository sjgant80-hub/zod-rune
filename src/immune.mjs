// immune.mjs — THE IMMUNE SYSTEM. Behaviour is authoritative over identity: a node holding a perfectly valid credential whose
// behaviour deviates from its own established signature is stopped, and the credential does not save it. A cube with no central
// authority cannot check who you are; it can only check what you do.
//
// Drawn on and credited: Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "GEP-Based Security:
// Behavioral Entropy Signatures for Cybersecurity and DevOps," 2025. The entropy-signature kernel itself is this estate's
// sentinel organ, vendored byte for byte and reused unchanged (vendor/sentinel/bes.mjs: profile, baseline, calibrate, decide,
// score — a rolling smoothed distribution per field, KL against the signature, and the verdict band ALLOW / THROTTLE / STEP-UP
// / BLOCK / ISOLATE). Nothing of it is reimplemented here; this file is the mapping from what a zod node DOES onto the window
// shape that kernel reads, plus the one hard rule the whole layer exists for.
//
// THE HARD RULE, and it is structural: `admit()` does not take a credential. There is no parameter through which a valid key
// could reach the decision, so there is no weighting to argue with and no filter to find. A caller presents a credential to the
// wire (wire.mjs) to be ROUTED at all; whether it is ADMITTED is decided here, on behaviour alone.
//
// Pure and total: hostile input answers with a refusal, never throws.
import { profile, baseline, calibrate, decide, deviation, score } from '../vendor/sentinel/bes.mjs';

export const WINDOW = 40;          // how many actions make one behavioural window, as sentinel's kernel expects
export const VERDICTS = Object.freeze(['ALLOW', 'THROTTLE', 'STEP-UP', 'BLOCK', 'ISOLATE']);
export const PASS = Object.freeze(['ALLOW', 'THROTTLE']);

// zod's own actions mapped onto the vocabulary sentinel's kernel reads. `region` is which vertex of the cube acted (and
// 'centre' for the ninth seat); `command` is what it did; `priv` is the level the action runs at.
export const ACTS = Object.freeze({
  ask: { command: 'read', priv: 'user' },            // a question arrived
  rank: { command: 'read', priv: 'user' },           // an organ ranked its passages
  select: { command: 'config', priv: 'elevated' },   // the +1 selected a speaker
  seal: { command: 'deploy', priv: 'elevated' },     // a verdict was sealed
  ground: { command: 'test', priv: 'user' },         // the circuit returned to ground
  dream: { command: 'scan', priv: 'user' },          // the night phase cross-connected
  wake: { command: 'config', priv: 'elevated' },     // wake-review ruled on the night
  reindex: { command: 'grant', priv: 'root' },       // the corpus was re-read: the heaviest thing a node can do
  drain: { command: 'exfil', priv: 'root' },         // a caller pulled the corpus out wholesale
});
const REGION = ['LON', 'NW', 'SE', 'SW', 'NE', 'EU', 'US', 'ASIA'];   // sentinel's vocabulary, one slot a vertex

const arr = (x) => (Array.isArray(x) ? x : []);
const prop = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
/** entriesOf(w) → the readable entries of a window, and nothing else */
export const entriesOf = (w) => arr(w).filter((e) => e !== null && typeof e === 'object' && !Array.isArray(e));
/** sigOf(s) → a signature that can be judged against, or null */
export const sigOf = (s) => (s !== null && typeof s === 'object' && !Array.isArray(s) && s.base ? s : null);
const str = (x) => (typeof x === 'string' ? x : '');

/** event(at, act, hour) → one action of the organism as a window entry sentinel's kernel reads. `at` is a vertex, 0 to 7.
 *  null when the act is not one of the organism's, when the vertex is not a vertex, or when the hour is not an hour. */
export function event(at, act, hour) {
  const a = ACTS[str(act)];
  if (!a) return null;
  // AN ACTION FROM A VERTEX THAT DOES NOT EXIST IS NOT THIS ORGANISM'S ACTION. Neither is one at an hour that does not
  // exist. Both are refused rather than folded into some real vertex's profile, where they would quietly teach the signature
  // that the impossible is ordinary. The layer fails closed here as it does everywhere else.
  if (!Number.isInteger(at) || at < 0 || at >= REGION.length) return null;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  return { region: REGION[at], command: a.command, hour, priv: a.priv };
}

/** windowOf(actions) → a behavioural window from a list of { at, act, hour }; entries that are not actions are dropped. */
export function windowOf(actions) {
  return arr(actions).map((x) => event(prop(x, 'at'), prop(x, 'act'), prop(x, 'hour'))).filter((x) => x !== null);
}

/** ONE TURN of the organism, declared rather than computed: a question arrives at the centre, all eight organs rank, the
 *  centre selects, seals and returns to ground. This is what "ordinary" means here, and it is written down so nothing about
 *  it is an accident of index arithmetic. */
export const TURN = Object.freeze([
  Object.freeze({ at: 0, act: 'ask' }),
  ...Array.from({ length: 8 }, (_, a) => Object.freeze({ at: a, act: 'rank' })),
  Object.freeze({ at: 0, act: 'select' }),
  Object.freeze({ at: 0, act: 'seal' }),
  Object.freeze({ at: 0, act: 'ground' }),
]);
export const NIGHT_IN_HUNDRED = 8;   // how many windows in a hundred catch the night phase instead of a waking turn

/** ordinaryWindows(seed, count) → windows of zod's OWN ordinary running: a turn is a question, eight ranks, a selection, a seal
 *  and a return to ground, by the vertices, in working hours, with the occasional night phase. The signature is calibrated on
 *  these and on nothing else, so what counts as a deviation is a deviation from how THIS organism actually behaves — not from
 *  some generic operator. Seeded, so the same seed gives the same windows on any machine. */
export function ordinaryWindows(seed, count) {
  const n = Number.isInteger(count) && count > 0 ? Math.min(count, 500) : 80;
  let s = (Number.isInteger(seed) ? seed : 1) >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const out = [];
  for (let k = 0; k < n; k++) {
    const acts = [];
    while (acts.length < WINDOW) {
      const hour = 8 + Math.floor(rnd() * 12);
      if (Math.floor(rnd() * 100) < NIGHT_IN_HUNDRED) {
        acts.push({ at: Math.floor(rnd() * 8), act: 'dream', hour: 2 + Math.floor(rnd() * 3) }, { at: 0, act: 'wake', hour: 6 });
        continue;
      }
      for (const step of TURN) acts.push({ at: step.at, act: step.act, hour });
    }
    out.push(windowOf(acts.slice(0, WINDOW)));
  }
  return out;
}

/** signature(windows) → the organism's own behavioural signature, calibrated on its ORDINARY running only. The attack families
 *  it is later judged against never set the band — that is the whole point of a held-out calibration.
 *  → { base, th } ; null when there is nothing to learn from. */
export function signature(windows) {
  const ws = arr(windows).filter((w) => Array.isArray(w) && w.length > 0);
  if (ws.length === 0) return null;
  const base = baseline(ws);
  if (sigOf({ base }) === null) return null;     // the same shape check the admission uses, in one place
  return { base, th: calibrate(base) };
}

/** admit(window, sig) → whether this behaviour is admitted. NOTE THE SIGNATURE OF THIS FUNCTION: there is no credential
 *  parameter. A valid key cannot reach this decision, by construction.
 *  → { verdict, allowed, E, unified, net, beh, auth, why }. An unreadable window or signature answers BLOCK, not ALLOW:
 *  the immune system fails closed. Never throws. */
export function admit(window, sig) {
  const w = entriesOf(window);
  const s = sigOf(sig);
  if (w.length === 0) return { verdict: 'BLOCK', allowed: false, E: 1, unified: Infinity, net: 0, beh: 0, auth: 0, why: 'no behaviour to read: the immune layer fails closed' };
  if (s === null) return { verdict: 'BLOCK', allowed: false, E: 1, unified: Infinity, net: 0, beh: 0, auth: 0, why: 'no signature to judge against: the immune layer fails closed' };
  const r = score(w, s.base, s.th);
  return { ...r, allowed: PASS.includes(r.verdict), why: PASS.includes(r.verdict) ? '' : `behaviour deviates from this node's own signature (${r.verdict})` };
}

/** credentialCannotSave(window, sig) → the proof-shaped helper the claims use. It calls admit() twice — once as if the caller
 *  held no credential at all, once as if it held a perfect one — and returns whether the two verdicts differ. They cannot,
 *  because admit() has no credential parameter; this exists so the claim is CHECKED rather than asserted.
 *  → { same, verdictNoCred, verdictPerfectCred } */
export function credentialCannotSave(window, sig) {
  const a = admit(window, sig);
  const b = admit(window, sig, { credential: 'valid', key: 'f'.repeat(64), root: true });   // extra arguments are ignored
  return { same: a.verdict === b.verdict, verdictNoCred: a.verdict, verdictPerfectCred: b.verdict };
}

/** pressure(window, sig) → E(t), the bounded instability the field reads, in [0, 1). The +1 can see the immune pressure
 *  without seeing who the caller claims to be. 1 when it cannot be read (fail closed). */
export function pressure(window, sig) {
  const s = sigOf(sig);
  const w = entriesOf(window);
  if (s === null) return 1;
  if (w.length === 0) return 1;
  const d = deviation(w, s.base);
  return decide(d, s.th).E;
}

export default { WINDOW, VERDICTS, PASS, ACTS, TURN, NIGHT_IN_HUNDRED, entriesOf, sigOf, event, windowOf, ordinaryWindows, signature, admit, credentialCannotSave, pressure, profile };
