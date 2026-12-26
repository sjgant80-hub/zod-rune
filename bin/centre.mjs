#!/usr/bin/env node
// bin/centre.mjs — THE NINTH SEAT, as its own operating-system process. It sits at (1/2, 1/2, 1/2), on no corner. It holds no
// slice and indexes nothing: it cannot read any organ's memory, and it learns of the eight only what arrives on the wire.
//   node bin/centre.mjs --corpus <folder> [--hosts ...] [--self <ip>] [--routed]
// What it does hold is the GROUND: the source documents themselves, so that after it seals a verdict it can go back down and
// re-find the quote on disk. That is the fourth power, and it is why the centre reads the floor and not the organs.
// --routed asks the eight through the cube's own dimension-ordered routing (every packet hops) instead of dialling each
// neighbour, which exercises the real protocol and reports the hop counts.
import { load, reader as groundReader } from '../src/corpus.mjs';
import { freshWatcher, observeField, surface, select, abstain, returnToGround, prideCheck, VERDICT, MODE } from '../src/field.mjs';
import { judge, RULING } from '../src/dualmap.mjs';
import { witness } from '../src/receipt.mjs';
import { label, N, addr } from '../src/addr.mjs';
import { serve, sendTo, packet, hostsOf, PORT0, CENTRE_PORT } from '../src/wire.mjs';
import { terms } from '../vendor/weave/recall.mjs';
import { REFUSAL } from '../src/organ.mjs';
import { loadDict, dictionaryLoaded } from '../src/coding.mjs';

