// addr.mjs — THE BODY'S ADDRESSING. The eight vertex organs of one cube carry the three-bit addresses 000..111; the ninth seat
// is the centre, at coordinate (1/2, 1/2, 1/2), which is on no corner and therefore has no three-bit address of its own.
// The topology is the Konomi architecture, created by Thomas Frumkin: eight vertices and a silent centre, neighbour = one bit
// flip, every vertex of degree three, routing that corrects one axis at a time and is therefore deadlock-free, three rounds of
// neighbour exchange to reach every vertex from any vertex, and a vertex that is itself a cube.
//
// The three bits are not decoration. Each bit is a real reading axis, so one bit flip is one axis of disagreement and the eight
// organs genuinely see different things (see organ.mjs):
//   bit 0 (x)  LEXICAL (0) / STRUCTURAL (1)   — reads the words, or reads their order and shape
//   bit 1 (y)  LOCAL   (0) / GLOBAL    (1)    — a sentence-scope window, or a whole-document window
//   bit 2 (z)  LITERAL (0) / COMPRESSED (1)   — the raw text, or the LIGHT-compressed meaning
//
// Pure and total: every function here answers on hostile input and never throws.

export const N = 8;                 // vertices of one cube
export const BITS = 3;              // the address width
export const CENTRE = 'centre';     // the ninth seat; it holds no corner, so it is named, not numbered
export const DIAMETER = BITS;       // three rounds of neighbour exchange reach every vertex from any vertex

/** the three axes, in the fixed order routing corrects them (dimension-ordered: x, then y, then z) */
export const AXES = Object.freeze([
  Object.freeze({ bit: 0, name: 'form',  low: 'lexical',  high: 'structural' }),
  Object.freeze({ bit: 1, name: 'scope', low: 'local',    high: 'global' }),
  Object.freeze({ bit: 2, name: 'coding', low: 'literal', high: 'compressed' }),
]);

const isAddr = (a) => Number.isInteger(a) && a >= 0 && a < N;

/** addr(a) → the address as three bits "abc" (most significant first), or null when a is not an address */
export function addr(a) {
  if (!isAddr(a)) return null;
  return `${(a >> 2) & 1}${(a >> 1) & 1}${a & 1}`;
}

/** parse(s) → the address a three-bit string names, or null */
export function parse(s) {
  if (typeof s !== 'string' || !/^[01]{3}$/.test(s)) return null;
  return parseInt(s, 2);
}

/** bit(a, i) → bit i of address a (0 = x, 1 = y, 2 = z), or null */
export function bit(a, i) {
  if (!isAddr(a) || !Number.isInteger(i) || i < 0 || i >= BITS) return null;
  return (a >> i) & 1;
}

/** neighbours(a) → the three addresses one bit flip away, in axis order; [] when a is not an address */
export function neighbours(a) {
  if (!isAddr(a)) return [];
  return [a ^ 1, a ^ 2, a ^ 4];
}

/** adjacent(a, b) → true when a and b differ in exactly one bit (one axis of disagreement) */
export function adjacent(a, b) {
  if (!isAddr(a) || !isAddr(b)) return false;
  const d = a ^ b;
  return d !== 0 && (d & (d - 1)) === 0;
}

/** distance(a, b) → how many axes two vertices disagree on (the Hamming distance, 0..3); null on hostile input */
export function distance(a, b) {
  if (!isAddr(a) || !isAddr(b)) return null;
  let d = a ^ b, n = 0;
  while (d) { n += d & 1; d >>= 1; }
  return n;
}

/** route(from, to) → the dimension-ordered path from one vertex to another: the lowest disagreeing axis is corrected first,
 *  then the next. Every hop is to a neighbour, the path is at most three hops, and because every packet in the cube corrects
 *  axes in the same fixed order there is no cycle in the channel-dependency graph: the routing is deadlock-free.
 *  [] when either end is not an address; [from] when they are the same vertex. */
export function route(from, to) {
  if (!isAddr(from) || !isAddr(to)) return [];
  const path = [from];
  let at = from;
  // walk the axes themselves, in their declared order, rather than counting to BITS: there is no bound to be off by, and
  // the fixed order the axes are declared in IS the order the routing corrects them in
  for (const ax of AXES) {
    const i = ax.bit;
    if (((at >> i) & 1) !== ((to >> i) & 1)) { at ^= 1 << i; path.push(at); }
  }
  return path;
}

