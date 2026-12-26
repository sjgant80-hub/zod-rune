// coding.mjs — THE COMPRESSED READING. The third axis of the cube (bit 2) reads meaning through the estate's own codec rather
// than through document statistics: a token is worth the bits LIGHT spends on it. LIGHT is the Konomi architecture's lossless
// inner codec, created by Thomas Frumkin, vendored byte for byte at vendor/light and primed here with its shipped dictionary.
//
// Why this is a genuinely different reading, not a second setting of the first. BM25 weights a shared token by how rare it is
// in THIS corpus. LIGHT weights it by how surprising it is to a model that has read a dictionary of ordinary English — so a
// token that is rare here but ordinary in the language (a common word this corpus happens to use little) is cheap, while a
// token that is unusual in the language itself is dear, whatever the corpus does. One reads the corpus; the other reads the
// language. The organs on the compressed face therefore disagree with the literal ones about which passage answers a question,
// which is the whole point of giving the cube three axes.
//
// The dictionary is read once, lazily, and primed once; costs are cached per token. Pure and total: never throws, and when the
// dictionary cannot be read it falls back to the token's own length in bits, which keeps every caller total.
import { prime, encode } from '../vendor/light/codec.mjs';

const CACHE = new Map();
export const MAXCACHE = 1 << 16;   // a corpus has tens of thousands of distinct tokens; the cache stays bounded
let PRIMED;                        // undefined = not tried, null = unavailable
let DICT = null;                   // the dictionary bytes, once something has handed them over

/** setDict(bytes) → hand the shipped LIGHT dictionary to this module. The page fetches it; the command line reads it off disk
 *  (loadDict below). Both prime the SAME codec with the SAME bytes, so a token costs the same number of bits in a browser as
 *  it does here — which is what makes a receipt sealed in a browser the same receipt. Returns whether it primed. */
export function setDict(bytes) {
  DICT = bytes instanceof Uint8Array ? bytes : null;
  PRIMED = undefined;
  CACHE.clear();
  return primed() !== null;
}

/** loadDict() → read the dictionary off disk, where there is a disk. Node only; a browser calls setDict instead. */
export async function loadDict() {
  try {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    return setDict(new Uint8Array(readFileSync(fileURLToPath(new URL('../vendor/light/dict/v2.dict', import.meta.url)))));
  } catch { return false; }
}

/** primed() → the LIGHT model primed on the dictionary, or null when no dictionary has been handed over. When a dictionary is
 *  absent the compressed reading falls back to a token's own length in bits, and `dictionaryLoaded()` says so rather than
 *  letting a page imply it is reading the codec when it is not. */
export function primed() {
  if (PRIMED !== undefined) return PRIMED;
  if (DICT === null && typeof process !== 'undefined' && process.versions && process.versions.node) {
    // a command-line caller that has not loaded the dictionary gets it read synchronously, once
    try {
      const { readFileSync } = require('node:fs');
      DICT = new Uint8Array(readFileSync(new URL('../vendor/light/dict/v2.dict', import.meta.url)));
    } catch { DICT = null; }
  }
  try { PRIMED = DICT === null ? null : prime(DICT); } catch { PRIMED = null; }
  return PRIMED;
}

/** dictionaryLoaded() → whether the compressed reading is really reading LIGHT, or falling back to token length */
export const dictionaryLoaded = () => primed() !== null;

/** codeCost(token) → how many bits LIGHT spends on this token under the primed dictionary, as a positive number.
 *  A token the codec cannot measure costs its own length in bits. Cached. Never throws. */
export function codeCost(token) {
  const t = typeof token === 'string' ? token : '';
  if (t === '') return 1;
  const hit = CACHE.get(t);
  if (hit !== undefined) return hit;
  let bits;
  try {
    const m = primed();
    const bytes = new TextEncoder().encode(t);
    if (m === null) bits = bytes.length * 8;
    else {
      const r = encode(bytes, m, { copy: true });
      // the stream carries a 5-byte length-and-check header and a 4-byte tail: the token's own code is what is left
      bits = r && r.ok ? Math.max(1, (r.bytes.length - 9) * 8) : bytes.length * 8;
    }
  } catch { bits = t.length * 8; }
  if (CACHE.size < MAXCACHE) CACHE.set(t, bits);
  return bits;
}

/** ncd(a, b) → the normalised compression distance between two texts under LIGHT, in [0, ~1]: 0 they compress as one thing,
 *  1 they share nothing. Model-free meaning distance; used by the page's explainer and available to any organ. NaN on hostile input. */
export function ncd(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return NaN;
  const m = primed();
  if (m === null) return NaN;
  const len = (s) => { try { const r = encode(new TextEncoder().encode(s), m, { copy: true }); return r && r.ok ? r.bytes.length : NaN; } catch { return NaN; } };
  const ca = len(a), cb = len(b), cab = len(a + '\n' + b);
  if (!Number.isFinite(ca) || !Number.isFinite(cb) || !Number.isFinite(cab)) return NaN;
  return (cab - Math.min(ca, cb)) / Math.max(ca, cb);
}

/** resetCache() → empty the token cache (the tests use it to measure a cold read) */
export function resetCache() { CACHE.clear(); }

export default { codeCost, ncd, primed, setDict, loadDict, dictionaryLoaded, resetCache, MAXCACHE };
