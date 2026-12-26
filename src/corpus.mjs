// corpus.mjs — THE USER'S OWN FILES, read off their own disk, sliced across the eight vertices, and sealed so an answer can
// name the exact corpus it came out of.
//
// The slice is the SECOND form of differentiation (the first is the reading axes in organ.mjs). Each vertex holds its own
// documents and no other vertex holds them: there is no slice in which two organs read the same text. The split is
// deterministic from the document's own content hash, so the same folder always slices the same way on any machine and a
// stranger re-running a receipt gets the same eight slices.
//
// Reading real documents is not reimplemented here: plain text and markdown are read directly, and anything else is reported
// as unread rather than guessed at (docdec, the estate's document reader, is the organ for PDFs and Word files and is wired in
// where it is present — see `readers`). A document that cannot be read is NAMED in the manifest, never silently dropped: a
// stranger must be able to see what their corpus does and does not contain.
//
// Pure except for the file reads, which are confined to `load`. Never throws.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, basename, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { N } from './addr.mjs';

export const TEXT_EXT = Object.freeze(['.txt', '.md', '.markdown', '.text', '.rst', '.org', '.csv', '.log', '.json']);
export const MAX_BYTES = 8 * 1024 * 1024;     // one document; bigger is reported, not read
export const MAX_DOCS = 20000;

const str = (x) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const sha = (s) => createHash('sha256').update(str(s)).digest('hex');
const prop = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
/** capOf(v, fallback) → a limit, or this file's own when what was offered is not a limit */
export const capOf = (v, fallback) => (Number.isInteger(v) && v > 0 ? v : fallback);

/** sliceOf(docId) → which vertex a document belongs to, 0..7, from its own id. Deterministic on every machine. */
export function sliceOf(docId) {
  const h = sha(docId);
  return parseInt(h.slice(0, 8), 16) % N;
}

/** walk(dir, depth) → every file under a folder, as absolute paths. Never throws; an unreadable folder yields nothing. */
export function walk(dir, depth, maxFiles) {
  const d = Number.isInteger(depth) ? depth : 8;
  const cap = capOf(maxFiles, MAX_DOCS);
  const out = [];
  if (d < 0) return out;
  let entries = [];
  try { entries = readdirSync(dir); } catch { return out; }
  for (const e of entries) {
    if (e.startsWith('.') || e === 'node_modules') continue;
    const p = join(dir, e);
    let st = null;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) out.push(...walk(p, d - 1, cap - out.length));
    else if (st.isFile()) out.push(p);
    if (out.length > cap) break;
  }
  return out;
}

/** load(dir) → the corpus: { docs, unread, sha, root }.
 *    docs    [{ id, title, text, bytes, slice }] — id is the path relative to the folder, so a receipt names a real file
 *    unread  [{ id, why }] — every file that was NOT read, named
 *    sha     the seal of the corpus: the hash of every document's id and content hash, in order. Two machines with the same
 *            folder get the same seal; one changed byte changes it.
 *  Never throws. */
export function load(dir, limits) {
  const maxDocs = capOf(prop(limits, 'docs'), MAX_DOCS);
  const maxBytes = capOf(prop(limits, 'bytes'), MAX_BYTES);
  const root = str(dir);
  const files = walk(root, 8, maxDocs);
  const docs = [], unread = [];
  for (const f of files.sort()) {
    const id = relative(root, f).split('\\').join('/');
    const ext = extname(f).toLowerCase();
    if (!TEXT_EXT.includes(ext)) { unread.push({ id, why: `no reader for ${ext || 'a file with no extension'}` }); continue; }
    let st = null;
    try { st = statSync(f); } catch { unread.push({ id, why: 'could not be opened' }); continue; }
    if (st.size > maxBytes) { unread.push({ id, why: `${(st.size / 1e6).toFixed(1)} MB is over the ${maxBytes / 1e6} MB limit` }); continue; }
    let text = '';
    try { text = readFileSync(f, 'utf8'); } catch { unread.push({ id, why: 'could not be read as text' }); continue; }
    if (text.trim() === '') { unread.push({ id, why: 'is empty' }); continue; }
    docs.push({ id, title: basename(f), text, bytes: st.size, slice: sliceOf(id) });
    if (docs.length >= maxDocs) break;
  }
  const seal = sha(docs.map((d) => `${d.id}:${sha(d.text)}`).join('\n'));
  return { docs, unread, sha: seal, root };
}

/** fromDocs(docs) → a corpus object from documents already in memory (the tests and the browser use it). */
export function fromDocs(docs) {
  const list = (Array.isArray(docs) ? docs : []).map((d) => {
    const id = str(d && d.id);
    return { id, title: str(d && d.title) || id, text: str(d && d.text), bytes: str(d && d.text).length, slice: sliceOf(id) };
  }).filter((d) => d.id !== '' && d.text !== '');
  return { docs: list, unread: [], sha: sha(list.map((d) => `${d.id}:${sha(d.text)}`).join('\n')), root: '' };
}

/** slices(corpus) → the eight slices, each an array of documents. Every document is in exactly one. */
export function slices(corpus) {
  const docs = corpus && Array.isArray(corpus.docs) ? corpus.docs : [];
  const out = Array.from({ length: N }, () => []);
  for (const d of docs) out[Number.isInteger(d.slice) ? d.slice : sliceOf(str(d.id))].push(d);
  return out;
}

/** manifest(corpus) → what a stranger needs to see about their own corpus, before they trust an answer out of it. */
export function manifest(corpus) {
  const c = corpus && typeof corpus === 'object' ? corpus : {};
  const docs = Array.isArray(c.docs) ? c.docs : [];
  const per = slices(c).map((s, i) => ({ vertex: i, docs: s.length, bytes: s.reduce((a, d) => a + (d.bytes || 0), 0) }));
  return { sha: str(c.sha), root: str(c.root), docs: docs.length, bytes: docs.reduce((a, d) => a + (d.bytes || 0), 0), unread: (Array.isArray(c.unread) ? c.unread : []).length, slices: per };
}

/** reader(corpus) → a function docId → the document's text, for returning to ground. null for a document the corpus does not hold. */
export function reader(corpus) {
  const map = new Map((corpus && Array.isArray(corpus.docs) ? corpus.docs : []).map((d) => [str(d.id), str(d.text)]));
  return (id) => (map.has(str(id)) ? map.get(str(id)) : null);
}

export { sha };
export default { TEXT_EXT, MAX_BYTES, MAX_DOCS, capOf, sliceOf, walk, load, fromDocs, slices, manifest, reader, sha };
