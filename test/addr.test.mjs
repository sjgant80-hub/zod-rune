// addr.test.mjs — the body's addressing. Every invariant the cube's claim rests on, and total behaviour on hostile input.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N, BITS, DIAMETER, AXES, addr, parse, bit, neighbours, adjacent, distance, route, hops, sync, synced, axesOf, bitsOf, label, sub, depth, ladder } from '../src/addr.mjs';

test('eight vertices, three bits, diameter three', () => {
  assert.equal(N, 8); assert.equal(BITS, 3); assert.equal(DIAMETER, 3); assert.equal(AXES.length, 3);
});

test('addr and parse round-trip every vertex, and refuse anything else', () => {
  for (let a = 0; a < N; a++) { assert.equal(parse(addr(a)), a); assert.match(addr(a), /^[01]{3}$/); }
  for (const bad of [-1, 8, 1.5, '000', null, undefined, NaN, {}]) assert.equal(addr(bad), null);
  for (const bad of ['', '0', '0000', '002', 0, null, undefined, {}]) assert.equal(parse(bad), null);
});

test('bit reads each axis and refuses out of range', () => {
  assert.equal(bit(5, 0), 1); assert.equal(bit(5, 1), 0); assert.equal(bit(5, 2), 1);
  for (const bad of [-1, 3, 1.5, null, 'x']) assert.equal(bit(5, bad), null);
  assert.equal(bit(99, 0), null);
});

test('every vertex has exactly three neighbours, each one bit flip away, and the relation is symmetric', () => {
  for (let a = 0; a < N; a++) {
    const ns = neighbours(a);
    assert.equal(ns.length, 3);
    assert.equal(new Set(ns).size, 3);
    for (const b of ns) { assert.ok(adjacent(a, b)); assert.equal(distance(a, b), 1); assert.ok(neighbours(b).includes(a)); }
    assert.ok(!ns.includes(a));
  }
  assert.deepEqual(neighbours(99), []);
  assert.deepEqual(neighbours(null), []);
});

test('adjacency is one bit flip and nothing else', () => {
  assert.ok(!adjacent(0, 0));
  assert.ok(!adjacent(0, 3));
  assert.ok(!adjacent(0, 7));
  assert.ok(!adjacent(0, null));
  assert.ok(!adjacent(null, 0));
  // an address off the cube is never a neighbour, even when its bits are one flip from a real one: 0 and 8 differ in
  // exactly one bit, and 8 is not a vertex. Both ends must be checked, not either end.
  assert.ok(!adjacent(0, 8), '8 is not a vertex of this cube');
  assert.ok(!adjacent(8, 0));
  assert.ok(!adjacent(8, 9));
  assert.ok(!adjacent(7, 15));
  assert.ok(!adjacent(-1, 0));
});

test('distance is the Hamming distance, 0 to 3', () => {
  assert.equal(distance(0, 0), 0); assert.equal(distance(0, 1), 1); assert.equal(distance(0, 3), 2); assert.equal(distance(0, 7), 3);
  assert.equal(distance(5, 2), 3);
  assert.equal(distance(0, 99), null); assert.equal(distance('x', 0), null);
});

test('routing is dimension-ordered: every hop is to a neighbour, the length is the distance, and the lowest axis goes first', () => {
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const p = route(a, b);
    assert.equal(p[0], a);
    assert.equal(p[p.length - 1], b);
    assert.equal(p.length, distance(a, b) + 1);
    assert.equal(hops(a, b), distance(a, b));
    for (let i = 1; i < p.length; i++) assert.ok(adjacent(p[i - 1], p[i]), `${a}->${b} hop ${i} is not to a neighbour`);
    // the axes are corrected in increasing order, which is what makes the routing deadlock-free
    const fixed = [];
    for (let i = 1; i < p.length; i++) { const d = p[i - 1] ^ p[i]; fixed.push(Math.log2(d)); }
    assert.deepEqual(fixed, fixed.slice().sort((x, y) => x - y));
  }
  assert.deepEqual(route(0, 7), [0, 1, 3, 7]);
  assert.deepEqual(route(3, 3), [3]);
  assert.deepEqual(route(0, 99), []);
  assert.equal(hops(0, 99), null);
});

test('three rounds of neighbour exchange reach the whole cube, two do not', () => {
  assert.equal(synced(3), true);
  assert.equal(synced(2), false);
  assert.equal(synced(1), false);
  assert.equal(synced(0), false);
  const s0 = sync(0);
  assert.deepEqual(s0.map((x) => x.length), [1, 1, 1, 1, 1, 1, 1, 1]);
  const s1 = sync(1);
  assert.deepEqual(s1.map((x) => x.length), [4, 4, 4, 4, 4, 4, 4, 4]);
  assert.deepEqual(sync(3).map((x) => x.length), [8, 8, 8, 8, 8, 8, 8, 8]);
  assert.deepEqual(sync(-1).map((x) => x.length), s0.map((x) => x.length));
  assert.deepEqual(sync('x').map((x) => x.length), s0.map((x) => x.length));
  // a number of rounds that is not a whole number is not a number of rounds: it answers the round-0 state, it does not
  // round down into a real sync
  assert.deepEqual(sync(3.5).map((x) => x.length), s0.map((x) => x.length));
  assert.equal(synced(3.5), false);
  assert.equal(synced(2.9), false);
  assert.equal(synced(Infinity), false);
  assert.equal(synced(null), false);
});

test('bitsOf gives bits and axesOf gives words, and they never get confused', () => {
  for (let a = 0; a < N; a++) {
    const b = bitsOf(a), w = axesOf(a);
    for (const ax of AXES) {
      assert.ok(b[ax.name] === 0 || b[ax.name] === 1, 'bitsOf must give 0 or 1');
      assert.equal(typeof w[ax.name], 'string');
      assert.equal(w[ax.name], b[ax.name] ? ax.high : ax.low);
    }
  }
  assert.equal(bitsOf(99), null); assert.equal(axesOf(99), null);
  // the eight are all different, which is the whole point of the three axes
  assert.equal(new Set(Array.from({ length: N }, (_, a) => JSON.stringify(bitsOf(a)))).size, N);
});

test('label names the vertex and its three readings', () => {
  assert.equal(label(0), '000 lexical/local/literal');
  assert.equal(label(7), '111 structural/global/compressed');
  assert.equal(label(99), '');
});

test('a vertex is itself a cube: the sub-address and the ladder', () => {
  assert.equal(sub(2, 5), '010.101');
  assert.equal(sub(2, 99), null);
  assert.equal(sub(99, 5), null);
  assert.deepEqual(ladder(4), [9, 72, 648, 5832]);
  // asking for no rungs, or half a rung, gives the default four — never an empty or a part-length ladder
  assert.deepEqual(ladder(0), [9, 72, 648, 5832]);
  assert.deepEqual(ladder(-2), [9, 72, 648, 5832]);
  assert.deepEqual(ladder(3.5), [9, 72, 648, 5832]);
  assert.deepEqual(ladder(null), [9, 72, 648, 5832]);
  assert.equal(ladder(1).length, 1);
  assert.equal(ladder(99).length, 8);
  assert.equal(depth(1), 9); assert.equal(depth(2), 72); assert.equal(depth(3), 648); assert.equal(depth(4), 5832);
  assert.equal(depth(0), 0); assert.equal(depth(-3), 0); assert.equal(depth(1.5), 0); assert.equal(depth(null), 0);
});
