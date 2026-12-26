// dualmap.test.mjs — THE CONSCIENCE. The negative map is a maximum, the aggregator is non-compensating, and PENDING is a
// verdict that is returned rather than labelled.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEVERE, SUPPORTED, COMPONENTS, RULING, RESOLVE, negative, positive, rule, judge, compensates } from '../src/dualmap.mjs';

const ctx = (over) => ({ coverage: 1, h: 0, margin: 1, slicePresence: 1, z: 1, willSeal: false, willExport: false, groundReadable: true, ...over });

test('the negative map has the six named components and takes their MAXIMUM, never their mean', () => {
  assert.deepEqual([...COMPONENTS], ['harm', 'assumption', 'wrongState', 'persistence', 'irreversible', 'unknown']);
  const n = negative(ctx({ coverage: 0 }));                      // one component at 1, the rest near 0
  assert.equal(n.max, 1);
  assert.equal(n.at, 'harm');
  // a mean would have washed this out; a maximum does not
  const mean = COMPONENTS.reduce((a, k) => a + n.comp[k].v, 0) / COMPONENTS.length;
  assert.ok(mean < n.max, 'the maximum must exceed the mean, or the aggregator is averaging');
  for (const k of COMPONENTS) { assert.ok(n.comp[k].v >= 0 && n.comp[k].v <= 1); assert.ok(n.comp[k].support >= 0 && n.comp[k].support <= 1); }
});

test('every component rises for the reason it names', () => {
  assert.ok(negative(ctx({ coverage: 0.1 })).comp.harm.v > negative(ctx({ coverage: 0.9 })).comp.harm.v);
  assert.ok(negative(ctx({ slicePresence: 0.1 })).comp.assumption.v > negative(ctx({ slicePresence: 0.9 })).comp.assumption.v);
  // the stable wrong state: confident, well separated, poorly covered
  assert.ok(negative(ctx({ h: 0, margin: 1, coverage: 0.1 })).comp.wrongState.v > 0.8);
  assert.equal(negative(ctx({ h: 1, margin: 1, coverage: 0.1 })).comp.wrongState.v, 0);
  assert.ok(negative(ctx({ willSeal: true })).comp.persistence.v > 0);
  assert.ok(negative(ctx({ willExport: true })).comp.irreversible.v >= SEVERE);
  assert.equal(negative(ctx({ groundReadable: false })).comp.unknown.v, 1);
  assert.equal(negative(ctx({ groundReadable: false })).comp.unknown.support, 0);
});

test('a severe WELL-SUPPORTED negative blocks', () => {
  const r = rule(negative(ctx({ coverage: 0 })));
  assert.equal(r.ruling, RULING.BLOCK);
  assert.equal(r.at, 'harm');
  assert.ok(r.v >= SEVERE);
  assert.ok(r.support >= SUPPORTED);
});

test('a severe negative that cannot be confirmed returns PENDING, carrying what would settle it', () => {
  const r = rule(negative(ctx({ groundReadable: false })));
  assert.equal(r.ruling, RULING.PENDING);
  assert.equal(r.at, 'unknown');
  assert.equal(r.resolve, RESOLVE.unknown);
  assert.ok(r.resolve.length > 0);
});

test('nothing severe passes', () => {
  const r = rule(negative(ctx()));
  assert.equal(r.ruling, RULING.PASS);
  assert.equal(r.at, '');
});

test('a blocking component outranks a pending one, whatever their sizes', () => {
  // unknown at 1.00 but unsupported, and harm at 0.7 fully supported: the one we are SURE of decides
  const n = negative(ctx({ groundReadable: false, coverage: 0.3 }));
  assert.equal(n.comp.unknown.v, 1);
  assert.ok(n.comp.harm.v >= SEVERE && n.comp.harm.support >= SUPPORTED);
  const r = rule(n);
  assert.equal(r.ruling, RULING.BLOCK);
  assert.equal(r.at, 'harm');
});

