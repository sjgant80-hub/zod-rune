// run-wire.mjs — THE ORGANISM ON REAL PROCESSES. It starts nine operating-system processes — eight vertices and the ninth seat
// — waits for them to come up, asks the cube questions over real TCP sockets, and reports what each process is and what hopped
// where. Then it stops them. The point is that nothing here shares an address space: the ninth seat learns of the eight only
// from bytes that crossed a socket.
//   node scripts/run-wire.mjs [--corpus <folder>] [--routed]
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { sendTo, hostsOf, PORT0, CENTRE_PORT } from '../src/wire.mjs';
import { addr, label, N } from '../src/addr.mjs';

const here = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const flag = (k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const routed = argv.includes('--routed');
const dir = join(here, flag('--corpus', 'data/demo-corpus'));
const lan = (() => { for (const l of Object.values(networkInterfaces())) for (const n of l || []) if (n.family === 'IPv4' && !n.internal) return n.address; return '127.0.0.1'; })();
const hosts = hostsOf(null, lan);
console.log(`binding to this machine's LAN address ${lan}, not loopback: every packet below goes out through the real network\nadapter, exactly as it would to a second machine. A vertex moves to another machine by changing one entry in the host map.\n`);

const kids = [];
for (let a = 0; a < N; a++) kids.push(spawn(process.execPath, ['--max-old-space-size=1400', join(here, 'bin/vertex.mjs'), String(a), '--corpus', dir, '--self', lan], { stdio: ['ignore', 'inherit', 'inherit'] }));
kids.push(spawn(process.execPath, ['--max-old-space-size=1400', join(here, 'bin/centre.mjs'), '--corpus', dir, '--self', lan, ...(routed ? ['--routed'] : [])], { stdio: ['ignore', 'inherit', 'inherit'] }));
const stop = () => { for (const k of kids) { try { k.kill(); } catch {} } };
process.on('exit', stop); process.on('SIGINT', () => { stop(); process.exit(1); });

/** wait until every node answers hello, or give up */
async function waitUp(ms) {
  const until = Date.now() + ms;
  for (;;) {
    const hi = [];
    for (let a = 0; a < N; a++) hi.push(await sendTo(hosts[a], PORT0 + a, { kind: 'hello' }, 3000));
    const c = await sendTo(hosts[N], CENTRE_PORT, { kind: 'hello' }, 3000);
    const upN = hi.filter((r) => r.ok && r.reply && r.reply.ok).length;
    if (upN === N && c.ok && c.reply && c.reply.ok) return { hi, c };
    if (Date.now() > until) return { hi, c, timedOut: true, upN };
    await new Promise((r) => setTimeout(r, 2000));
  }
}

console.log('\nbringing nine processes up...\n');
const up = await waitUp(300000);
if (up.timedOut) { console.error(`only ${up.upN}/8 vertices came up`); stop(); process.exit(1); }
console.log('\n═══ NINE PROCESSES, NINE PIDS ═══');
const pids = [];
for (let a = 0; a < N; a++) { const r = up.hi[a].reply; pids.push(r.pid); console.log(`  vertex ${r.addr} ${String(r.label.split(' ')[1]).padEnd(32)} pid ${String(r.pid).padStart(7)} · port ${PORT0 + a} · ${r.docs} docs at home, ${r.passages} passages`); }
console.log(`  centre (1/2,1/2,1/2)${' '.repeat(29)} pid ${String(up.c.reply.pid).padStart(7)} · port ${CENTRE_PORT} · corpus ${up.c.reply.corpus.slice(0, 12)} · ${up.c.reply.docs} docs`);
console.log(`  distinct pids: ${new Set([...pids, up.c.reply.pid]).size} of 9 · this process: ${process.pid}`);

// two questions these documents really answer, and one built from words that appear in none of them
const questions = [
  'exeter extraordinary flap indian joining leather',
  'additional altered clause expressed heightening insertion',
  'zarf quillon vimineous psithurism nyctinasty',
];
const receipts = [];
console.log('\n═══ ASKING THE CUBE OVER THE WIRE ═══');
for (const q of questions) {
  const r = await sendTo(hosts[N], CENTRE_PORT, { kind: 'ask', question: q }, 120000);
  if (!r.ok || !r.reply || !r.reply.ok) { console.log(`  "${q}" → no answer: ${r.why || (r.reply && r.reply.why)}`); continue; }
  const rc = r.reply.receipt;
  receipts.push(rc);
  console.log(`\n  Q: ${q}`);
  console.log(`     ${String(rc.says).slice(0, 150)}${String(rc.says).length > 150 ? '…' : ''}`);
  console.log(`     verdict ${rc.verdict} · organ ${rc.organ.at >= 0 ? rc.organ.label : '(none)'} · +1 ${rc.mode === 'act' ? 'intervened' : 'stayed transparent'} · ground ${rc.ground.closed ? 'closed ◯→●' : 'OPEN: ' + rc.ground.why}`);
  console.log(`     field  dissent ${rc.field.D} · coherence ${rc.field.C} · gradient ${rc.field.grad} · ΔS ${rc.field.dS}`);
  console.log(`     wire   ${rc.wire.pids.filter(Boolean).length}/8 answered from pids ${rc.wire.pids.join(',')}${routed ? ` · routed, hops ${rc.wire.hops.join('')}` : ''}`);
  console.log(`     seal   ${rc.record ? rc.record.sha256 : '(unsealed)'}`);
}

// prove the cube really routes: ask vertex 0 for a packet addressed to 111, which is three hops away and NOT a neighbour
console.log('\n═══ DIMENSION-ORDERED ROUTING, OVER SOCKETS ═══');
const routing = [];
for (const to of [1, 3, 7]) {
  const pkt = { kind: 'packet', from: 0, to, body: { question: 'the ship came into the harbour at dawn' }, path: [], hop: 0, maxHop: 3 };
  const r = await sendTo(hosts[0], PORT0, pkt, 120000);
  const ok = r.ok && r.reply && r.reply.ok;
  routing.push({ to: addr(to), distance: (to.toString(2).match(/1/g) || []).length, arrived: !!(ok && r.reply.arrived === to), hops: ok ? r.reply.hops : -1, relay: ok ? (r.reply._relay || []).join(' ') : '', pid: ok ? r.reply.pid : null });
  console.log(`  packet 000 → ${addr(to)} : ${ok ? `arrived at ${addr(r.reply.arrived)} in ${r.reply.hops} hop(s), relay ${(r.reply._relay || []).join(' ')} , answered by pid ${r.reply.pid}` : `refused (${r.why || (r.reply && r.reply.why)})`}`);
}
// and a packet with its hop budget already spent must be refused, not circulated
const over = { kind: 'packet', from: 0, to: 7, body: { question: 'x' }, path: [], hop: 3, maxHop: 3 };
const o = await sendTo(hosts[0], PORT0, over, 20000);
const overBudgetRefused = !!(o.ok && o.reply && o.reply.ok === false);
console.log(`  packet with its hop budget spent : ${overBudgetRefused ? `refused — "${o.reply.why}"` : 'NOT refused (a malformed route could circulate)'}`);

const stats = [];
for (let a = 0; a < N; a++) { const s = await sendTo(hosts[a], PORT0 + a, { kind: 'stats' }); if (s.ok && s.reply) stats.push(s.reply); }
const cs = await sendTo(hosts[N], CENTRE_PORT, { kind: 'stats' });
console.log('\n═══ WHAT EACH PROCESS DID ═══');
for (const s of stats) console.log(`  vertex ${addr(s.at)} pid ${s.pid}: served ${s.served}, forwarded ${s.forwarded}`);
if (cs.ok && cs.reply) console.log(`  centre pid ${cs.reply.pid}: asked ${cs.reply.asked} · circuits closed ${cs.reply.watcher.grounded}, open ${cs.reply.watcher.open} · pride ${cs.reply.pride.pride}`);

writeFileSync(join(here, 'data/WIRE-RUN.json'), JSON.stringify({ ran: new Date().toISOString(), lan, routed, corpus: dir, routing, overBudgetRefused, pids: [...pids, up.c.reply.pid], distinctPids: new Set([...pids, up.c.reply.pid]).size, hello: up.hi.map((r) => r.reply), centre: up.c.reply, receipts, vertexStats: stats, centreStats: cs.reply || null }, null, 2), 'utf8');
console.log('\nwritten: data/WIRE-RUN.json');
stop();
process.exit(0);
