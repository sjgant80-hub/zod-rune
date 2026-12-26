// fetch-corpus.mjs — fetch the EXACT corpus the sealed test was run on, so a stranger can re-run it.
// The ids and each document's content hash are in data/SEALED-TEST.json and data/corpus-manifest.json; this fetches each id
// from Project Gutenberg, trims it the way the seal says, and checks every hash. A document whose hash does not match is
// reported, not quietly accepted.
//   node scripts/fetch-corpus.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = fileURLToPath(new URL('../', import.meta.url));
const out = join(here, 'data/corpus');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const manifest = JSON.parse(readFileSync(join(here, 'data/corpus-manifest.json'), 'utf8'));
mkdirSync(out, { recursive: true });

let got = 0, already = 0, wrong = 0, missing = 0;
for (const d of manifest) {
  const path = join(out, d.id);
  if (existsSync(path) && sha(readFileSync(path, 'utf8')) === d.sha) { already++; continue; }
  let text = null;
  for (const url of [`https://www.gutenberg.org/cache/epub/${d.pg}/pg${d.pg}.txt`, `https://www.gutenberg.org/files/${d.pg}/${d.pg}-0.txt`]) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'zod-corpus-builder/1' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) continue;
      text = await r.text();
      break;
    } catch { /* try the next address */ }
  }
  if (text === null) { console.log(`  ${d.id}: could not be fetched`); missing++; continue; }
  // trimmed exactly as the seal says: everything up to and including the *** START OF *** line, and from *** END OF ***
  const s = text.indexOf('*** START OF'), e = text.lastIndexOf('*** END OF');
  if (s >= 0) text = text.slice(text.indexOf('\n', s) + 1);
  if (e > 0) text = text.slice(0, text.lastIndexOf('*** END OF'));
  text = text.replace(/\r\n/g, '\n').trim();
  if (sha(text) !== d.sha) { console.log(`  ${d.id}: fetched, but its hash is ${sha(text).slice(0, 12)} and the seal says ${d.sha.slice(0, 12)}`); wrong++; continue; }
  writeFileSync(path, text, 'utf8');
  got++;
  if ((got + already) % 10 === 0) process.stdout.write(`  ${got + already}/${manifest.length}\r`);
}
console.log(`\n${got} fetched, ${already} already here and matching, ${wrong} with the wrong hash, ${missing} unavailable.`);
console.log(wrong + missing === 0 ? 'The corpus matches the seal. node scripts/run-sealed.mjs will re-run the measured test.' : 'The corpus does NOT match the seal: the run would not be the measured one.');
