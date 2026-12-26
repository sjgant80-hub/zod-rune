// corpus.test.mjs — THE USER'S OWN FILES. Real files on real disk: what is read, what is NAMED as unread, and a seal that
// moves with one byte. A document the organism cannot read must appear in the manifest, never vanish quietly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { TEXT_EXT, MAX_BYTES, MAX_DOCS, capOf, sliceOf, walk, load, fromDocs, slices, manifest, reader, sha } from '../src/corpus.mjs';
import { N } from '../src/addr.mjs';

const mkRoot = () => mkdtempSync(join(tmpdir(), 'zod-corpus-'));
const body = (n) => `Paragraph one of document ${n}, long enough to be read as a real passage of text.\n\nParagraph two, also long enough, about herons and keepers and the frost.`;

test('every document lands in exactly one slice, the same one on any machine', () => {
  const docs = Array.from({ length: 200 }, (_, i) => ({ id: `d${i}.txt`, title: `D${i}`, text: body(i) }));
  const c = fromDocs(docs);
  const sl = slices(c);
  assert.equal(sl.length, N);
  assert.equal(sl.reduce((a, s) => a + s.length, 0), 200);
  const seen = new Set();
  for (const s of sl) for (const d of s) { assert.ok(!seen.has(d.id), `${d.id} is in two slices`); seen.add(d.id); }
  // deterministic, and spread over all eight rather than piled into one
  assert.equal(sliceOf('d7.txt'), sliceOf('d7.txt'));
  assert.ok(sl.every((s) => s.length > 0), 'every vertex must hold something of a two-hundred-document corpus');
  for (let a = 0; a < N; a++) assert.ok(sliceOf(`d${a}.txt`) >= 0 && sliceOf(`d${a}.txt`) < N);
  assert.deepEqual(slices(null).map((s) => s.length), new Array(N).fill(0));
  assert.deepEqual(slices({ docs: 'x' }).map((s) => s.length), new Array(N).fill(0));
});

test('the seal is the corpus: one changed byte changes it, and the order of the files does not', () => {
  const a = fromDocs([{ id: 'a.txt', text: 'one' }, { id: 'b.txt', text: 'two' }]);
  const same = fromDocs([{ id: 'a.txt', text: 'one' }, { id: 'b.txt', text: 'two' }]);
  assert.equal(a.sha, same.sha);
  assert.equal(a.sha.length, 64);
  const changed = fromDocs([{ id: 'a.txt', text: 'one' }, { id: 'b.txt', text: 'twо' }]);   // a Cyrillic о
  assert.notEqual(a.sha, changed.sha, 'one changed character did not change the seal');
  const renamed = fromDocs([{ id: 'a.txt', text: 'one' }, { id: 'c.txt', text: 'two' }]);
  assert.notEqual(a.sha, renamed.sha, 'renaming a file did not change the seal');
  assert.equal(sha('x').length, 64);
  assert.equal(sha(''), sha(''));
});

test('a document with no id, or no text, is not a document', () => {
  const c = fromDocs([{ id: 'a.txt', text: 'real' }, { id: '', text: 'no name' }, { id: 'b.txt', text: '' }, { text: 'nameless' }, null, 'x', { id: 'c.txt' }]);
  assert.deepEqual(c.docs.map((d) => d.id), ['a.txt']);
  // and a document with no title is named by its id, never left blank
  assert.equal(c.docs[0].title, 'a.txt');
  assert.equal(fromDocs([{ id: 'a.txt', title: 'A Title', text: 'real' }]).docs[0].title, 'A Title');
  assert.deepEqual(fromDocs(null).docs, []);
  assert.deepEqual(fromDocs('x').docs, []);
});

