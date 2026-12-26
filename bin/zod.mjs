#!/usr/bin/env node
// bin/zod.mjs — the one command a stranger runs. It brings the organism up on their own machines, asks it questions about
// their own files, and writes the answer, its evidence and its receipt out as files they keep.
//
//   node bin/zod.mjs up    --corpus <folder> [--hosts "3=192.168.0.9"] [--self <this machine's lan ip>] [--routed]
//   node bin/zod.mjs ask   "<question>" [--export <folder>]
//   node bin/zod.mjs stats
//   node bin/zod.mjs down
//   node bin/zod.mjs node  <0..7> --corpus <folder> [--hosts ...]     (bring up ONE vertex, on another machine)
//
// `up` starts nine real processes on this machine and any vertex whose host is this machine; a vertex whose host in the map is
// another machine is left to that machine to start with `zod node <a>`, and `up` says so.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { sendTo, hostsOf, PORT0, CENTRE_PORT } from '../src/wire.mjs';
import { addr, label, N } from '../src/addr.mjs';
import { check } from '../src/receipt.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const argv = process.argv.slice(2);
const cmd = argv[0] || 'help';
const flag = (k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);

/** lanAddress() → this machine's own LAN address, so the nodes talk through the real network adapter rather than loopback:
 *  the same code path a node on another machine uses. Falls back to loopback when there is no LAN. */
