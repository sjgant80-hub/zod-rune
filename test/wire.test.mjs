// wire.test.mjs — THE REAL BODY'S PROTOCOL. Framing at its exact boundaries, routing one axis at a time, and two live
// processes talking over a real socket. Nothing here is mocked: `serve` and `sendTo` open ports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PORT0, CENTRE_PORT, MAXFRAME, TIMEOUT, hostsOf, frame, unframer, sendTo, serve, packet, nextHop, forward, reachable, reasonOf } from '../src/wire.mjs';
import { N, BITS, DIAMETER, addr } from '../src/addr.mjs';

// ───────────────────────── framing ─────────────────────────

test('a frame is a four-byte length and that many bytes of JSON', () => {
  const b = frame({ kind: 'hello' });
  assert.equal(b.readUInt32BE(0), b.length - 4);
  assert.deepEqual(JSON.parse(b.subarray(4).toString('utf8')), { kind: 'hello' });
  // something that cannot be serialised still frames, as an error rather than a crash
  const cyc = {}; cyc.self = cyc;
  const c = frame(cyc);
  assert.equal(JSON.parse(c.subarray(4).toString('utf8')).ok, false);
  // undefined, a function and a symbol all stringify to undefined, which is not a message and not a buffer
  for (const bad of [undefined, () => {}, Symbol('x')]) {
    const f = frame(bad);
    assert.ok(f.length >= 4, 'a thing that is not a message must still frame as a refusal');
    assert.equal(JSON.parse(f.subarray(4).toString('utf8')).ok, false);
  }
});

test('the unframer waits for a whole frame and never half-reads one', () => {
  const got = [];
  const feed = unframer((o) => got.push(o));
  const b = frame({ kind: 'rank', question: 'the heron stood in the water' });
  // THREE bytes of a four-byte header: not enough even to know the length
  feed(b.subarray(0, 3));
  assert.equal(got.length, 0, 'three bytes of a header must not be read as a frame');
  // the fourth byte completes the header but not the body
  feed(b.subarray(3, 4));
  assert.equal(got.length, 0, 'a header with no body must not be read as a frame');
  feed(b.subarray(4, b.length - 1));
  assert.equal(got.length, 0, 'a body one byte short must not be read as a frame');
  feed(b.subarray(b.length - 1));
  assert.equal(got.length, 1);
  assert.equal(got[0].question, 'the heron stood in the water');
  // a zero-length frame is a frame
  const zero = Buffer.alloc(4); zero.writeUInt32BE(0, 0);
  let bad = 0;
  const feed2 = unframer(() => {}, () => { bad++; });
  feed2(zero);
  assert.equal(bad, 1, 'an empty body is not JSON and must be reported');
});

test('two frames in one chunk both arrive, in order', () => {
  const got = [];
  const feed = unframer((o) => got.push(o));
  feed(Buffer.concat([frame({ n: 1 }), frame({ n: 2 }), frame({ n: 3 })]));
  assert.deepEqual(got.map((x) => x.n), [1, 2, 3]);
});

test('a frame that claims to be larger than the limit is refused at the limit, not above it', () => {
  assert.equal(MAXFRAME, 16 * 1024 * 1024);
  const claim = (n) => { const h = Buffer.alloc(4); h.writeUInt32BE(n, 0); return h; };
  // exactly the limit is allowed to proceed (it simply waits for a body that never comes)
  let bad = 0;
  const atLimit = unframer(() => {}, () => { bad++; });
  atLimit(claim(MAXFRAME));
  assert.equal(bad, 0, 'a frame exactly at the limit must be allowed: the rule is "larger than"');
  // one byte over is refused
  let over = 0;
  const past = unframer(() => {}, () => { over++; });
  past(claim(MAXFRAME + 1));
  assert.equal(over, 1, 'a frame one byte over the limit must be refused');
});

test('a body that is not JSON is reported and the stream is abandoned, never run', () => {
  let why = '';
  const feed = unframer(() => { throw new Error('a non-JSON body reached the handler'); }, (w) => { why = w; });
  const h = Buffer.alloc(4); h.writeUInt32BE(4, 0);
  feed(Buffer.concat([h, Buffer.from('notj')]));
  assert.equal(why, 'not JSON');
});