test('a real folder is read, and EVERY file that is not read is NAMED', () => {
  const root = mkRoot();
  try {
    writeFileSync(join(root, 'a.txt'), body(1));
    writeFileSync(join(root, 'b.md'), body(2));
    mkdirSync(join(root, 'notes'));
    writeFileSync(join(root, 'notes', 'c.markdown'), body(3));
    // the ones that must be NAMED as unread rather than dropped
    writeFileSync(join(root, 'picture.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    writeFileSync(join(root, 'noextension'), body(4));
    writeFileSync(join(root, 'empty.txt'), '   \n  \n ');
    // and the ones that must be skipped entirely: hidden things and node_modules
    writeFileSync(join(root, '.hidden.txt'), body(5));
    mkdirSync(join(root, 'node_modules'));
    writeFileSync(join(root, 'node_modules', 'dep.txt'), body(6));
    mkdirSync(join(root, '.git'));
    writeFileSync(join(root, '.git', 'config.txt'), body(7));

    const c = load(root);
    const ids = c.docs.map((d) => d.id).sort();
    assert.deepEqual(ids, ['a.txt', 'b.md', 'notes/c.markdown'], `read the wrong set: ${ids.join(', ')}`);
    assert.equal(c.root, root);
    assert.equal(c.sha.length, 64);
    // the unread are named, with a reason each
    const unread = Object.fromEntries(c.unread.map((u) => [u.id, u.why]));
    assert.ok(unread['picture.png'], 'a file with no reader must be NAMED, not dropped');
    assert.match(unread['picture.png'], /no reader for \.png/);
    assert.ok(unread['noextension'], 'a file with no extension must be named');
    assert.match(unread['noextension'], /no extension/);
    assert.ok(unread['empty.txt'], 'an empty file must be named');
    assert.match(unread['empty.txt'], /empty/);
    // hidden folders and node_modules are not the user's corpus and are not reported as refused either
    assert.ok(!unread['.hidden.txt']);
    assert.ok(!c.docs.some((d) => d.id.includes('node_modules')));
    assert.ok(!c.docs.some((d) => d.id.includes('.git')));
    // every document carries its slice and its size
    for (const d of c.docs) { assert.ok(d.bytes > 0); assert.ok(d.slice >= 0 && d.slice < N); assert.ok(d.text.length > 0); }
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a file over the size limit is named as over it, not read and not dropped', () => {
  const root = mkRoot();
  try {
    writeFileSync(join(root, 'small.txt'), body(1));
    // a file one byte over the limit
    writeFileSync(join(root, 'huge.txt'), 'x'.repeat(MAX_BYTES + 1));
    const c = load(root);
    assert.deepEqual(c.docs.map((d) => d.id), ['small.txt'], 'the oversized file was read anyway');
    const why = (c.unread.find((u) => u.id === 'huge.txt') || {}).why || '';
    assert.match(why, /MB is over the/, `the oversized file must be named as oversized: "${why}"`);
    assert.match(why, /8 MB/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('walk finds files to the depth it is given, and nothing at all below it', () => {
  const root = mkRoot();
  try {
    let at = root;
    for (let i = 0; i < 5; i++) { at = join(at, `level${i}`); mkdirSync(at); writeFileSync(join(at, `f${i}.txt`), body(i)); }
    writeFileSync(join(root, 'top.txt'), body(9));
    assert.equal(walk(root, 0).length, 1, 'depth zero reads only the top folder\'s own files');
    assert.ok(walk(root, 1).length > walk(root, 0).length);
    assert.equal(walk(root, 8).length, 6, 'every level must be reached at the full depth');
    assert.deepEqual(walk(root, -1), [], 'a negative depth reads nothing');
    assert.deepEqual(walk(join(root, 'nothing-here'), 8), [], 'a folder that is not there reads as nothing, not a crash');
    assert.deepEqual(walk(null, 8), []);
    // a default depth still reaches the bottom of an ordinary tree
    assert.equal(walk(root).length, 6);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the manifest is what a stranger needs to see before trusting an answer', () => {
  const c = fromDocs(Array.from({ length: 40 }, (_, i) => ({ id: `d${i}.txt`, text: body(i) })));
  const m = manifest(c);
  assert.equal(m.docs, 40);
  assert.equal(m.sha, c.sha);
  assert.ok(m.bytes > 0);
  assert.equal(m.slices.length, N);
  assert.equal(m.slices.reduce((a, s) => a + s.docs, 0), 40);
  assert.equal(m.slices.reduce((a, s) => a + s.bytes, 0), m.bytes);
  for (const s of m.slices) { assert.ok(s.vertex >= 0 && s.vertex < N); assert.ok(s.docs >= 0); }
  assert.equal(manifest(null).docs, 0);
  assert.equal(manifest({}).unread, 0);
  assert.equal(manifest({ docs: [{ id: 'a', bytes: 'x' }], unread: [1, 2] }).unread, 2);
});

test('the ground reader answers for a document the corpus holds, and null for one it does not', () => {
  const c = fromDocs([{ id: 'a.txt', text: 'the heron stood' }, { id: 'b.txt', text: 'the badger left' }]);
  const r = reader(c);
  assert.equal(r('a.txt'), 'the heron stood');
  assert.equal(r('b.txt'), 'the badger left');
  assert.equal(r('c.txt'), null, 'a document the corpus does not hold must read as null, not as something else');
  assert.equal(r(''), null);
  assert.equal(r(null), null);
  assert.equal(r(undefined), null);
  assert.equal(reader(null)('a.txt'), null);
  assert.equal(reader({ docs: 'x' })('a.txt'), null);
});

test('the declared limits are the declared ones', () => {
  assert.equal(MAX_BYTES, 8 * 1024 * 1024);
  assert.equal(MAX_DOCS, 20000);
  assert.ok(TEXT_EXT.includes('.txt'));
  assert.ok(TEXT_EXT.includes('.md'));
  assert.ok(!TEXT_EXT.includes('.png'));
  assert.ok(!TEXT_EXT.includes('.pdf'), 'a PDF needs docdec, and claiming to read one here would be a lie');
});

test('a file exactly AT the size limit is read; one byte over is named as over', () => {
  const root = mkRoot();
  try {
    // the limit is a real, lowerable one, so the boundary can be walked without writing eight megabytes
    writeFileSync(join(root, 'at.txt'), 'x'.repeat(1000));
    writeFileSync(join(root, 'over.txt'), 'x'.repeat(1001));
    const c = load(root, { bytes: 1000 });
    assert.deepEqual(c.docs.map((d) => d.id), ['at.txt'], 'a file exactly at the limit must be read: the rule is "over"');
    const why = (c.unread.find((u) => u.id === 'over.txt') || {}).why || '';
    assert.match(why, /is over the/, `the oversized file must be named: "${why}"`);
    assert.match(why, /0\.001 MB limit/, 'the reason must quote the limit that was actually applied');
    // and a limit that is not a limit falls back to the file's own
    assert.equal(load(root, { bytes: 0 }).docs.length, 2);
    assert.equal(load(root, { bytes: -5 }).docs.length, 2);
    assert.equal(load(root, 'x').docs.length, 2);
    assert.equal(load(root).docs.length, 2);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the document limit stops AT itself, and the walk stops one past', () => {
  const root = mkRoot();
  try {
    for (let i = 0; i < 10; i++) writeFileSync(join(root, `d${i}.txt`), body(i));
    assert.equal(load(root).docs.length, 10);
    // load stops AT the limit: three documents means three, not four
    assert.equal(load(root, { docs: 3 }).docs.length, 3, 'the document limit must stop at itself, not one past it');
    assert.equal(load(root, { docs: 1 }).docs.length, 1);
    assert.equal(load(root, { docs: 20 }).docs.length, 10);
    // the walk stops one PAST its cap, so load always has one more than it needs to decide
    assert.equal(walk(root, 8, 3).length, 4, 'the walk must stop one past its cap');
    assert.equal(walk(root, 8, 1).length, 2);
    assert.equal(walk(root, 8, 0).length, 10, 'a cap of zero is not a cap');
    assert.equal(walk(root, 8, 'x').length, 10);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('capOf is the one place a limit is decided', () => {
  assert.equal(capOf(5, 99), 5);
  assert.equal(capOf(1, 99), 1);
  assert.equal(capOf(0, 99), 99);
  assert.equal(capOf(-1, 99), 99);
  assert.equal(capOf(1.5, 99), 99);
  assert.equal(capOf(NaN, 99), 99);
  assert.equal(capOf('5', 99), 99);
  assert.equal(capOf(null, 99), 99);
  assert.equal(capOf(undefined, 99), 99);
});
