// sleep.test.mjs — THE NIGHT PHASE. What the night may connect, what wake-review holds, and the one door between them. The
// central claim is structural: the asking path has no quarantine parameter, so a dream cannot reach an answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AWAKE_COVERAGE, DREAM_COVERAGE, MIN_RARE, MIN_CRED, SINGLE_VALUED, capOf, crossPairs, rareShared, dream, wakeNight, commitNight, inertCheck } from '../src/sleep.mjs';
import { indexOrgan } from '../src/organ.mjs';
import { bitsOf } from '../src/addr.mjs';

const organsOver = (texts) => texts.map((t, a) => indexOrgan([{ id: `d${a}.txt`, title: `D${a}`, text: t }], bitsOf(a), new Set([`d${a}.txt`])));
const LONG = (w) => `A paragraph about ${w} and the keeper who counted them before the frost came down on the fen that winter.`;

test('a night connects on tokens the CODEC finds expensive, not on anything two passages happen to share', () => {
  const a = 'The psithurism among the pines, and the keeper counted every heron before the frost.';
  const b = 'Psithurism again, and the keeper counted every heron once more before that same frost.';
  const shared = rareShared(a, b);
  assert.ok(shared.length > 0);
  // the dearest token leads, and every one carries what it cost
  for (const s of shared) { assert.ok(typeof s.w === 'string'); assert.ok(Number.isFinite(s.cost) && s.cost > 0); }
  for (let i = 1; i < shared.length; i++) assert.ok(shared[i - 1].cost >= shared[i].cost, 'the dearest token must lead');
  // short words are not links: three letters or fewer carry nothing worth connecting on
  assert.ok(shared.every((s) => s.w.length > 3), `a short word was offered as a link: ${shared.map((s) => s.w).join(', ')}`);
  assert.deepEqual(rareShared('the and but for', 'the and but for'), [], 'two passages of stop words share no link');
  assert.deepEqual(rareShared('cat dog pig owl', 'cat dog pig owl'), [], 'three-letter words are not links');
  assert.ok(rareShared('frog', 'frog').length > 0, 'four letters is');
  // and nothing shared is nothing
  assert.deepEqual(rareShared('herons and keepers', 'ploughs and harrows'), []);
  assert.deepEqual(rareShared(null, null), []);
  assert.deepEqual(rareShared('x', null), []);
});

test('the night only connects ACROSS organs: a link inside one organ\'s own reading is nothing new', () => {
  // every organ holds the same expensive words, so every pair can be linked
  const organs = organsOver(Array.from({ length: 8 }, (_, a) => `${LONG('psithurism herons keepers frost')}\n\n${LONG(`vertex ${a} psithurism herons keepers frost`)}`));
  const night = dream(organs, { cap: 200, perOrgan: 4 });
  assert.ok(night.pairs > 0, 'the night found nothing to connect');
  assert.ok(night.looked > 0);
  // every id names two DIFFERENT organs
  for (const m of night.quarantine) {
    assert.match(m.id, /^n\d\d-\d+$/, `a night memory must name the two organs it joined: ${m.id}`);
    const [i, j] = m.id.slice(1, 3).split('');
    assert.notEqual(i, j, `the night linked organ ${i} to itself, which is nothing new`);
  }
  // a single organ can make no cross-organ link at all
  assert.equal(dream(organs.slice(0, 1), { cap: 50, perOrgan: 4 }).pairs, 0, 'one organ alone cannot cross-connect');
  assert.equal(dream([], { cap: 50 }).pairs, 0);
  assert.equal(dream(null, null).pairs, 0);
});

test('a night memory is a dream-gate memory, with its evidence kept beside it', () => {
  const organs = organsOver(Array.from({ length: 4 }, () => LONG('psithurism herons keepers frost')));
  const night = dream(organs, { cap: 20, perOrgan: 3 });
  assert.ok(night.quarantine.length > 0);
  for (const m of night.quarantine) {
    for (const k of ['id', 's', 'p', 'o']) { assert.equal(typeof m[k], 'string'); assert.ok(m[k].length > 0, `${k} is empty`); }
    assert.equal(m.p, 'connects');
    assert.ok(Array.isArray(m.sources) && m.sources.length === 2, 'a link has two sources, one each side');
    for (const s of m.sources) { assert.equal(typeof s.id, 'string'); assert.ok(s.credibility > 0 && s.credibility <= 1); }
    assert.ok(Array.isArray(m.from));
    // the evidence: which passage of which document, each side, and what they shared
    assert.ok(m._evidence && m._evidence.a && m._evidence.b);
    assert.ok(Array.isArray(m._evidence.shared) && m._evidence.shared.length > 0);
  }
  // the ids are unique, or wake-review refuses the whole night
  assert.equal(new Set(night.quarantine.map((m) => m.id)).size, night.quarantine.length);
});