test('a handler that throws is reported, and does not take the socket down with it', () => {
  let why = '';
  const feed = unframer(() => { throw new Error('boom'); }, (w) => { why = w; });
  feed(frame({ kind: 'hello' }));
  assert.equal(why, 'handler failed', 'a throwing handler must be reported as such');
});

// ───────────────────────── the host map ─────────────────────────

test('the host map is nine addresses and every one of them can be named', () => {
  const base = '10.0.0.1';
  const h = hostsOf(null, base);
  assert.equal(h.length, N + 1);
  assert.ok(h.every((x) => x === base));
  // EVERY vertex, including the first and the last, and the centre by name
  for (let a = 0; a < N; a++) {
    const m = hostsOf(`${a}=10.1.1.${a}`, base);
    assert.equal(m[a], `10.1.1.${a}`, `vertex ${a} could not be given a host`);
    assert.equal(m[(a + 1) % N], base);
  }
  // the ninth seat is slot 8, and it answers to either name
  assert.equal(hostsOf('centre=10.2.2.2', base)[N], '10.2.2.2');
  assert.equal(hostsOf('8=10.2.2.2', base)[N], '10.2.2.2', 'slot 8 is the ninth seat and must be nameable');
  assert.deepEqual(hostsOf('8=10.2.2.2', base), hostsOf('centre=10.2.2.2', base), 'the two names for the ninth seat must mean the same slot');
  // and nothing past it exists: the cube has nine nodes and no tenth
  assert.deepEqual(hostsOf('9=1.2.3.4', base), hostsOf(null, base), 'there is no tenth node');
  assert.deepEqual(hostsOf('99=1.2.3.4', base), hostsOf(null, base));
  assert.deepEqual(hostsOf('-1=1.2.3.4', base), hostsOf(null, base));
  assert.deepEqual(hostsOf('nine=1.2.3.4', base), hostsOf(null, base));
  assert.deepEqual(hostsOf('3=', base), hostsOf(null, base), 'an empty address is not an address');
  // an object works the same way, and so does a mixture
  assert.equal(hostsOf({ 2: '1.2.3.4', centre: '5.6.7.8' }, base)[2], '1.2.3.4');
  assert.equal(hostsOf({ 2: '1.2.3.4', centre: '5.6.7.8' }, base)[N], '5.6.7.8');
  assert.equal(hostsOf('0=1.1.1.1,centre=2.2.2.2', base)[0], '1.1.1.1');
  // no fallback at all is loopback, never undefined
  assert.equal(hostsOf(null, null)[0], '127.0.0.1');
  assert.equal(hostsOf(null, '')[0], '127.0.0.1');
  assert.equal(hostsOf(7, base)[0], base);
});

// ───────────────────────── routing ─────────────────────────

test('nextHop corrects the lowest disagreeing axis and refuses anything off the cube', () => {
  assert.equal(nextHop(0, 0), -1, 'a packet that has arrived has no next hop');
  assert.equal(nextHop(7, 7), -1);
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const n = nextHop(a, b);
    if (a === b) { assert.equal(n, -1); continue; }
    // the hop is to a neighbour, and it is the LOWEST axis they disagree on
    assert.equal(Math.log2(a ^ n) % 1, 0, `${a}->${b} did not hop to a neighbour`);
    let lowest = -1;
    for (let i = 0; i < BITS; i++) if (((a >> i) & 1) !== ((b >> i) & 1)) { lowest = i; break; }
    assert.equal(n, a ^ (1 << lowest), `${a}->${b} corrected axis ${Math.log2(a ^ n)} before axis ${lowest}`);
  }
  // THE BOUNDARIES OF THE CUBE: vertex 8 is not a vertex, and neither is -1
  assert.equal(nextHop(8, 0), null, 'vertex 8 does not exist');
  assert.equal(nextHop(0, 8), null);
  assert.equal(nextHop(-1, 0), null);
  assert.equal(nextHop(0, -1), null);
  assert.equal(nextHop(7, 0) !== null, true, 'vertex 7 DOES exist');
  assert.equal(nextHop(0, 7) !== null, true);
  assert.equal(nextHop(1.5, 0), null);
  assert.equal(nextHop('0', 0), null);
  assert.equal(nextHop(null, null), null);
});

