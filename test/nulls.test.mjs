// nulls.test.mjs — THE NATIVE NULL. The fast seam must agree with fifth-number's own gated kernel on every state, the blind
// states must really be blind, and nothing here may throw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { H, SCALE, TOL, READER, usable, reader, stateOf, seamNull, seamNullExact, annBasis, blindState, nullField } from '../src/nulls.mjs';
import * as cd from '../vendor/fifth-number/cd.mjs';

const rnd = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

test('the reader is a verified zero divisor with a rank-four annihilator', () => {
  assert.equal(H, 16);
  assert.deepEqual([...READER], [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]);
  const r = reader();
  assert.equal(r.rank, 4);
  assert.notEqual(r.P, null);
  assert.equal(r.flat.length, H * H);
  assert.ok(r.den > 0);
  assert.equal(annBasis().length, 4);
});

test('every annihilator basis state is non-zero and exactly annihilated by the reader', () => {
  for (const x of annBasis()) {
    assert.ok(x.some((c) => c !== 0), 'a blind state must be non-zero or it proves nothing');
    assert.ok(cd.mul(READER, x).every((c) => c === 0), 'a·X must be exactly zero');
  }
});

test('the seam returns a null on every blind state, and fifth-number agrees', () => {
  for (let k = 0; k < 4; k++) {
    const x = blindState(k);
    assert.ok(x.some((c) => c !== 0));
    assert.ok(cd.mul(READER, x).every((c) => c === 0));
    const f = nullField(x);
    const fast = seamNull(f), gated = seamNullExact(f);
    assert.equal(fast.nul, true, `blind state ${k} did not return a null`);
    assert.equal(fast.nul, gated.nul);
    assert.equal(fast.share, 0);
  }
  assert.equal(blindState(99).length, H);     // out of range falls back to the first basis state
  assert.equal(blindState('x').length, H);
});

test('the fast seam agrees with the gated kernel on four thousand random states', () => {
  const r = rnd(20261226);
  let checked = 0;
  for (let i = 0; i < 4000; i++) {
    const x = Array.from({ length: H }, () => Math.round((r() * 2 - 1) * SCALE));
    const f = nullField(x);
    const a = seamNull(f), b = seamNullExact(f);
    assert.equal(a.nul, b.nul);
    assert.equal(a.lit, b.lit);
    assert.equal(a.shadow, b.shadow);
    checked++;
  }
  assert.equal(checked, 4000);
});

test('a state the reader can see fully is NOT a null', () => {
  // the reader itself: a·a is not zero for this zero divisor's own direction
  const seen = Array.from({ length: H }, (_, i) => (i === 0 ? SCALE : 0));
  const s = seamNull(nullField(seen));
  assert.equal(s.nul, false);
  assert.ok(s.share > 0);
});

test('the tolerance decides, exactly: tol 0 nulls only on a·X = 0, and a full tolerance nulls on everything', () => {
  assert.equal(TOL, 64);
  const x = Array.from({ length: H }, (_, i) => (i === 0 ? SCALE : 0));
  assert.equal(seamNull(nullField(x), 0).nul, false);
  assert.equal(seamNull(nullField(x), 65536).nul, true);
  assert.equal(seamNull(nullField(blindState(0)), 0).nul, true);
  // A TOLERANCE THAT IS NOT A TOLERANCE FALLS BACK TO THE FILE'S OWN — it does not become the comparison. A negative
  // tolerance taken literally would turn the seam off, so a state the reader is exactly blind to must still null.
  const blind = nullField(blindState(0));
  assert.equal(seamNull(blind, -5).nul, true, 'a negative tolerance disabled the seam');
  assert.equal(seamNull(blind, -1e9).nul, true);
  assert.equal(seamNull(blind, 'x').nul, true);
  assert.equal(seamNull(blind, 1.5).nul, true);
  assert.equal(seamNull(blind, null).nul, true);
  assert.equal(seamNullExact(blind, -5).nul, true);
  assert.equal(seamNullExact(blind, 'x').nul, true);
});

test('the tolerance line is <=, not <: a state exactly on it nulls, in both paths', () => {
  // the exactly-annihilated state sits ON the line at a tolerance of zero: nothing is lit, so lit·65536 equals 0·total.
  // With a strict < that state would stop nulling, and the whole native null would go with it.
  const blind = nullField(blindState(0));
  const fast = seamNull(blind, 0), gated = seamNullExact(blind, 0);
  assert.equal(fast.lit, 0, 'the blind state must have nothing lit');
  assert.ok(fast.shadow > 0, 'and it must have a shadow, or it is simply the zero state');
  assert.equal(fast.nul, true, 'the fast path stopped nulling on an exactly annihilated state: the line must be <=');
  assert.equal(gated.nul, true, 'the gated path stopped nulling on an exactly annihilated state: the line must be <=');
  // every basis state, through both paths, at a tolerance of zero
  for (let k = 0; k < annBasis().length; k++) {
    const f = nullField(blindState(k));
    assert.equal(seamNull(f, 0).nul, true, `fast path missed blind state ${k}`);
    assert.equal(seamNullExact(f, 0).nul, true, `gated path missed blind state ${k}`);
  }
});