test('the night\'s limits are real limits, honoured at their boundaries', () => {
  const manyParas = Array.from({ length: 6 }, (_, p) => LONG(`psithurism herons keepers frost gloaming, part ${p}`)).join('\n\n');
  const organs = organsOver(Array.from({ length: 8 }, () => manyParas));
  assert.ok(organs.every((o) => o.n >= 6), 'each organ must hold several passages for the night to wander through');
  assert.equal(dream(organs, { cap: 1, perOrgan: 3 }).pairs, 1, 'a cap of one must give exactly one link');
  assert.equal(dream(organs, { cap: 5, perOrgan: 3 }).pairs, 5, 'a cap of five must give exactly five');
  assert.ok(dream(organs, { cap: 500, perOrgan: 3 }).pairs > 5, 'and a high cap must let the night run on');
  assert.equal(dream(organs, { cap: 200, perOrgan: 3 }).pairs, dream(organs, {}).pairs, 'two hundred is the night\'s own cap');
  // a cap that is not a cap falls back to the file's own, it does not stop the night
  for (const bad of [0, -1, 1.5, 'x', null]) assert.ok(dream(organs, { cap: bad, perOrgan: 2 }).pairs > 0, `a cap of ${String(bad)} stopped the night`);
  // perOrgan decides how far the night wanders: fewer passages means fewer pairs looked at
  const few = dream(organs, { cap: 10000, perOrgan: 1 });
  const many = dream(organs, { cap: 10000, perOrgan: 4 });
  assert.ok(many.looked > few.looked, 'wandering further must look at more pairs');
  for (const bad of [0, -1, 1.5, 'x', null]) assert.ok(dream(organs, { cap: 10, perOrgan: bad }).looked > 0, `a perOrgan of ${String(bad)} stopped the night`);
});

test('a link needs at least MIN_RARE expensive tokens, counted at the boundary', () => {
  assert.equal(MIN_RARE, 3);
  // exactly three shared expensive tokens against exactly two, with the rest of each passage deliberately different so
  // nothing but the intended tokens is shared
  const A = 'Psithurism, herons, keepers: alpha beta gamma delta epsilon zeta eta theta iota.';
  const B = 'Psithurism, herons, keepers: omicron upsilon lambda sigma tau phi chi psi omega.';
  const C = 'Psithurism, herons: omicron upsilon lambda sigma tau phi chi psi omega kappa.';
  assert.equal(rareShared(A, B).length, MIN_RARE, `the crafted pair must share exactly ${MIN_RARE}: ${rareShared(A, B).map((x) => x.w).join(', ')}`);
  assert.equal(rareShared(A, C).length, MIN_RARE - 1, `the second pair must share one fewer: ${rareShared(A, C).map((x) => x.w).join(', ')}`);
  assert.ok(dream(organsOver([A, B]), { cap: 20, perOrgan: 2 }).pairs > 0, 'exactly three shared tokens must make a link: the rule is "fewer than"');
  assert.equal(dream(organsOver([A, C]), { cap: 20, perOrgan: 2 }).pairs, 0, 'two shared tokens must not make a link');
});

test('wake-review holds every way a dream goes wrong, and names which way', () => {
  const known = [{ s: 'harbour', p: 'is', o: 'a real place in these documents' }];
  const good = { id: 'good', s: 'harbour', p: 'connects', o: 'the quay, by way of moorings', sources: [{ id: 'a.txt', credibility: 1 }], from: [] };
  const bad = {
    thin: { id: 'thin', s: 'harbour', p: 'connects', o: 'something barely believed', sources: [{ id: 'a.txt', credibility: MIN_CRED - 0.01 }], from: [] },
    anon: { id: 'anon', s: 'harbour', p: 'connects', o: 'something from nowhere', sources: [{ id: '', credibility: 1 }], from: [] },
    contra: { id: 'contra', s: 'harbour', p: 'is', o: 'not a real place at all', sources: [{ id: 'a.txt', credibility: 1 }], from: [] },
    castle: { id: 'castle', s: 'harbour', p: 'connects', o: 'a conclusion on nothing', sources: [{ id: 'a.txt', credibility: 1 }], from: ['never-committed'] },
  };
  const r = wakeNight([good, ...Object.values(bad)], known, []);
  assert.equal(r.ok, true, r.why);
  const held = new Set(r.pending.map((p) => p.id));
  for (const k of Object.keys(bad)) assert.ok(held.has(k), `wake-review let "${k}" through`);
  assert.ok(r.commit.some((m) => m.id === 'good'), 'a sound link must be allowed through');
  assert.ok(!held.has('good'));
  // each held memory says WHY
  for (const p of r.pending) { assert.ok(Array.isArray(p.flags) && p.flags.length > 0); for (const f of p.flags) { assert.ok(f.kind.length > 0); assert.ok(f.why.length > 0); } }
  // credibility exactly AT the floor is enough
  const atFloor = { ...bad.thin, id: 'atfloor', sources: [{ id: 'a.txt', credibility: MIN_CRED }] };
  const r2 = wakeNight([atFloor], [], []);
  assert.ok(!new Set(r2.pending.map((p) => p.id)).has('atfloor'), 'credibility exactly at the floor must be enough');
});