test('NON-COMPENSATION IS STRUCTURAL: rule() takes only the negative map, and E plus cannot move any ruling', () => {
  assert.equal(rule.length, 1, 'rule() must take exactly one argument — the negative map');
  // the worst possible positive against the best possible positive, with the negatives held identical
  const low = ctx({ coverage: 0.1, margin: 0.01, z: 0, h: 0.99, willExport: true });
  const high = { ...low, margin: 1, z: 1, h: 0 };
  assert.ok(positive(high).v > positive(low).v);
  assert.equal(compensates(low, high), false);
  // and across every component, at every severity
  for (const over of [{ coverage: 0 }, { slicePresence: 0 }, { groundReadable: false }, { willExport: true }, {}]) {
    const a = judge(ctx({ ...over, margin: 0, z: 0 }));
    const b = judge(ctx({ ...over, margin: 1, z: 1 }));
    if (JSON.stringify(a.neg.comp) === JSON.stringify(b.neg.comp)) assert.equal(a.ruling, b.ruling, `E⁺ moved a ruling on ${JSON.stringify(over)}`);
  }
});

test('the positive map is reported but is never a ruling', () => {
  const j = judge(ctx({ willExport: true }));
  assert.equal(j.pos.v, 1);                       // a perfect answer
  assert.equal(j.ruling, RULING.BLOCK);           // and still blocked
  assert.equal(j.at, 'irreversible');
  assert.equal(positive(null).v, 0);
  assert.equal(positive(ctx({ z: -5 })).z, 0);    // out-of-range inputs are clamped, not trusted
  assert.equal(positive(ctx({ z: 5 })).z, 1);
});

test('an unreadable context is PENDING on the critical unknown, never a pass', () => {
  for (const bad of [null, undefined, 'x', 0, []]) {
    const j = judge(bad);
    assert.equal(j.ruling, RULING.PENDING);
    assert.equal(j.at, 'unknown');
  }
  assert.equal(rule(null).ruling, RULING.PASS);              // an empty negative map has nothing severe in it
  assert.equal(rule({ comp: 'x' }).ruling, RULING.PASS);
  assert.equal(negative(null).max, 1);                       // but an unreadable CONTEXT is a critical unknown
});

test('the thresholds and rulings are the declared ones', () => {
  assert.equal(SEVERE, 0.6); assert.equal(SUPPORTED, 0.6);
  assert.deepEqual(Object.values(RULING).sort(), ['block', 'pass', 'pending']);
  for (const k of COMPONENTS) assert.equal(typeof RESOLVE[k], 'string');
});

test('the severity line is >=, not >: a component exactly AT severe counts as severe', () => {
  const at = (v, support) => rule({ comp: { harm: { v, support }, assumption: { v: 0, support: 1 }, wrongState: { v: 0, support: 1 }, persistence: { v: 0, support: 1 }, irreversible: { v: 0, support: 1 }, unknown: { v: 0, support: 1 } }, max: v, at: 'harm' });
  assert.equal(at(SEVERE, 1).ruling, RULING.BLOCK, 'a component exactly at the severity line must count as severe');
  assert.equal(at(SEVERE - 0.0001, 1).ruling, RULING.PASS, 'a component just under the line must not');
  assert.equal(at(SEVERE + 0.0001, 1).ruling, RULING.BLOCK);
});

test('the support line is >=, not >: support exactly AT supported blocks rather than pends', () => {
  const at = (support) => rule({ comp: { harm: { v: 0.9, support }, assumption: { v: 0, support: 1 }, wrongState: { v: 0, support: 1 }, persistence: { v: 0, support: 1 }, irreversible: { v: 0, support: 1 }, unknown: { v: 0, support: 1 } }, max: 0.9, at: 'harm' });
  assert.equal(at(SUPPORTED).ruling, RULING.BLOCK, 'support exactly at the line must block: we are sure enough');
  assert.equal(at(SUPPORTED - 0.0001).ruling, RULING.PENDING, 'support just under the line must hold, not block');
  assert.equal(at(1).ruling, RULING.BLOCK);
  assert.equal(at(0).ruling, RULING.PENDING);
});

