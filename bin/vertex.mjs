#!/usr/bin/env node
// bin/vertex.mjs — ONE VERTEX ORGAN, as its own operating-system process. It loads its own slice of the corpus, indexes it
// through its own three reading axes, and answers two things over the wire: a RANK (its field read and what it would say) and
// a FORWARD (a packet for another vertex, handed one hop along the dimension-ordered route).
//   node bin/vertex.mjs <0..7> --corpus <folder> [--hosts "0=10.0.0.2,1=10.0.0.3,..."] [--self <lan ip>]
// It holds its slice in its own address space. Nothing outside this process can read it; the ninth seat sees only what this
// process chooses to put on the wire, which is the field vector and, if asked, one quoted passage.
import { load, slices } from '../src/corpus.mjs';
import { indexOrgan, askOrgan } from '../src/organ.mjs';
import { axesOf, bitsOf, label, addr } from '../src/addr.mjs';
import { serve, forward, hostsOf, PORT0, nextHop } from '../src/wire.mjs';
import { loadDict, dictionaryLoaded } from '../src/coding.mjs';

await loadDict();
const argv = process.argv.slice(2);
const flag = (k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const at = Number.parseInt(argv[0], 10);
if (!Number.isInteger(at) || at < 0 || at > 7) { console.error('usage: node bin/vertex.mjs <0..7> --corpus <folder> [--hosts ...] [--self <ip>]'); process.exit(2); }
const dir = flag('--corpus', '');
const hosts = hostsOf(flag('--hosts', null), flag('--self', '127.0.0.1'));

const corpus = load(dir);
const mine = slices(corpus)[at];
const index = indexOrgan(corpus.docs, bitsOf(at), new Set(mine.map((d) => d.id)));
let served = 0, forwarded = 0;

const handle = async (msg) => {
  const m = msg && typeof msg === 'object' ? msg : {};
  if (m.kind === 'hello') return { ok: true, at, addr: addr(at), label: label(at), pid: process.pid, docs: mine.length, passages: index.n, axes: axesOf(at) };
  if (m.kind === 'rank') { served++; const r = askOrgan(index, String(m.question || '')); return { ok: true, at, field: r.field, out: r.out, pid: process.pid }; }
  if (m.kind === 'packet') {
    if (Number(m.to) === at) { served++; const r = askOrgan(index, String((m.body && m.body.question) || '')); return { ok: true, arrived: at, hops: Number(m.hop) || 0, via: m.via || [], field: r.field, out: r.out, pid: process.pid }; }
    forwarded++;
    const nx = nextHop(at, Number(m.to));
    const r = await forward(at, m, hosts);
    return r.ok ? { ...r.reply, _relay: [...((r.reply && r.reply._relay) || []), `${addr(at)}->${addr(nx)}`] } : { ok: false, why: r.why, at };
  }
  if (m.kind === 'stats') return { ok: true, at, pid: process.pid, served, forwarded, passages: index.n, docs: mine.length };
  return { ok: false, why: `vertex ${at} does not understand ${String(m.kind)}` };
};

const server = await serve(PORT0 + at, handle);
if (server === null) { console.error(`vertex ${at}: port ${PORT0 + at} is taken`); process.exit(3); }
console.log(`vertex ${addr(at)} ${label(at)} · pid ${process.pid} · port ${PORT0 + at} · ${mine.length} docs, ${index.n} passages`);
process.on('SIGINT', () => { server.close(); process.exit(0); });
process.on('SIGTERM', () => { server.close(); process.exit(0); });
