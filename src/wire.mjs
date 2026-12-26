// wire.mjs — THE REAL BODY, over real sockets. Eight vertex processes and a ninth, each its own operating-system process with
// its own address space, speaking only over TCP. No node can read another node's memory; it learns only what arrives on the
// wire. Eight threads pretending to be eight nodes would prove nothing about a distributed mind — threads share an address
// space and need no protocol at all, so a thread "cube" is a single program with eight functions in it.
//
// WHAT IS REAL HERE, stated exactly:
//   · nine separate processes, each with its own PID, started independently, able to die independently
//   · every message crosses a real TCP socket through the host's network stack
//   · the sockets bind to 0.0.0.0 and the nodes address each other by the host map, so a node on another machine is the same
//     code path with a different address in the map — nothing about the protocol changes
//   · a packet for a non-neighbour is NOT dialled directly. It is handed to a neighbour and FORWARDED, one axis at a time, in
//     the fixed axis order, which is what makes the routing deadlock-free. The hop count is carried and reported, so the
//     routing is observable rather than asserted.
//   · a node refuses a packet whose hop count exceeds the cube's diameter, so a malformed route dies instead of circulating
//
// Framing: a four-byte big-endian length, then that many bytes of JSON. Nothing is eval'd and no payload becomes code.
// Never throws: a socket error is an answer with `ok: false`.
import { createServer, connect } from 'node:net';
import { N, BITS, DIAMETER, AXES, route, neighbours, addr } from './addr.mjs';

export const PORT0 = 47800;                       // vertex a listens on PORT0 + a; the ninth seat on PORT0 + 8
export const CENTRE_PORT = PORT0 + N;
export const MAXFRAME = 16 * 1024 * 1024;

/** reasonOf(e) → whatever was thrown, in words. An Error carries its message; anything else — a string, a number, null — is
 *  reported as itself, because a node that fails silently is worse than one that fails loudly, and an Error with an empty
 *  message is exactly how a failure goes silent. */
export function reasonOf(e) {
  // the property read itself can throw: a hostile object may carry a getter, and reading it must not take the node down
  let m = '';
  try { m = e && typeof e === 'object' && typeof e.message === 'string' ? e.message : ''; } catch { m = ''; }
  if (m !== '') return m;
  try { return String(e) === '' ? 'no reason given' : String(e); } catch { return 'no reason given'; }
}
export const TIMEOUT = 20000;

/** hostsOf(spec) → the host map: nine addresses, one a node. `spec` may be a string "a=host,b=host" or an object; anything
 *  unnamed defaults to `fallback` (the LAN address of this machine, so packets go out through the real adapter). */
export function hostsOf(spec, fallback) {
  const base = typeof fallback === 'string' && fallback !== '' ? fallback : '127.0.0.1';
  const out = Array.from({ length: N + 1 }, () => base);
  const str = (x) => (typeof x === 'string' ? x.trim() : '');
  const put = (k, v) => { const i = k === 'centre' ? N : Number.parseInt(k, 10); if (Number.isInteger(i) && i >= 0 && i <= N && typeof v === 'string' && v !== '') out[i] = v; };
  if (typeof spec === 'string') for (const part of spec.split(',')) { const [k, v] = part.split('='); put(str(k), str(v)); }
  else if (spec && typeof spec === 'object') for (const [k, v] of Object.entries(spec)) put(String(k), v);
  return out;
}

/** frame(obj) → the bytes of one message. Never throws; an unserialisable object frames as an error message. */
export function frame(obj) {
  let json;
  try { json = JSON.stringify(obj); } catch { json = null; }
  // JSON.stringify answers with undefined — not with a string — for undefined, a function and a symbol. None of those is a
  // message, and Buffer.from would throw on all three.
  if (typeof json !== 'string') json = JSON.stringify({ ok: false, why: 'unserialisable' });
  const body = Buffer.from(json, 'utf8');
  const head = Buffer.alloc(4);
  head.writeUInt32BE(body.length, 0);
  return Buffer.concat([head, body]);
}

/** unframer(onMessage) → a function you feed chunks to; it calls onMessage(obj) for each complete frame. A frame larger than
 *  MAXFRAME, or a body that is not JSON, is reported as { ok: false } and the stream is abandoned. */