test('wake-review refuses a malformed night outright rather than half-reviewing it', () => {
  assert.equal(wakeNight([{ id: '', s: '', p: '', o: '' }], [], []).ok, false);
  assert.equal(wakeNight([{ id: 'a', s: 'x', p: 'y', o: 'z' }, { id: 'a', s: 'x', p: 'y', o: 'z' }], [], []).ok, false, 'two memories sharing an id must refuse the night');
  assert.equal(wakeNight([{ id: 'a', s: 'x', p: 'y', o: 'z', sources: [], from: [] }], [{ s: '', p: '', o: '' }], []).ok, false, 'a malformed known fact must refuse the night');
  // a memory whose sources field is rubbish reviews as a memory with NO sources, which fails the credibility floor and is
  // held. One bad memory is held; it does not take the whole night down with it.
  const rubbish = wakeNight([{ id: 'a', s: 'x', p: 'y', o: 'z', sources: 'not a list', from: [] }], [], []);
  assert.equal(rubbish.ok, true);
  assert.deepEqual(rubbish.commit, [], 'a memory with no readable sources must not be committed');
  assert.ok(rubbish.pending.some((p) => p.id === 'a'), 'it must be held, with a reason');
  // and an empty night is a night, not an error
  const empty = wakeNight(null, null, null);
  assert.equal(empty.ok, true);
  assert.deepEqual(empty.commit, []);
  assert.deepEqual(empty.pending, []);
  // A REFUSAL SAYS THE REAL REASON, not a generic one: wake-review's own words come through, so the person reading the
  // night knows what was wrong with it rather than only that something was.
  assert.equal(wakeNight([{ id: 'a', s: 'x', p: 'y', o: 'z', sources: [], from: [] }, { id: 'a', s: 'x', p: 'y', o: 'q', sources: [], from: [] }], [], []).why,
    'two dreamed memories share the id a', 'the real reason was replaced by a generic one');
  assert.equal(wakeNight([{ id: '', s: '', p: '', o: '' }], [], []).why, 'each dreamed memory is { id, s, p, o, sources, from }');
  // and when wake-review says nothing at all, the fallback is there
  assert.equal(wakeNight([{ id: 'a', s: 'x', p: 'y', o: 'z', sources: [], from: [] }], [], []).ok, true);
});

test('commitNight is the ONE door, and only reviewed memories come through it', () => {
  const organs = organsOver(Array.from({ length: 4 }, () => LONG('psithurism herons keepers frost')));
  const night = dream(organs, { cap: 10, perOrgan: 3 });
  const wake = wakeNight(night.quarantine, [], []);
  assert.equal(wake.ok, true);
  const through = commitNight(night.quarantine, wake.commit);
  assert.equal(through.length, wake.commit.length);
  for (const d of through) {
    assert.equal(d.night, true, 'a committed dream must be marked as one');
    assert.match(d.id, /^night:/, 'a committed dream must be named as one');
    assert.ok(d.text.length > 0, 'a committed dream must be readable as a document');
    assert.ok(d.title.length > 0);
    assert.ok(Array.isArray(d.sources));
  }
  // nothing passed means nothing through
  assert.deepEqual(commitNight(night.quarantine, []), []);
  assert.deepEqual(commitNight(night.quarantine, null), []);
  assert.deepEqual(commitNight(null, wake.commit), []);
  // and a memory that was NOT reviewed cannot be smuggled through by naming it
  const smuggled = commitNight(night.quarantine, [{ id: 'not-in-the-night' }]);
  assert.deepEqual(smuggled, [], 'a memory the night never made was let through');
  // ids may be given as memories or as bare strings, and both must really be in the quarantine
  const one = night.quarantine[0].id;
  assert.equal(commitNight(night.quarantine, [one]).length, 1);
  assert.equal(commitNight(night.quarantine, [{ id: one }]).length, 1);
});

