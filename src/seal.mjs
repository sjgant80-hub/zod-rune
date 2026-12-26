// seal.mjs — THE CROSSING RECORD, sealed the same way everywhere. The format and the rules are dsi-bridge's published bridge
// record, reused unchanged: `{ claim: {s, p, o}, provenance, check_method, status, confidence, sha256 }`, where the hash covers
// the claim, where it came from and how it was checked — so a status can change without changing WHICH claim it is, and an
// edit after sealing is caught.
//
// Why this exists beside vendor/dsi-bridge/assertion.mjs rather than instead of it. That file hashes through `node:crypto`,
// which a browser does not have, and a receipt a stranger seals in their browser must carry the SAME hash as one sealed on
// this machine or it is not the same receipt. So the hashing here goes through the estate's own pure sha256
// (vendor/light/sha256.mjs, LIGHT's, byte for byte), which test/seal.test.mjs holds to producing records and hashes identical
// to the vendored node version on every input it is given. One implementation, one hash, both places.
//
// Pure and total: never throws.
import { sha256, hex } from '../vendor/light/sha256.mjs';

export const STATUS = Object.freeze(['provisional', 'retained', 'outstanding', 'spore']);
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const norm = (s) => str(s).toLowerCase().replace(/\s+/g, ' ');
const sha = (o) => { try { return hex(sha256(new TextEncoder().encode(JSON.stringify(o)))); } catch { return ''; } };
const identity = (r) => ({ s: norm(r.claim.s), p: norm(r.claim.p), o: norm(r.claim.o), provenance: str(r.provenance), check_method: str(r.check_method) });

/** seal(a) → { ok, record } | { ok: false, why }. A claim needs a subject, a predicate, an object, its provenance and the
 *  method that checks it; anything less is refused rather than sealed with a blank. */
export function seal(a) {
  const x = a !== null && typeof a === 'object' ? a : {};
  const c = x.claim !== null && typeof x.claim === 'object' ? x.claim : {};
  if (!str(c.s) || !str(c.p) || !str(c.o)) return { ok: false, why: 'a claim needs a subject, a predicate and an object' };
  if (!str(x.provenance)) return { ok: false, why: 'a claim needs its provenance (where it came from)' };
  if (!str(x.check_method)) return { ok: false, why: 'a claim needs the method that checks it' };
  const status = STATUS.includes(x.status) ? x.status : 'provisional';
  const conf = Number(x.confidence);
  const record = {
    claim: { s: str(c.s), p: str(c.p), o: str(c.o) },
    provenance: str(x.provenance), check_method: str(x.check_method), status,
    confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : 0,
  };
  return { ok: true, record: { ...record, sha256: sha(identity(record)) } };
}

/** intact(r) → whether a record still matches its own hash: one character edited into the claim is caught here. */
export function intact(r) {
  if (r === null || typeof r !== 'object' || r.claim === null || typeof r.claim !== 'object' || typeof r.sha256 !== 'string') return false;
  try { return r.sha256 === sha(identity(r)); } catch { return false; }
}

export default { STATUS, seal, intact };
