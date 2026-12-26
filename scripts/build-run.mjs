// build-run.mjs — gathers the four recorded runs into the one `run` object the claims read, and prints the verdicts.
//   node scripts/build-run.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdicts, receipts } from '../src/claims.mjs';

const here = fileURLToPath(new URL('../', import.meta.url));
const read = (p) => (existsSync(join(here, p)) ? JSON.parse(readFileSync(join(here, p), 'utf8')) : null);
const run = { sealed: read('data/RESULT.json'), wire: read('data/WIRE-RUN.json'), organs: read('data/ORGANS.json'), cost: read('data/COST.json'), scaling: read('data/SCALING.json'), fold: read('data/FOLD.json'), prereg: read('data/PREREG-FOLD.json') };
writeFileSync(join(here, 'data/run.json'), JSON.stringify(run), 'utf8');
const v = verdicts(run);
const pass = v.filter((x) => x.pass === true).length, fail = v.filter((x) => x.pass === false).length, pend = v.filter((x) => x.pass === null).length;
console.log(`THE BARS — ${pass} met, ${fail} MISSED, ${pend} pending\n`);
for (const x of v) console.log(`${x.pass === true ? '  ✓' : x.pass === false ? '  ✗' : '  ·'} ${x.id} ${x.name}\n      ${x.result}`);
console.log(`\nreceipts for the page: ${JSON.stringify(receipts(run))}`);
console.log(`\nwritten: data/run.json`);