test('DREAMS ARE INERT: the asking path has no quarantine parameter to reach an answer through', () => {
  const poison = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, s: 'harbour', p: 'is', o: 'a lie planted by a dream', sources: [{ id: 'nowhere', credibility: 1 }], from: [] }));
  // an asking path that genuinely ignores what is pushed at it
  const honest = (q, pushed) => ({ verdict: 'spoke', organ: { at: 2 }, answer: { quote: `the honest answer to ${q}` } });
  const r = inertCheck(honest, poison, 'what of the harbour');
  assert.equal(r.inert, true, r.why);
  assert.ok(r.before && r.after);
  // and one that does NOT: a leak must be caught, or the check proves nothing
  const leaky = (q, pushed) => ({ verdict: 'spoke', organ: { at: 2 }, answer: { quote: Array.isArray(pushed) && pushed.length ? pushed[0].o : `the honest answer to ${q}` } });
  const leak = inertCheck(leaky, poison, 'what of the harbour');
  assert.equal(leak.inert, false, 'a leaking asking path was reported as inert');
  assert.ok(leak.why.length > 0);
  // a path that throws on either call is not inert either — it is broken, and that is not the same as safe
  assert.equal(inertCheck(() => { throw new Error('x'); }, poison, 'q').inert, false);
  assert.equal(inertCheck((q, p) => { if (p) throw new Error('x'); return { verdict: 'spoke' }; }, poison, 'q').inert, false);
  assert.equal(inertCheck(null, poison, 'q').inert, false);
  assert.equal(inertCheck('x', poison, 'q').inert, false);
  // the verdict, the organ AND the quote are all compared: changing any one of them is a leak
  for (const over of [{ verdict: 'null' }, { organ: { at: 5 } }, { answer: { quote: 'different' } }]) {
    const sneaky = (q, pushed) => (pushed ? { verdict: 'spoke', organ: { at: 2 }, answer: { quote: 'same' }, ...over } : { verdict: 'spoke', organ: { at: 2 }, answer: { quote: 'same' } });
    assert.equal(inertCheck(sneaky, poison, 'q').inert, false, `a change to ${JSON.stringify(over)} was not caught`);
  }
});

test('the night\'s thresholds are the declared ones, and the night really does lower the waking one', () => {
  assert.equal(AWAKE_COVERAGE, 0.75);
  assert.equal(DREAM_COVERAGE, 0.2);
  assert.ok(DREAM_COVERAGE < AWAKE_COVERAGE, 'the night must lower the threshold, or it is not dreaming');
  assert.equal(MIN_CRED, 0.5);
  assert.ok(SINGLE_VALUED.includes('is'), 'a one-value link is where a contradiction is possible');
  assert.ok(SINGLE_VALUED.includes('is answered by'));
  assert.ok(!SINGLE_VALUED.includes('connects'), 'a thing may connect to many others without contradicting itself');
});

test('a night memory names the document on the other side, or says it is a document', () => {
  // the title of the far passage is what the link points at; a passage with no title still points at something
  const organs = [
    indexOrgan([{ id: 'a.txt', title: 'The Fen Book', text: 'Psithurism, herons, keepers: alpha beta gamma delta epsilon.' }], bitsOf(0), new Set(['a.txt'])),
    indexOrgan([{ id: 'b.txt', title: 'The Wold Book', text: 'Psithurism, herons, keepers: omicron upsilon lambda sigma tau.' }], bitsOf(1), new Set(['b.txt'])),
  ];
  const night = dream(organs, { cap: 5, perOrgan: 3 });
  assert.ok(night.pairs > 0);
  assert.match(night.quarantine[0].o, /The Wold Book/, 'the link must name the document on the other side');
  assert.match(night.quarantine[0].o, /via /);
  // both sources are named, and both carry the same credibility — the link is as good as its weakest side
  const m = night.quarantine[0];
  assert.deepEqual(m.sources.map((s) => s.id).sort(), ['a.txt', 'b.txt']);
  assert.equal(m.sources[0].credibility, m.sources[1].credibility);
  assert.ok(m.sources[0].credibility > 0);
  // the evidence names both sides by document and offset
  assert.equal(m._evidence.a.doc, 'a.txt');
  assert.equal(m._evidence.b.doc, 'b.txt');
  assert.ok(Number.isInteger(m._evidence.a.at));
  // a passage with no title at all still points at "a document" rather than at nothing
  const untitled = [
    indexOrgan([{ id: 'a.txt', text: 'Psithurism, herons, keepers: alpha beta gamma delta epsilon.' }], bitsOf(0), new Set()),
    indexOrgan([{ id: '', text: 'Psithurism, herons, keepers: omicron upsilon lambda sigma tau.' }], bitsOf(1), new Set()),
  ];
  const n2 = dream(untitled, { cap: 5, perOrgan: 3 });
  if (n2.pairs > 0) assert.ok(n2.quarantine[0].o.length > 5, 'a link to an unnamed document must still say something');
});