await loadDict();
const argv = process.argv.slice(2);
const flag = (k, d) => { const i = argv.indexOf(k); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const dir = flag('--corpus', '');
const routed = argv.includes('--routed');
const hosts = hostsOf(flag('--hosts', null), flag('--self', '127.0.0.1'));
const corpus = load(dir);
const ground = groundReader(corpus);
let watcher = freshWatcher();
let asked = 0;

/** askTheEight(question) → the eight field reads and outputs, off the wire. In --routed mode each request is a packet
 *  addressed to a vertex and entered at vertex 0, so non-neighbours are reached by real hops through the cube. */
async function askTheEight(question) {
  const jobs = Array.from({ length: N }, (_, a) => (routed
    ? sendTo(hosts[0], PORT0 + 0, packet(0, a, { question }))
    : sendTo(hosts[a], PORT0 + a, { kind: 'rank', question })));
  const res = await Promise.all(jobs);
  const fields = [], outs = [], pids = [], hops = [], relay = [];
  for (let a = 0; a < N; a++) {
    const r = res[a];
    const ok = r && r.ok === true && r.reply && r.reply.ok === true;
    fields.push(ok ? r.reply.field : { h: 1, margin: 0, mass: 0, coverage: 0, reach: 0 });
    outs.push(ok ? r.reply.out : { refused: true, quote: '', source: '', at: -1, answer: REFUSAL });
    pids.push(ok ? r.reply.pid : null);
    hops.push(ok && Number.isInteger(r.reply.hops) ? r.reply.hops : 0);
    relay.push(ok && Array.isArray(r.reply._relay) ? r.reply._relay.join(' ') : '');
  }
  return { fields, outs, pids, hops, relay, down: pids.filter((p) => p === null).length };
}

/** presenceOf(question) → the share of the question's words the corpus holds anywhere. The centre may read the ground, so it
 *  measures this itself rather than believing an organ about it. */
function presenceOf(question) {
  const qs = new Set(terms(String(question)));
  if (qs.size === 0) return 0;
  const hay = corpus.docs.map((d) => d.text).join('\n').toLowerCase();
  let hit = 0;
  for (const w of qs) if (hay.includes(w)) hit++;
  return hit / qs.size;
}

/** answer(question, opts) → one whole turn, across the wire. */
async function answer(question, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const q = String(question || '').trim();
  const cube = await askTheEight(q);
  watcher = observeField(watcher, cube.fields);
  const sur = surface(watcher, cube.fields);
  const ab = abstain(sur, cube.outs);
  const sel = ab.nul ? { at: -1, mode: sur.grad < 0.25 ? MODE.COAST : MODE.ACT, score: 0, scores: [] } : select(sur, cube.outs);
  const at = sel.at;
  const spoke = !ab.nul && at >= 0 && cube.outs[at] && cube.outs[at].refused === false ? cube.outs[at] : null;
  const groundText = spoke === null ? '' : ground(spoke.doc);
  const ruling = judge({
    coverage: spoke === null ? 0 : sur.v[at].coverage, h: spoke === null ? 1 : sur.v[at].h,
    margin: spoke === null ? 0 : sur.v[at].margin, slicePresence: presenceOf(q), z: spoke === null ? 0 : sur.z[at],
    willSeal: true, willExport: o.willExport === true, groundReadable: spoke === null ? true : typeof groundText === 'string',
  });
  let verdict = VERDICT.SPOKE;
  if (ab.nul || spoke === null) verdict = VERDICT.NULL;
  else if (ruling.ruling === RULING.BLOCK) verdict = VERDICT.NULL;
  else if (ruling.ruling === RULING.PENDING) verdict = VERDICT.PENDING;
  const gr = verdict === VERDICT.SPOKE ? returnToGround({ quote: spoke.quote, doc: spoke.doc, at: spoke.at }, ground) : { closed: true, why: 'nothing was claimed', at: -1 };
  if (verdict === VERDICT.SPOKE && gr.closed !== true) verdict = VERDICT.PRIDE;
  watcher = gr.closed === true
    ? { ...watcher, grounded: watcher.grounded + 1, [sel.mode === MODE.ACT ? 'acted' : 'coasted']: watcher[sel.mode === MODE.ACT ? 'acted' : 'coasted'] + 1 }
    : { ...watcher, open: watcher.open + 1 };
  const w = witness({ question: q || '(nothing was asked)', verdict, at, label: at >= 0 ? label(at) : '', mode: sel.mode,
    quote: verdict === VERDICT.SPOKE ? spoke.quote : '', source: verdict === VERDICT.SPOKE ? spoke.source : '',
    doc: verdict === VERDICT.SPOKE ? spoke.doc : '', at2: verdict === VERDICT.SPOKE ? spoke.at : -1,
    surface: sur, ruling, ground: gr, corpusSha: corpus.sha, confidence: verdict === VERDICT.SPOKE ? sur.v[at].coverage : 0 });
  const receipt = w.ok ? w.receipt : { format: 'zod-receipt/1', question: q, verdict: VERDICT.PENDING, ground: gr, record: null };
  receipt.says = verdict === VERDICT.SPOKE ? `"${spoke.quote}" — ${spoke.source}`
    : verdict === VERDICT.PENDING ? `PENDING: ${ruling.resolve}`
    : verdict === VERDICT.PRIDE ? `The seal could not be returned to ground: ${gr.why}. This answer is withheld.`
    : ab.why === 'seam' ? `${REFUSAL} (the reader cannot see this field: a real null)`
    : spoke === null ? REFUSAL
    : ruling.ruling === RULING.BLOCK ? `Withheld: ${ruling.at} — ${ruling.v.toFixed(2)} severity, well supported.` : REFUSAL;
  receipt.wire ={ pids: cube.pids, down: cube.down, routed, hops: cube.hops, relay: cube.relay, centrePid: process.pid };
  asked++;
  return receipt;
}

const handle = async (msg) => {
  const m = msg && typeof msg === 'object' ? msg : {};
  if (m.kind === 'hello') return { ok: true, seat: 'centre', pid: process.pid, corpus: corpus.sha, docs: corpus.docs.length, routed };
  if (m.kind === 'ask') return { ok: true, receipt: await answer(m.question, { willExport: m.willExport === true }) };
  if (m.kind === 'stats') return { ok: true, seat: 'centre', pid: process.pid, asked, watcher, pride: prideCheck(watcher) };
  return { ok: false, why: `the centre does not understand ${String(m.kind)}` };
};

const server = await serve(CENTRE_PORT, handle);
if (server === null) { console.error(`centre: port ${CENTRE_PORT} is taken`); process.exit(3); }
console.log(`centre (1/2,1/2,1/2) · pid ${process.pid} · port ${CENTRE_PORT} · corpus ${corpus.sha.slice(0, 12)} · ${corpus.docs.length} docs · ${routed ? 'routed' : 'direct'}`);
process.on('SIGINT', () => { server.close(); process.exit(0); });
process.on('SIGTERM', () => { server.close(); process.exit(0); });