export function unframer(onMessage, onBad) {
  let buf = Buffer.alloc(0);
  return (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 4) return;
      const n = buf.readUInt32BE(0);
      if (n > MAXFRAME) { if (typeof onBad === 'function') onBad('frame too large'); buf = Buffer.alloc(0); return; }
      if (buf.length < 4 + n) return;
      const body = buf.subarray(4, 4 + n);
      buf = buf.subarray(4 + n);
      let obj = null;
      try { obj = JSON.parse(body.toString('utf8')); } catch { obj = null; }
      if (obj === null) { if (typeof onBad === 'function') onBad('not JSON'); return; }
      try { onMessage(obj); } catch { if (typeof onBad === 'function') onBad('handler failed'); }
    }
  };
}

/** sendTo(host, port, msg, timeout) → Promise<{ ok, reply } | { ok: false, why }>. One request, one reply, one socket.
 *  Never rejects. */
export function sendTo(host, port, msg, timeout) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done) { done = true; try { sock.destroy(); } catch {} resolve(r); } };
    const sock = connect({ host: String(host), port: Number(port) }, () => sock.write(frame(msg)));
    sock.setTimeout(Number.isInteger(timeout) ? timeout : TIMEOUT, () => finish({ ok: false, why: 'timed out' }));
    sock.on('error', (e) => finish({ ok: false, why: reasonOf(e) }));
    sock.on('data', unframer((obj) => finish({ ok: true, reply: obj }), (why) => finish({ ok: false, why })));
    sock.on('close', () => finish({ ok: false, why: 'closed with no reply' }));
  });
}

/** serve(port, handle) → Promise<server>. handle(msg) returns the reply (or a promise of it); it is never given the socket.
 *  Never rejects: a port that cannot be bound resolves to null. */
export function serve(port, handle) {
  return new Promise((resolve) => {
    const server = createServer((sock) => {
      sock.setTimeout(TIMEOUT, () => sock.destroy());
      sock.on('error', () => {});
      sock.on('data', unframer(async (msg) => {
        let reply;
        try { reply = await handle(msg); } catch (e) { reply = { ok: false, why: reasonOf(e) }; }
        try { sock.write(frame(reply === undefined ? { ok: false, why: 'no reply' } : reply)); } catch {}
      }, () => { try { sock.destroy(); } catch {} }));
    });
    server.on('error', () => resolve(null));
    server.listen(Number(port), '0.0.0.0', () => resolve(server));
  });
}

// ---------------- routed delivery: a packet HOPS, it is not dialled ----------------

/** packet(from, to, body) → a routed packet carrying its own dimension-ordered path and its hop count. */
export function packet(from, to, body) {
  const path = route(from, to);
  return { kind: 'packet', from, to, body, path: path.map(addr), hop: 0, maxHop: DIAMETER };
}

/** nextHop(at, to) → the neighbour a packet at vertex `at` must be handed to next, correcting the lowest disagreeing axis
 *  first. -1 when it has arrived, null when either end is not an address. This fixed axis order is why the routing cannot
 *  deadlock: every packet in the cube acquires channels in the same order, so the channel-dependency graph has no cycle. */
export function nextHop(at, to) {
  if (!Number.isInteger(at) || !Number.isInteger(to) || at < 0 || at >= N || to < 0 || to >= N) return null;
  if (at === to) return -1;
  // the axes in their declared order: that fixed order is what makes the routing deadlock-free, so it is the thing to walk
  for (const ax of AXES) if (((at >> ax.bit) & 1) !== ((to >> ax.bit) & 1)) return at ^ (1 << ax.bit);
  return -1;
}

/** forward(at, pkt, hosts, timeout) → hand a packet one hop along its dimension-ordered route, over a real socket.
 *  A packet that has used up the diameter is refused, not circulated. Never rejects. */
export async function forward(at, pkt, hosts, timeout) {
  const p = pkt && typeof pkt === 'object' ? pkt : {};
  const to = Number(p.to);
  const next = nextHop(at, to);
  if (next === null) return { ok: false, why: 'not an address' };
  if (next === -1) return { ok: false, why: 'already arrived' };
  if (Number(p.hop) >= Number(p.maxHop || DIAMETER)) return { ok: false, why: `refused: more than ${DIAMETER} hops` };
  const h = Array.isArray(hosts) ? hosts : hostsOf(null);
  return sendTo(h[next], PORT0 + next, { ...p, hop: Number(p.hop) + 1, via: [...(Array.isArray(p.via) ? p.via : []), addr(at)] }, timeout);
}

/** reachable(at) → the neighbours a vertex may talk to directly. Everything else must be forwarded. */
export const reachable = (at) => neighbours(at);

export default { PORT0, CENTRE_PORT, MAXFRAME, TIMEOUT, hostsOf, frame, unframer, sendTo, serve, packet, nextHop, forward, reachable };