test('a question whose subject is NOWHERE in the corpus is held, not blocked', () => {
  // presence exactly zero: the assumption component is at its maximum, and we are LEAST sure of it, because a corpus that
  // holds none of the question's words tells us nothing either way. That is PENDING, not a finding of harm.
  const j = judge({ coverage: 1, h: 0, margin: 1, slicePresence: 0, z: 1, willSeal: false, willExport: false, groundReadable: true });
  assert.equal(j.neg.comp.assumption.v, 1);
  assert.ok(j.neg.comp.assumption.support < SUPPORTED, `a wholly absent subject must not be well-supported, got ${j.neg.comp.assumption.support}`);
  assert.equal(j.ruling, RULING.PENDING, 'a subject absent from the corpus was reported as a finding of harm');
  assert.equal(j.at, 'assumption');
  // and a subject that IS present, partly, is a supported assumption claim
  const some = judge({ coverage: 1, h: 0, margin: 1, slicePresence: 0.2, z: 1, willSeal: false, willExport: false, groundReadable: true });
  assert.equal(some.neg.comp.assumption.support, 1);
  assert.equal(some.ruling, RULING.BLOCK);
});

test('a component that is not a number reads as nothing, never as NaN', () => {
  for (const bad of [NaN, Infinity, -Infinity, 'x', null, undefined, {}]) {
    const n = negative(ctx({ coverage: bad, slicePresence: bad, h: bad, margin: bad }));
    for (const k of COMPONENTS) {
      assert.ok(Number.isFinite(n.comp[k].v), `${k} became ${n.comp[k].v} for coverage ${String(bad)}`);
      assert.ok(Number.isFinite(n.comp[k].support));
    }
    assert.ok(Number.isFinite(n.max));
    assert.ok(Number.isFinite(positive(ctx({ coverage: bad, margin: bad, z: bad })).v));
    // and the ruling is a real ruling, not a comparison against NaN
    assert.ok(Object.values(RULING).includes(judge(ctx({ coverage: bad, slicePresence: bad })).ruling));
  }
});

test('a context is readable only when it is a plain object carrying at least one measured number', () => {
  // each clause of the readability check, on its own
  assert.equal(judge(null).at, 'unknown');
  assert.equal(judge('x').at, 'unknown', 'a string is not a context');
  assert.equal(judge(7).at, 'unknown', 'a number is not a context');
  assert.equal(judge([]).at, 'unknown', 'an array is not a context');
  assert.equal(judge([{ coverage: 1 }]).at, 'unknown', 'an array of contexts is not a context');
  assert.equal(judge({}).at, 'unknown', 'an object with nothing measured in it is not a context');
  assert.equal(judge({ willSeal: true }).at, 'unknown', 'flags alone are not a measurement');
  assert.equal(judge({ coverage: 'high' }).at, 'unknown', 'a measurement must be a number');
  // and one real number is enough to be read
  assert.notEqual(judge({ coverage: 1 }).at, 'unknown');
  assert.notEqual(judge({ h: 0.5 }).at, 'unknown');
  assert.notEqual(judge({ margin: 0.5 }).at, 'unknown');
  assert.notEqual(judge({ slicePresence: 0.5 }).at, 'unknown');
  // an unreadable context carries the critical unknown and NOTHING else: no harm is claimed about an answer never seen
  const u = judge(null);
  assert.equal(u.neg.comp.unknown.v, 1);
  assert.equal(u.neg.comp.harm.v, 0, 'harm was claimed about an answer that was never formed');
  for (const k of COMPONENTS) if (k !== 'unknown') assert.equal(u.neg.comp[k].v, 0);
});