/** hops(from, to) → the number of hops the dimension-ordered route takes (= the distance); null on hostile input */
export function hops(from, to) {
  const d = distance(from, to);
  return d === null ? null : d;
}

/** sync(rounds) → which vertices each vertex has heard from after r rounds of simultaneous neighbour exchange, as an array of
 *  eight sorted address arrays. Round 0 is "itself only". Three rounds reach the whole cube from every vertex, which is why
 *  the cube syncs in three. rounds below 0, or not an integer, answers the round-0 state. */
export function sync(rounds) {
  // clamped, not branched: anything that is not a whole number of rounds is no rounds, and sixteen is the most it will run
  const r = Math.max(0, Math.min(Number.isInteger(rounds) ? rounds : 0, 16));
  let known = Array.from({ length: N }, (_, a) => new Set([a]));
  for (let k = 0; k < r; k++) {
    const next = known.map((s) => new Set(s));
    known.forEach((_, a) => { for (const b of neighbours(a)) for (const x of known[b]) next[a].add(x); });
    known = next;
  }
  return known.map((s) => [...s].sort((x, y) => x - y));
}

/** synced(rounds) → true when every vertex has heard from every vertex after that many rounds */
export function synced(rounds) {
  return sync(rounds).every((s) => s.length === N);
}

/** axesOf(a) → the reading axes a vertex sits on, e.g. { form: 'structural', scope: 'local', coding: 'literal' }; null on hostile input */
export function axesOf(a) {
  if (!isAddr(a)) return null;
  const out = {};
  for (const ax of AXES) out[ax.name] = ((a >> ax.bit) & 1) ? ax.high : ax.low;
  return out;
}

/** bitsOf(a) → the reading axes a vertex sits on AS BITS: { form, scope, coding } each 0 or 1. This is what an organ is built
 *  from; axesOf gives the same thing in words, for a person to read. Keep them apart: a word is never 1, and an organ handed
 *  words instead of bits falls back to 000 on every axis — which is eight identical readers, the very red this build exists to
 *  fix. null on hostile input. */
export function bitsOf(a) {
  if (!isAddr(a)) return null;
  const out = {};
  for (const ax of AXES) out[ax.name] = (a >> ax.bit) & 1;
  return out;
}

/** label(a) → a short plain name for a vertex, e.g. "011 structural/local/compressed"; '' on hostile input */
export function label(a) {
  const ax = axesOf(a);
  return ax === null ? '' : `${addr(a)} ${AXES.map((x) => ax[x.name]).join('/')}`;
}

/** sub(a, leaf) → the address of a leaf inside the sub-cube a vertex is itself, as "a.leaf" (a vertex is itself a cube:
 *  9 → 72 → 648 → 5832). null when either part is not an address. */
export function sub(a, leaf) {
  return isAddr(a) && isAddr(leaf) ? `${addr(a)}.${addr(leaf)}` : null;
}

/** depth(n) → how many organs sit at recursion level n of the cube of cubes: 9, 72, 648, 5832 — the ladder Thomas Frumkin's
 *  architecture specifies. Level 1 is one cube: eight vertices and the silent centre, nine organs. At every level below it,
 *  each of the eight vertices is itself a cube of nine, so the level is eight times the nine-fold expansion above it:
 *  9, 8·9, 8·9², 8·9³. n below 1, or not an integer, answers 0. */
export function depth(n) {
  if (!Number.isInteger(n) || n < 1) return 0;
  if (n === 1) return N + 1;
  return N * (N + 1) ** Math.min(n - 1, 8);
}

/** ladder(levels) → the first `levels` rungs of that ladder, e.g. [9, 72, 648, 5832] */
export function ladder(levels) {
  const k = Number.isInteger(levels) && levels > 0 ? Math.min(levels, 8) : 4;
  return Array.from({ length: k }, (_, i) => depth(i + 1));
}

export default { N, BITS, CENTRE, DIAMETER, AXES, addr, parse, bit, neighbours, adjacent, distance, route, hops, sync, synced, axesOf, bitsOf, label, sub, depth, ladder };