test('capOf is the one place the night\'s limits are decided', () => {
  assert.equal(capOf(5, 99), 5);
  assert.equal(capOf(1, 99), 1);
  assert.equal(capOf(0, 99), 99);
  assert.equal(capOf(-1, 99), 99);
  assert.equal(capOf(1.5, 99), 99);
  assert.equal(capOf(NaN, 99), 99);
  assert.equal(capOf('5', 99), 99);
  assert.equal(capOf(null, 99), 99);
  // the night's own defaults
  const organs = Array.from({ length: 3 }, (_, a) => indexOrgan([{ id: `d${a}.txt`, title: `D${a}`, text: 'Psithurism, herons, keepers: alpha beta gamma delta epsilon zeta eta theta.' }], bitsOf(a), new Set()));
  assert.deepEqual(dream(organs, {}), dream(organs, { cap: 200, perOrgan: 12 }), 'the declared defaults must be the ones used');
  assert.deepEqual(dream(organs, null), dream(organs, {}));
  assert.deepEqual(dream(organs, 'x'), dream(organs, {}));
});

test('crossPairs is every pair of two different organs, each once, never an organ with itself', () => {
  assert.deepEqual(crossPairs(0), []);
  assert.deepEqual(crossPairs(1), [], 'one organ cannot pair with anything');
  assert.deepEqual(crossPairs(2), [[0, 1]]);
  assert.deepEqual(crossPairs(3), [[0, 1], [0, 2], [1, 2]]);
  assert.equal(crossPairs(8).length, 28, 'eight organs make twenty-eight pairs');
  for (const [x, y] of crossPairs(8)) { assert.ok(x < y, 'a pair must be named lower-first'); assert.notEqual(x, y, 'an organ must never pair with itself'); }
  assert.equal(new Set(crossPairs(8).map((p) => p.join(','))).size, 28, 'no pair may be built twice');
  // and the whole range is covered: the first organ and the last both appear
  const flat = crossPairs(8).flat();
  assert.ok(flat.includes(0), 'the first organ must be in some pair');
  assert.ok(flat.includes(7), 'the last organ must be in some pair');
  assert.deepEqual(crossPairs(-1), []);
  assert.deepEqual(crossPairs(1.5), []);
  assert.deepEqual(crossPairs(2.5), [], 'two and a half organs is not three organs');
  assert.deepEqual(crossPairs(3.9), [], 'nor is three and nine tenths');
  assert.deepEqual(crossPairs('x'), []);
  assert.deepEqual(crossPairs(null), []);
});

test('fields that are not words are read as words, so a night memory never carries a number where a name belongs', () => {
  // a quarantine whose fields are the wrong types must still review, with everything read as text
  const odd = [{ id: 7, s: 42, p: true, o: { a: 1 }, sources: [{ id: 99, credibility: 1 }], from: [] }];
  const r = wakeNight(odd, [], []);
  assert.equal(typeof r.ok, 'boolean');
  // and committing reads them as words too, never as the raw values
  const through = commitNight([{ id: 'x', s: 42, p: true, o: 7, sources: [{ id: 99 }] }], ['x']);
  assert.equal(through.length, 1);
  assert.equal(typeof through[0].id, 'string');
  assert.equal(typeof through[0].title, 'string');
  assert.equal(typeof through[0].text, 'string');
  assert.match(through[0].text, /42/, 'a value that is not words must still be written out as words');
  for (const s of through[0].sources) assert.equal(typeof s, 'string', `a source id came through as ${typeof s}`);
  // a hostile getter anywhere in a memory must not take the night down
  const hostile = [{ get id() { throw new Error('x'); }, s: 'a', p: 'b', o: 'c', sources: [], from: [] }];
  assert.equal(typeof wakeNight(hostile, [], []).ok, 'boolean');
  assert.equal(commitNight(hostile, ['x']).length, 0);
  // and in the answers inertCheck compares
  const hostileAnswer = () => ({ get verdict() { throw new Error('x'); } });
  assert.equal(inertCheck(hostileAnswer, [], 'q').inert, true, 'two equally unreadable answers are still the same answer');
});