test('a packet carries its own dimension-ordered path and a hop budget of the cube\'s diameter', () => {
  const p = packet(0, 7, { question: 'x' });
  assert.equal(p.kind, 'packet');
  assert.equal(p.hop, 0);
  assert.equal(p.maxHop, DIAMETER);
  assert.deepEqual(p.path, ['000', '001', '011', '111']);
  assert.deepEqual(packet(5, 5, {}).path, [addr(5)]);
  assert.deepEqual(packet(0, 99, {}).path, []);
  assert.deepEqual(reachable(0).sort(), [1, 2, 4]);
  assert.deepEqual(reachable(7).sort(), [3, 5, 6]);
  assert.deepEqual(reachable(99), []);
});

test('forward refuses a packet it must not move: off the cube, already arrived, or out of budget', async () => {
  const hosts = hostsOf(null, '127.0.0.1');
  assert.equal((await forward(0, { to: 99, hop: 0, maxHop: 3 }, hosts)).why, 'not an address');
  assert.equal((await forward(99, { to: 0, hop: 0, maxHop: 3 }, hosts)).why, 'not an address');
  assert.equal((await forward(3, { to: 3, hop: 0, maxHop: 3 }, hosts)).why, 'already arrived');
  // the budget: spent exactly is refused, one below it is not
  const spent = await forward(0, { to: 7, hop: DIAMETER, maxHop: DIAMETER }, hosts, 300);
  assert.equal(spent.ok, false);
  assert.match(spent.why, /refused: more than/, 'a packet with its budget exactly spent must be refused');
  const nearly = await forward(0, { to: 7, hop: DIAMETER - 1, maxHop: DIAMETER }, hosts, 300);
  assert.notEqual(nearly.why, `refused: more than ${DIAMETER} hops`, 'a packet with one hop left must be allowed to use it');
  // a missing budget falls back to the cube's diameter rather than running for ever
  const noBudget = await forward(0, { to: 7, hop: DIAMETER }, hosts, 300);
  assert.equal(noBudget.ok, false);
  assert.match(noBudget.why, /refused: more than/);
  assert.equal((await forward(0, null, hosts)).ok, false);
});

// ───────────────────────── real sockets ─────────────────────────

test('two processes talk over a real socket, and a server that cannot bind says so', async () => {
  const port = PORT0 + 900;
  const seen = [];
  const server = await serve(port, (msg) => { seen.push(msg); return { ok: true, saw: msg.kind, pid: process.pid }; });
  assert.notEqual(server, null, 'the test port could not be bound');
  try {
    const r = await sendTo('127.0.0.1', port, { kind: 'hello' }, 4000);
    assert.equal(r.ok, true, r.why);
    assert.equal(r.reply.ok, true);
    assert.equal(r.reply.saw, 'hello');
    assert.equal(seen.length, 1);
    // THE HANDLER IS NEVER GIVEN THE SOCKET: it only ever sees the message
    assert.deepEqual(Object.keys(seen[0]), ['kind']);
    // a second server on the same port is refused rather than silently sharing it
    assert.equal(await serve(port, () => ({})), null, 'two servers bound the same port');
    // a handler that returns nothing still answers, rather than hanging the caller
    const quiet = await serve(port + 1, () => undefined);
    const q = await sendTo('127.0.0.1', port + 1, { kind: 'hello' }, 4000);
    assert.equal(q.ok, true);
    assert.equal(q.reply.ok, false);
    assert.equal(q.reply.why, 'no reply');
    quiet.close();
    // a handler that throws answers with the reason, rather than dropping the connection
    const angry = await serve(port + 2, () => { throw new Error('organ is down'); });
    const a = await sendTo('127.0.0.1', port + 2, { kind: 'hello' }, 4000);
    assert.equal(a.ok, true);
    assert.equal(a.reply.ok, false);
    assert.match(a.reply.why, /organ is down/);
    angry.close();
  } finally { server.close(); }
});