test('a refused reader refuses the seam: it does not silently null everything, nor silently answer', () => {
  const unit = Array.from({ length: H }, (_, i) => (i === 0 ? 1 : 0));
  const zero = new Array(H).fill(0);
  const blind = nullField(blindState(0));                      // a state the REAL reader cannot see at all
  assert.equal(seamNull(blind).nul, true, 'the fixed reader must still see nothing of a blind state');
  for (const bad of [unit, zero, [1, 2, 3]]) {
    for (const fn of [seamNull, seamNullExact]) {
      const r = fn(blind, 64, bad);
      assert.equal(r.nul, false, 'a reader the algebra refused must not be allowed to null');
      assert.equal(r.lit, 0);
      assert.equal(r.shadow, 0);
      assert.equal(r.share, 1);
    }
  }
  // and a readable field with a refused reader is refused the same way, rather than read with no reader
  const full = { z: new Array(8).fill(0.5), v: new Array(8).fill({ margin: 0.5 }) };
  assert.equal(stateOf(full).length, H);
  assert.equal(seamNull(full, 64, unit).nul, false);
  assert.equal(seamNullExact(full, 64, unit).nul, false);
});

test('a field that is not sixteen numbers is refused with nothing lit — not read as a field of NaN', () => {
  for (const bad of [{}, { z: [], v: [] }, null, 'x']) {
    const r = seamNull(bad), g = seamNullExact(bad);
    assert.equal(r.nul, false);
    assert.equal(r.lit, 0, `an unreadable field left ${r.lit} lit`);
    assert.equal(r.shadow, 0);
    assert.equal(r.share, 1);
    assert.deepEqual({ nul: g.nul, lit: g.lit, shadow: g.shadow, share: g.share }, { nul: r.nul, lit: r.lit, shadow: r.shadow, share: r.share });
  }
});

test('annBasis refuses a candidate the algebra cannot verify', () => {
  assert.equal(annBasis().length, 4);
  assert.equal(annBasis(READER).length, 4);
  const unit = Array.from({ length: H }, (_, i) => (i === 0 ? 1 : 0));
  assert.deepEqual(annBasis(unit), [], 'a unit annihilates nothing: its basis must be empty');
  assert.deepEqual(annBasis(new Array(H).fill(0)), [], 'the zero element must not be served as a reader');
  assert.deepEqual(annBasis([1, 2, 3]), [], 'a vector of the wrong dimension must be refused');
});

test('the state is sixteen integers read off the field, two an organ', () => {
  const sur = { z: Array.from({ length: 8 }, (_, i) => i / 8), v: Array.from({ length: 8 }, (_, i) => ({ margin: i / 8 })) };
  const x = stateOf(sur);
  assert.equal(x.length, H);
  assert.ok(x.every((c) => Number.isInteger(c)), 'the state must be integers so the comparison is exact');
  // z is clamped to ±1 and margin to [0,1], so a hostile field cannot blow the grid
  const wild = { z: Array.from({ length: 8 }, () => 1e9), v: Array.from({ length: 8 }, () => ({ margin: -1e9 })) };
  const w = stateOf(wild);
  assert.ok(w.every((c) => Math.abs(c) <= SCALE));
  assert.deepEqual(stateOf(null), []);
  assert.deepEqual(stateOf({}), []);
});

test('the algebra REFUSES a candidate that is not a usable zero divisor', () => {
  // 1 is a unit: it annihilates nothing, so there is no shadow to project onto and no state it cannot see
  const unit = Array.from({ length: H }, (_, i) => (i === 0 ? 1 : 0));
  const r = reader(unit);
  assert.equal(r.P, null, 'a unit must be refused as a reader');
  assert.equal(r.rank, 0);
  assert.equal(r.flat, null);
  // and the zero element, and rubbish
  assert.equal(reader(new Array(H).fill(0)).P, null);
  assert.equal(reader([1, 2, 3]).P, null, 'a vector of the wrong dimension must be refused');
  // the fixed reader is accepted, and asking for it twice gives the cached one
  assert.notEqual(reader().P, null);
  assert.equal(reader(), reader(), 'the fixed reader is worked out once');
  assert.notEqual(reader(READER), reader(), 'an explicitly given reader is built fresh, not served from the cache');
  assert.equal(reader(READER).rank, 4);
});