function lanAddress() {
  for (const list of Object.values(networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) return n.address;
  return '127.0.0.1';
}

const self = flag('--self', lanAddress());
const hostSpec = flag('--hosts', null);
const hosts = hostsOf(hostSpec, self);
const mine = (h) => h === self || h === '127.0.0.1' || h === 'localhost' || h === '0.0.0.0';

async function up() {
  const dir = resolve(flag('--corpus', ''));
  if (!existsSync(dir)) { console.error(`no such folder: ${dir}`); process.exit(2); }
  const common = ['--corpus', dir, '--self', self].concat(hostSpec ? ['--hosts', hostSpec] : []);
  const kids = [];
  const elsewhere = [];
  for (let a = 0; a < N; a++) {
    if (!mine(hosts[a])) { elsewhere.push(a); continue; }
    kids.push(spawn(process.execPath, [join(here, 'vertex.mjs'), String(a), ...common], { stdio: 'inherit', detached: false }));
  }
  if (mine(hosts[N])) kids.push(spawn(process.execPath, [join(here, 'centre.mjs'), ...common, ...(has('--routed') ? ['--routed'] : [])], { stdio: 'inherit', detached: false }));
  console.log(`\nzod up · self ${self} · ${kids.length} processes here${elsewhere.length ? ` · vertices ${elsewhere.map(addr).join(', ')} are on other machines: run  node bin/zod.mjs node <a> --corpus <folder> --hosts "${hostSpec || ''}" --self <that machine's ip>  there` : ''}`);
  console.log('ask it:  node bin/zod.mjs ask "your question"      stop it: node bin/zod.mjs down\n');
  const stop = () => { for (const k of kids) { try { k.kill(); } catch {} } process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  await new Promise(() => {});
}

async function ask() {
  const q = argv.slice(1).filter((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--export').join(' ').trim();
  if (q === '') { console.error('ask what?  node bin/zod.mjs ask "your question"'); process.exit(2); }
  const exportTo = flag('--export', '');
  const r = await sendTo(hosts[N], CENTRE_PORT, { kind: 'ask', question: q, willExport: exportTo !== '' });
  if (!r.ok || !r.reply || r.reply.ok !== true) { console.error(`the ninth seat did not answer: ${r.why || (r.reply && r.reply.why) || 'unknown'}\nis it up?  node bin/zod.mjs up --corpus <folder>`); process.exit(1); }
  const rc = r.reply.receipt;
  console.log(`\n${rc.says}\n`);
  console.log(`verdict ${rc.verdict} · organ ${rc.organ.at >= 0 ? rc.organ.label : '(none)'} · the +1 ${rc.mode === 'act' ? 'intervened' : 'stayed transparent'}`);
  console.log(`field   dissent ${rc.field.D} · coherence ${rc.field.C} · gradient ${rc.field.grad} · ΔS ${rc.field.dS}`);
  console.log(`conscience ${rc.conscience.ruling}${rc.conscience.at ? ` on ${rc.conscience.at}` : ''} · ground ${rc.ground.closed ? 'closed ◯→●' : `OPEN — ${rc.ground.why}`}`);
  if (rc.wire) console.log(`wire    ${rc.wire.pids.filter(Boolean).length}/8 vertices answered${rc.wire.down ? `, ${rc.wire.down} down` : ''} · pids ${rc.wire.pids.join(',')} · centre ${rc.wire.centrePid}${rc.wire.routed ? ` · routed, hops ${rc.wire.hops.join('')}` : ''}`);
  console.log(`seal    ${rc.record ? rc.record.sha256 : '(unsealed)'}`);
  if (exportTo !== '') {
    const out = resolve(exportTo);
    mkdirSync(out, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    writeFileSync(join(out, `answer-${stamp}.txt`), `${q}\n\n${rc.says}\n\nsource: ${rc.answer.source || '(none)'}\nverdict: ${rc.verdict}\n`, 'utf8');
    writeFileSync(join(out, `evidence-${stamp}.txt`), rc.answer.quote ? `${rc.answer.quote}\n\n— ${rc.answer.source} (${rc.answer.doc}, character ${rc.answer.at})\n` : 'no passage was quoted\n', 'utf8');
    writeFileSync(join(out, `receipt-${stamp}.json`), JSON.stringify(rc, null, 2), 'utf8');
    console.log(`\nexported to ${out}: answer, evidence and receipt · the receipt re-derives (check() ${check(rc).ok ? 'ok' : check(rc).why})`);
  }
  console.log('');
}

async function stats() {
  const c = await sendTo(hosts[N], CENTRE_PORT, { kind: 'stats' });
  console.log('centre:', c.ok && c.reply ? JSON.stringify(c.reply) : `down (${c.why})`);
  for (let a = 0; a < N; a++) {
    const v = await sendTo(hosts[a], PORT0 + a, { kind: 'stats' });
    console.log(`${label(a)}:`, v.ok && v.reply ? JSON.stringify(v.reply) : `down (${v.why})`);
  }
}

async function down() {
  for (let a = 0; a < N; a++) await sendTo(hosts[a], PORT0 + a, { kind: 'bye' });
  await sendTo(hosts[N], CENTRE_PORT, { kind: 'bye' });
  console.log('asked every node to stop (a node started by `up` stops with its parent; stop that too)');
}

if (cmd === 'up') await up();
else if (cmd === 'ask') await ask();
else if (cmd === 'stats') await stats();
else if (cmd === 'down') await down();
else if (cmd === 'node') { const a = Number.parseInt(argv[1], 10); spawn(process.execPath, [join(here, 'vertex.mjs'), String(a), '--corpus', resolve(flag('--corpus', '')), '--self', self, ...(hostSpec ? ['--hosts', hostSpec] : [])], { stdio: 'inherit' }); }
else {
  console.log(`zod — a sovereign distributed mind you run on your own machines.

  node bin/zod.mjs up    --corpus <folder> [--hosts "3=192.168.0.9"] [--self <lan ip>] [--routed]
  node bin/zod.mjs ask   "<question>" [--export <folder>]
  node bin/zod.mjs node  <0..7> --corpus <folder> --hosts "..." --self <ip>     (one vertex, on another machine)
  node bin/zod.mjs stats
  node bin/zod.mjs down

Eight organs read your files through eight different readings; a ninth seat above them reads the field they are in, decides
which one speaks or that none should, seals the verdict, and goes back down to re-find the quote on disk.`);
}