test('a node that is not there is a refusal, not a hang', async () => {
  const r = await sendTo('127.0.0.1', PORT0 + 950, { kind: 'hello' }, 2000);
  assert.equal(r.ok, false);
  assert.ok(r.why.length > 0, 'a dead node must say why');
  // and a port on no machine times out rather than waiting for ever
  const t = await sendTo('192.0.2.1', PORT0, { kind: 'hello' }, 1200);   // TEST-NET-1, routed nowhere
  assert.equal(t.ok, false);
});

test('a packet really HOPS across three live processes rather than being dialled', async () => {
  // stand up vertices 0, 1, 3 and 7 on their real ports and route 000 → 111 through them
  const hosts = hostsOf(null, '127.0.0.1');
  const relay = [];
  const up = [];
  for (const a of [0, 1, 3]) {
    up.push(await serve(PORT0 + a, async (m) => {
      if (m.kind !== 'packet') return { ok: false, why: 'only packets here' };
      if (Number(m.to) === a) return { ok: true, arrived: a, hops: m.hop, pid: process.pid };
      relay.push(`${addr(a)}->${addr(nextHop(a, Number(m.to)))}`);
      const r = await forward(a, m, hosts, 4000);
      return r.ok ? r.reply : { ok: false, why: r.why };
    }));
  }
  up.push(await serve(PORT0 + 7, (m) => ({ ok: true, arrived: 7, hops: m.hop, pid: process.pid })));
  try {
    assert.ok(up.every((s) => s !== null), 'the vertex ports could not be bound');
    const r = await sendTo('127.0.0.1', PORT0, packet(0, 7, { question: 'x' }), 8000);
    assert.equal(r.ok, true, r.why);
    assert.equal(r.reply.ok, true, r.reply && r.reply.why);
    assert.equal(r.reply.arrived, 7, 'the packet did not arrive at the vertex it was addressed to');
    assert.equal(r.reply.hops, 3, `the packet arrived in ${r.reply.hops} hops: it was dialled, not routed`);
    assert.deepEqual(relay, ['000->001', '001->011', '011->111'], 'the packet did not correct one axis at a time, in order');
  } finally { for (const s of up) if (s) s.close(); }
});

test('the ports are the ones the body uses', () => {
  assert.equal(PORT0, 47800);
  assert.equal(CENTRE_PORT, PORT0 + N);
  assert.equal(TIMEOUT, 20000);
});

test('whatever a node throws comes back as words — a silent failure is worse than a loud one', () => {
  assert.equal(reasonOf(new Error('the organ is down')), 'the organ is down');
  assert.equal(reasonOf(new Error('')), 'Error', 'an Error with an empty message must not come back as nothing');
  assert.equal(reasonOf('a bare string'), 'a bare string', 'a thrown string must come back as itself');
  assert.equal(reasonOf(404), '404');
  assert.equal(reasonOf(null), 'null');
  assert.equal(reasonOf(undefined), 'undefined');
  assert.equal(reasonOf({ message: '' }), '[object Object]');
  assert.equal(reasonOf({ message: 'from a plain object' }), 'from a plain object');
  assert.equal(reasonOf({ message: 7 }), '[object Object]', 'a message that is not words is not a message');
  // something that cannot even be turned into a string still answers
  const hostile = { get message() { throw new Error('nope'); } };
  assert.equal(typeof reasonOf(hostile), 'string');
  const unstringable = Object.create(null);
  assert.equal(typeof reasonOf(unstringable), 'string');
  assert.ok(reasonOf(unstringable).length > 0);
});

test('a node that throws something that is not an Error still answers with a reason', async () => {
  const port = PORT0 + 960;
  const thrower = await serve(port, () => { throw 'the corpus is gone'; });
  try {
    const r = await sendTo('127.0.0.1', port, { kind: 'hello' }, 4000);
    assert.equal(r.ok, true);
    assert.equal(r.reply.ok, false);
    assert.equal(r.reply.why, 'the corpus is gone', 'a thrown string must reach the caller as itself');
  } finally { thrower.close(); }
  const blank = await serve(port + 1, () => { throw new Error(''); });
  try {
    const r = await sendTo('127.0.0.1', port + 1, { kind: 'hello' }, 4000);
    assert.equal(r.reply.ok, false);
    assert.ok(r.reply.why.length > 0, 'a blank Error must not come back as a blank reason');
  } finally { blank.close(); }
});