test('the tolerance is an exact line: a state just inside it nulls at 64 and not at 0', () => {
  // mostly in the annihilator, with a small visible part: the share lands between the two tolerances
  const blind = blindState(0);
  const x = blind.map((c, i) => c + (i === 0 ? 3 : 0));
  const f = nullField(x);
  const at0 = seamNull(f, 0), at64 = seamNull(f, 64), atDefault = seamNull(f);
  assert.ok(at0.share > 0, 'the crafted state must be partly visible or it proves nothing');
  assert.ok(at0.share * 65536 <= 64, `the crafted state must sit inside the default tolerance: ${at0.share * 65536}`);
  assert.equal(at0.nul, false, 'at a tolerance of zero only an exactly annihilated state nulls');
  assert.equal(at64.nul, true, 'at the file\'s own tolerance this state nulls');
  assert.equal(atDefault.nul, at64.nul, 'no tolerance given means the file\'s own');
  // and the gated kernel agrees at both tolerances
  assert.equal(seamNullExact(f, 0).nul, at0.nul);
  assert.equal(seamNullExact(f, 64).nul, at64.nul);
});

test('stateOf is exactly sixteen numbers, and an unreadable half does not empty it', () => {
  const full = { z: new Array(8).fill(0.5), v: new Array(8).fill({ margin: 0.5 }) };
  assert.equal(stateOf(full).length, H);
  // one half present and the other empty is still a readable field: the missing half reads as zero, it is not a refusal
  assert.equal(stateOf({ z: [0.5, 0.5], v: [] }).length, H);
  assert.equal(stateOf({ z: [], v: [{ margin: 1 }] }).length, H);
  assert.deepEqual(stateOf({ z: [], v: [] }), []);
  // and a field full of things that are not numbers reads as zeros rather than as NaN
  const wild = stateOf({ z: new Array(8).fill(NaN), v: new Array(8).fill({ margin: Infinity }) });
  assert.equal(wild.length, H);
  assert.ok(wild.every((c) => Number.isInteger(c)), `NaN leaked into the state: ${wild}`);
  assert.ok(wild.every((c) => c === 0 || c === SCALE));
  // nullField is the same eight organs back again
  assert.equal(nullField(new Array(H).fill(1)).z.length, 8);
  assert.equal(nullField(new Array(H).fill(1)).v.length, 8);
});

test('blindState clamps rather than reads off the end of the basis', () => {
  const n = annBasis().length;
  assert.deepEqual(blindState(0), blindState(-1), 'below the first basis state clamps to the first');
  assert.deepEqual(blindState(n - 1), blindState(n), 'past the last clamps to the last');
  assert.deepEqual(blindState(n - 1), blindState(9999));
  assert.notDeepEqual(blindState(0), blindState(n - 1), 'the basis states are not all the same');
  for (let k = 0; k < n; k++) assert.equal(blindState(k).length, H);
});

test('nothing here throws on hostile input', () => {
  for (const bad of [null, undefined, 'x', 0, [], {}, { z: 'x' }, { v: 'x' }, { z: [null], v: [null] }]) {
    assert.ok(typeof seamNull(bad).nul === 'boolean');
    assert.ok(typeof seamNullExact(bad).nul === 'boolean');
    assert.ok(Array.isArray(stateOf(bad)));
  }
  assert.ok(Array.isArray(nullField(null).z));
  assert.ok(Array.isArray(nullField('x').v));
});

test('the vendor-boundary guard is checkable: it refuses anything that is not a verified basis', () => {
  // what fifth-number really returns for the fixed reader
  assert.equal(usable({ dim: 4, basis: [[1]], verified: true }), true);
  // and every way that contract could be broken
  assert.equal(usable(null), false, 'a null answer must not be read');
  assert.equal(usable(undefined), false);
  assert.equal(usable('x'), false);
  assert.equal(usable(0), false);
  assert.equal(usable({ dim: 4, basis: [[1]], verified: false }), false, 'an UNVERIFIED annihilator must not be read');
  assert.equal(usable({ dim: 4, basis: [[1]] }), false, 'an annihilator that does not say it is verified must not be read');
  assert.equal(usable({ dim: 4, basis: [[1]], verified: 'yes' }), false, 'only a real true counts as verified');
  assert.equal(usable({ dim: 4, basis: 'not a list', verified: true }), false, 'a basis that is not a list must not be read');
  assert.equal(usable({ dim: 4, verified: true }), false, 'a missing basis must not be read');
});