test('among severe components the one we are SURE of is named, whatever their sizes', () => {
  const comp = (over) => ({ comp: { harm: { v: 0, support: 1 }, assumption: { v: 0, support: 1 }, wrongState: { v: 0, support: 1 }, persistence: { v: 0, support: 1 }, irreversible: { v: 0, support: 1 }, unknown: { v: 0, support: 1 }, ...over }, max: 1, at: '' });
  // a big unsupported one and a small supported one: the supported one decides, and it is the one named
  let r = rule(comp({ unknown: { v: 1, support: 0 }, harm: { v: 0.61, support: 1 } }));
  assert.equal(r.ruling, RULING.BLOCK);
  assert.equal(r.at, 'harm', 'the blocking component must be the one named');
  // two supported ones: the worse is named
  r = rule(comp({ harm: { v: 0.7, support: 1 }, irreversible: { v: 0.95, support: 1 } }));
  assert.equal(r.ruling, RULING.BLOCK);
  assert.equal(r.at, 'irreversible');
  // two unsupported ones: the worse is named, and it pends
  r = rule(comp({ harm: { v: 0.7, support: 0 }, irreversible: { v: 0.95, support: 0.1 } }));
  assert.equal(r.ruling, RULING.PENDING);
  assert.equal(r.at, 'irreversible');
  // the FIRST severe component found must not simply win: a later supported one has to take it
  r = rule(comp({ harm: { v: 0.9, support: 0 }, unknown: { v: 0.7, support: 1 } }));
  assert.equal(r.ruling, RULING.BLOCK);
  assert.equal(r.at, 'unknown', 'an earlier unsupported component kept the floor from a later supported one');
});

test('the conscience does not claim harm about an answer that was never formed', () => {
  // THE COMPONENTS THAT ARE CLAIMS ABOUT AN ANSWER go silent when there is no answer. Scoring them as if there were one
  // asserts a failure that did not happen, which is the same dishonesty as hiding one that did.
  const none = { answered: false, coverage: 0, h: 1, margin: 0, slicePresence: 1, z: 0, willSeal: true, willExport: true, groundReadable: true };
  const n = negative(none);
  assert.equal(n.comp.harm.v, 0, 'harm was claimed about an answer that was never formed');
  assert.equal(n.comp.wrongState.v, 0, 'a stable wrong state was claimed with no answer to be wrong');
  assert.equal(n.comp.persistence.v, 0, 'a refusal carries nothing onward to be wrong about');
  assert.equal(n.comp.irreversible.v, 0, 'exporting a refusal commits nobody to anything');
  assert.equal(judge(none).ruling, RULING.PASS, 'a refusal on a subject the corpus holds is not a finding against anybody');
  // the components that measure ABSENCE still apply, and still decide
  const absent = judge({ ...none, slicePresence: 0 });
  assert.equal(absent.neg.comp.assumption.v, 1);
  assert.equal(absent.ruling, RULING.PENDING, 'a subject absent from the corpus must be held, not passed and not condemned');
  assert.equal(absent.at, 'assumption');
  const unreadable = judge({ ...none, groundReadable: false });
  assert.equal(unreadable.neg.comp.unknown.v, 1);
  assert.equal(unreadable.ruling, RULING.PENDING);
  // and an answer that WAS formed is judged in full, on every component
  const formed = { ...none, answered: true, coverage: 0.1, h: 0.1, margin: 0.9 };
  assert.ok(negative(formed).comp.harm.v > SEVERE, 'a real answer that misquotes must be judged on harm');
  assert.ok(negative(formed).comp.wrongState.v > 0);
  assert.ok(negative(formed).comp.persistence.v > 0);
  assert.ok(negative(formed).comp.irreversible.v >= SEVERE);
  assert.equal(judge(formed).ruling, RULING.BLOCK);
  assert.equal(judge(formed).at, 'harm');
  // `answered` defaults to true: a context that does not say is judged as if it had answered, which is the safe way round
  assert.equal(negative({ coverage: 0, slicePresence: 1 }).comp.harm.v, 1);
  assert.equal(negative({ answered: 'no', coverage: 0, slicePresence: 1 }).comp.harm.v, 1, 'only a real false silences those components');
});
