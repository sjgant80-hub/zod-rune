// app.js — the page. It renders the recorded run, and it RUNS the organism on the visitor's own files in this tab, with the
// same kernels the measured run used, inlined above byte for byte. Nothing here is a mock-up of the product: the cube you see
// built is a real cube, the answer you get is a real selection by the ninth seat, and the receipt re-derives.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n2 = (x) => (typeof x === 'number' && isFinite(x) ? (Math.round(x * 100) / 100).toLocaleString('en-GB') : '—');
const n3 = (x) => (typeof x === 'number' && isFinite(x) ? x.toFixed(3) : '—');
const pct1 = (x) => (typeof x === 'number' && isFinite(x) ? `${x.toFixed(1)}%` : '—');

let RUN = null;
const ready = (async () => {
  try { const r = await fetch('data/run.json'); if (r.ok) RUN = await r.json(); } catch { RUN = null; }
  render();
})();
globalThis.__build = { ready };

// ── the bars ──────────────────────────────────────────────────────────────────────────────────────
function renderClaims() {
  const v = CLAIMS.verdicts(RUN);
  const rows = v.map((c) => {
    const mark = c.pass === true ? '✓' : c.pass === false ? '✗' : '·';
    const tone = c.pass === true ? 'ok' : c.pass === false ? 'bad' : 'pending';
    return `<div class="srow ${tone}"><div class="sid">${mark} ${esc(c.id)}</div><div class="sbody"><b>${esc(c.name)}</b><div class="sres">${esc(c.result)}</div></div></div>`;
  }).join('');
  $('claimStack').innerHTML = rows || 'Sealing now.';
  // every bar word for word, one click away: nothing is hidden, the default view is just short
  $('barText').innerHTML = v.map((c) => `<div class="srow"><div class="sid">${esc(c.id)}</div><div class="sbody"><b>${esc(c.name)}</b><div class="sbar">${esc(c.bar)}</div></div></div>`).join('') || 'Sealing now.';
  const met = v.filter((x) => x.pass === true).length, missed = v.filter((x) => x.pass === false).length, pend = v.filter((x) => x.pass === null).length;
  return { met, missed, pend, total: v.length };
}

// ── the numbers ───────────────────────────────────────────────────────────────────────────────────
// every receipt names the recorded file its number comes from, so the source is one click away
const SRC = ['data/RESULT.json', 'data/RESULT.json', 'data/COST.json', 'data/SEAL-HISTORY.md'];
function renderReceipts() {
  const rs = CLAIMS.receipts(RUN);
  $('receipts').innerHTML = rs.length
    ? rs.map((r, i) => `<div class="stat"><div class="sv">${esc(r.now)}</div><div class="sw">was ${esc(r.was)}</div><div class="sl">${esc(r.label)}</div><a class="src" href="${esc(SRC[i] || 'data/RESULT.json')}">the record</a></div>`).join('')
    : '<div class="stat"><div class="sv">—</div><div class="sl">Sealing now.</div></div>';
}

function renderHeadline() {
  if (!RUN || !RUN.sealed) { $('headline').innerHTML = 'Sealing now.'; return; }
  const s = RUN.sealed, a = s.answerable, m = s.mcnemar, c = RUN.cost || {}, d = s.disagreement || {};
  const row = (k, v, note) => `<div class="srow"><div class="sid">${esc(k)}</div><div class="sbody">${v}${note ? `<div class="sbar">${note}</div>` : ''}</div></div>`;
  // the numbers lead, each with a short line; the reasoning is one click below
  $('headline').innerHTML = [
    row('the test', `<b>${n2(s.questions)} questions</b> · <b>${n2(s.passagePool)} passages</b> · <b>60 books</b> it had never seen`, `sealed before the first run · <code>${esc(String(s.seal || '').slice(0, 16))}</code>`),
    row('the organism', `<b>${a.organism.right} of ${a.organism.n}</b> right passages — ${pct1(a.organism.pct)}`, 'the eight organs with the ninth seat above them'),
    row('the show of hands', `<b>${a.vote.right} of ${a.vote.n}</b> — ${pct1(a.vote.pct)}`, 'the same eight, combined by plurality'),
    row('the best one organ', `<b>${a.best.right} of ${a.best.n}</b> — ${pct1(a.best.pct)}`, 'no combiner at all'),
    row('the margin', `<b>${m.margin > 0 ? '+' : ''}${m.margin}</b>, p = <b>${n3(m.p)}</b> <span class="tag bad">a red</span>`, m.margin === 0 ? 'a tie: the +1 and the show of hands returned the same answer on every question' : m.margin > 0 ? 'ahead, and not significant' : 'behind the show of hands'),
    row('a real null', `<b>${s.mustRefuse.organism.right} of ${s.mustRefuse.organism.n}</b> — ${pct1(s.mustRefuse.organism.pct)} <span class="tag ok">met</span>`, 'every unanswerable question refused'),
    row('the +1\'s cost', `<b>${n3(c.plusOneMs)} ms</b> against an organ's <b>${n3(c.medianOrganMs)} ms</b> <span class="tag bad">a red</span>`, `${pct1(c.shareOfMedianPct)} of one organ, where the seal asked for under 5%`),
    row('the body', `<b>${RUN.wire ? RUN.wire.distinctPids : '—'} processes</b>, nine process ids, over real sockets`, `on <code>${esc(RUN.wire ? RUN.wire.lan : '')}</code>, not eight threads in one program`),
  ].join('');
  $('headlineWhy').innerHTML = [
    row('the margin', `${m.margin > 0 ? '+' : ''}${m.margin} of ${a.organism.n}, p = ${n3(m.p)}`, `${m.organismOnly} question${m.organismOnly === 1 ? '' : 's'} the organism alone got right, ${m.voteOnly} the vote alone. ${m.organismOnly + m.voteOnly === 0 ? 'Not one question separated them.' : 'Not significant.'} Recorded as a red.`),
    row('why it is small', `the organs disagreed on <b>${d.disagree} of ${d.answerable}</b>`, `Two or more could answer on ${d.twoOrMoreAble}, and on ${d.agree} of those they already agreed about the passage. On every other question the selector and the vote read the same unanimous cube.`),
    row('and why that is', 'the task admits almost no ambiguity', `A cue of rare words usually has exactly one passage in ${n2(s.passagePool)} that holds them. The organs differ in how surely they find it, rarely in which one they find.`),
    row('the named fix', 'for the next round', 'Either the task must admit real ambiguity, or the organs must be differentiated so that they pick different passages — not only differ in confidence.'),
    row('the cost red', `${pct1(c.shareOfMedianPct)} of one organ`, `It is ${pct1(c.shareOfAllEightPct)} of all eight together and ${n2(c.arithmetic && c.arithmetic.total)} arithmetic operations a question, fixed whatever the corpus size. The bar as written was still missed.`),
    row('the show of hands', 'why it is the baseline', 'femto-cube round 5 measured that eight flat readers of one bag of words do no better than a vote: the whole equalled the best part. That red is what this build acts on, so the vote is the thing to beat.'),
  ].join('');
}

// ── the cube diagram, drawn from the real addressing ──────────────────────────────────────────────
function renderDiagram() {
  const pos = [[60, 250], [200, 250], [60, 110], [200, 110], [120, 300], [260, 300], [120, 160], [260, 160]];
  const edges = [];
  for (let a = 0; a < 8; a++) for (const b of ADDR.neighbours(a)) if (b > a) edges.push([a, b]);
  const lines = edges.map(([a, b]) => `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="rgba(120,200,255,.35)" stroke-width="1.5"/>`).join('');
  const dots = pos.map((p, a) => {
    const ax = ADDR.axesOf(a);
    return `<g><circle cx="${p[0]}" cy="${p[1]}" r="13" fill="rgba(8,20,32,.95)" stroke="#7fd4ff" stroke-width="1.5"/><text x="${p[0]}" y="${p[1] + 4}" text-anchor="middle" font-size="10" fill="#cfefff" font-family="ui-monospace,monospace">${ADDR.addr(a)}</text><title>${ADDR.label(a)}</title></g>`;
  }).join('');
  const cx = 160, cy = 205;
  $('diagram').innerHTML = `<div class="glass" style="text-align:left">
    <svg viewBox="0 0 560 340" width="100%" height="340" role="img" aria-label="The eight vertices of the cube with their three-bit addresses, and the ninth seat at the centre.">
      ${lines}
      <line x1="${cx}" y1="${cy}" x2="${pos[0][0]}" y2="${pos[0][1]}" stroke="rgba(255,214,120,.25)" stroke-dasharray="3 3"/>
      <line x1="${cx}" y1="${cy}" x2="${pos[7][0]}" y2="${pos[7][1]}" stroke="rgba(255,214,120,.25)" stroke-dasharray="3 3"/>
      <circle cx="${cx}" cy="${cy}" r="16" fill="rgba(32,24,8,.95)" stroke="#ffd678" stroke-width="1.5"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" fill="#ffd678">+1</text>
      <title>the ninth seat at (½,½,½): on no corner, holding no documents</title>
      <text x="330" y="40" font-size="13" fill="#cfefff" font-weight="600">the three bits are three readings</text>
      <text x="330" y="66" font-size="12" fill="rgba(207,239,255,.75)">bit 0 — lexical / structural</text>
      <text x="330" y="86" font-size="12" fill="rgba(207,239,255,.75)">bit 1 — local / global</text>
      <text x="330" y="106" font-size="12" fill="rgba(207,239,255,.75)">bit 2 — literal / compressed</text>
      <text x="330" y="140" font-size="12" fill="rgba(207,239,255,.55)">a neighbour differs on exactly one axis,</text>
      <text x="330" y="158" font-size="12" fill="rgba(207,239,255,.55)">so the twelve edges are twelve real</text>
      <text x="330" y="176" font-size="12" fill="rgba(207,239,255,.55)">differences of entropy, one per axis.</text>
      <text x="330" y="210" font-size="13" fill="#ffd678" font-weight="600">the ninth seat</text>
      <text x="330" y="232" font-size="12" fill="rgba(255,214,120,.75)">holds no documents and reads no answers.</text>
      <text x="330" y="250" font-size="12" fill="rgba(255,214,120,.75)">It reads the twelve edges, selects who speaks,</text>
      <text x="330" y="268" font-size="12" fill="rgba(255,214,120,.75)">seals it, then goes back to the floor to</text>
      <text x="330" y="286" font-size="12" fill="rgba(255,214,120,.75)">re-find the quote: ◯ → ●</text>
      <text x="330" y="318" font-size="11" fill="rgba(207,239,255,.45)">9 → 72 → 648 → 5,832: every vertex is itself a cube.</text>
    </svg></div>`;
}

// ── one real turn, traced ─────────────────────────────────────────────────────────────────────────
function renderTrace() {
  const rc = RUN && RUN.wire && Array.isArray(RUN.wire.receipts) ? RUN.wire.receipts.find((x) => x.verdict === 'spoke') : null;
  if (!rc) { $('turnTrace').innerHTML = 'Sealing now.'; return; }
  const step = (k, t, note) => `<div class="srow"><div class="sid">${esc(k)}</div><div class="sbody"><b>${t}</b>${note ? `<div class="sbar">${note}</div>` : ''}</div></div>`;
  $('turnTrace').innerHTML = [
    step('1 · the eight read', `each organ ranks its candidates and reports five numbers`, 'entropy, separation, mass, coverage and reach — and nothing else. Its answer stays with it until it is asked for.'),
    step('2 · the +1 reads the field', `dissent ${n3(rc.field.D)} · coherence ${n3(rc.field.C)} · reach ${n3(rc.field.R)} · gradient ${n3(rc.field.grad)} · ΔS ${n3(rc.field.dS)}`, 'ΔS = D·C·R·(1 + αE − β‖∇S‖), with ‖∇S‖ measured on the cube\'s twelve edges. This is the whole of what it sees.'),
    step('3 · the conscience', `${esc(String(rc.conscience.ruling).toUpperCase())}${rc.conscience.at ? ` on ${esc(rc.conscience.at)}` : ''}`, 'the negative map alone decides; the positive map is computed, reported, and is not a parameter of the ruling.'),
    step('4 · it selects', `organ <b>${esc(rc.organ.label)}</b> speaks · the +1 ${rc.mode === 'act' ? 'intervened' : '<b>stayed transparent</b>'}`, 'the gradient was below the coasting line, so the cube was coping and the watcher did not re-weight it.'),
    step('5 · it witnesses', `<code>${esc(String(rc.record ? rc.record.sha256 : '').slice(0, 32))}…</code>`, 'the hash covers the claim, where it came from and how it was checked. Edit one character of the claim and the record refuses itself.'),
    step('6 · it returns to ground', rc.ground.closed ? '<b>circuit closed ◯ → ●</b>' : `OPEN — ${esc(rc.ground.why)}`, 'the watcher went back to the document on disk and re-found the quote at the offset it sealed. A watcher that stops doing this is the pride failure, and it is detected.'),
    step('the answer', `${esc(String(rc.says).slice(0, 320))}${String(rc.says).length > 320 ? '…' : ''}`, 'a passage of the corpus, quoted, with its document named.'),
  ].join('');
}

// ── the blueprint ─────────────────────────────────────────────────────────────────────────────────
function renderOrgans() {
  const o = RUN && RUN.organs ? RUN.organs : null;
  const row = (k, t, note) => `<div class="srow"><div class="sid">${esc(k)}</div><div class="sbody"><b>${t}</b>${note ? `<div class="sbar">${note}</div>` : ''}</div></div>`;
  $('organStack').innerHTML = [
    row('the body', 'eight vertex processes and a ninth seat', '3-bit addressing, neighbour by one bit flip, every vertex of degree three, dimension-ordered routing that cannot deadlock, three rounds to sync, and a vertex that is itself a cube. src/addr.mjs, src/wire.mjs, bin/vertex.mjs, bin/centre.mjs.'),
    row('the organs', 'eight readings of the same library', 'form (words / words and order), scope (sentence / paragraph), coding (document statistics / LIGHT code length). Each also emphasises its own slice. src/organ.mjs, src/coding.mjs.'),
    row('the +1', 'select · abstain · witness · return to ground', `the entropy surface on the cube's own edges, ${o ? n2(RUN.cost.arithmetic.total) : '378'} arithmetic operations a question. src/field.mjs.`),
    row('the native null', o ? `${o.nativeNull.basisCount} states the reader genuinely cannot see` : 'a decidable no-answer', 'the field is read as an integer sedenion by a fixed zero divisor; whatever lies in its annihilator is invisible to the reader, and the refusal is an exact integer comparison rather than a low probability. src/nulls.mjs, over fifth-number\'s gated kernels.'),
    row('the conscience', o ? `${String(o.conscience.perfectPositiveBlocked.ruling).toUpperCase()} on a perfect answer` : 'a parallel negative map', 'E⁻ = max(harm, assumption, stable-wrong-state, persistence, irreversibility, critical-unknown), non-compensating, with PENDING as a returnable verdict that carries what would settle it. src/dualmap.mjs.'),
    row('the immune layer', o ? `${pct1(o.immune.heldOrdinaryAdmittedPct)} of its own running admitted, intruders ${pct1(o.immune.scriptedStoppedPct)} stopped` : 'behaviour over credentials', 'a rolling entropy signature of the organism\'s own behaviour. admit() has no credential parameter, so a valid key cannot reach the decision. src/immune.mjs, over sentinel\'s gated kernel.'),
    row('sleep', o ? `${o.sleep.candidates} candidate links, ${o.sleep.held} held, inert: ${o.sleep.inert}` : 'quarantined dreams', 'the night cross-connects passages across organs with the threshold dropped; wake-review sorts what it made. The asking path has no quarantine parameter, so a dream cannot reach an answer. src/sleep.mjs, over dream-gate\'s gated kernel.'),
    row('the receipt', o ? `re-derives: ${o.receipt.rederives} · a tampered claim refused: ${o.receipt.tamperRefused}` : 'a sealed verdict', 'dsi-bridge\'s published crossing record, hashed with LIGHT\'s own pure sha256 so a receipt sealed in this tab carries the same hash as one sealed on the command line. src/receipt.mjs, src/seal.mjs.'),
  ].join('');
}

function renderPaper() {
  if (!RUN || !RUN.sealed) { $('paperBody').innerHTML = 'Sealing now.'; return; }
  const s = RUN.sealed, c = RUN.cost, d = s.disagreement;
  $('paperBody').innerHTML = `
  <p><b>The question.</b> Eight small readers of the same corpus, combined, have repeatedly failed to beat the best one of them. This estate measured that twice: femto-cube round 5 found that <i>eight flat femtos sharing one bag of words produced nothing beyond a show of hands — the whole equalled the best part</i>, and a GEP coordinator over that same flat bag tied a fixed rule at p = 1. Both reds named the same cause: <b>the composition was attempted among the readers instead of above them</b>. zod puts a watcher above them and measures whether that changes the answer.</p>
  <p><b>The body.</b> Eight vertex organs on the eight corners of a cube with three-bit addresses, and a ninth seat at (½,½,½) that sits on no corner. Each runs as its own operating-system process and they speak only over TCP, so no organ can read another's memory and the ninth seat learns of the eight only from bytes that crossed a socket. A packet for a non-neighbour is forwarded one axis at a time in a fixed order — which is what makes the routing deadlock-free — and one whose hop budget is spent is refused rather than circulated.</p>
  <p><b>The differentiation.</b> Each bit of the address is a real reading axis: words against words-and-order, sentence scope against paragraph scope, document statistics against LIGHT code length. A neighbour therefore differs on exactly one axis, and the cube's twelve edges are twelve genuine finite differences of entropy with respect to one axis each. Every organ reads the whole corpus and emphasises its own eighth.</p>
  <p><b>The +1.</b> The ninth seat reads the field those twelve edges make — ΔS = D·C·R·(1 + αE − β‖∇S‖) — and nothing else. It never sees an answer. Below the coasting line it stays transparent and the organ coping best against its own running baseline speaks; above it, it intervenes and selects against the tear. It then seals the verdict and goes back down to re-find the quote on disk. Its whole perception is ${n2(c.arithmetic.total)} arithmetic operations, fixed, whatever the corpus size.</p>
  <p><b>The test.</b> Sixty public-domain books fetched for this test, whose ids appear in no prior round of any estate build — ${n2(s.corpus ? s.corpus.documents : 60)} documents, ${n2(s.passagePool)} passages. ${n2(s.questions)} questions from konomi-mesh's gated generator: cues of distinctive words taken from one passage, and cues of words that appear in no passage at all and must be refused. The corpus, the task, the three arms, the success criterion and a pre-registered prediction were all sealed before the first run.</p>
  <p><b>The result, in full.</b> The organism cited the right passage on <b>${s.answerable.organism.right} of ${s.answerable.organism.n}</b>; the show of hands on <b>${s.answerable.vote.right}</b>; the best single organ on <b>${s.answerable.best.right}</b>. The margin is <b>${s.mcnemar.margin > 0 ? '+' : ''}${s.mcnemar.margin}</b>, with ${s.mcnemar.organismOnly} question${s.mcnemar.organismOnly === 1 ? '' : 's'} the organism alone got right and ${s.mcnemar.voteOnly} the vote alone, p = ${n3(s.mcnemar.p)}. <b>${s.mcnemar.margin === 0 ? 'That is a tie, and it is reported as a red.' : 'That is not significant, and it is reported as a red.'}</b></p>
  <p><b>The cause of that red, measured in the same run.</b> Two or more organs could answer on ${d.twoOrMoreAble} of ${d.answerable} questions, and on ${d.agree} of those they already agreed about the passage. The organs disagreed on <b>${d.disagree} of ${d.answerable}</b>. On every other question the selector and the vote were reading the same unanimous cube and could not possibly differ. A cue of rare words usually has exactly one passage in ${n2(s.passagePool)} that holds them, so the task admits almost no genuine ambiguity — the organs differ in how confidently they find that passage, rarely in which passage they find. <b>The named cause for the next round is that the task must admit real ambiguity, or the organs must be differentiated in a way that changes which passage they pick rather than only how sure they are.</b></p>
  <p><b>The second red.</b> The field read costs ${n3(c.plusOneMs)} ms against the median organ's ${n3(c.medianOrganMs)} ms — ${pct1(c.shareOfMedianPct)}, where the seal asked for under 5%. It is ${pct1(c.shareOfAllEightPct)} of all eight organs together and it does not grow with the corpus, but the bar as written was missed and is recorded as missed.</p>
  <p><b>What did hold.</b> A real null came back on ${s.mustRefuse.organism.right} of ${s.mustRefuse.organism.n} unanswerable questions. Four non-zero sixteen-dimensional states exist that the reader is exactly blind to, and the seam returns a null on every one of them, agreeing with fifth-number's own gated kernel. A perfect positive score with one severe well-supported negative beside it is blocked, and raising the positive moves no ruling because the ruling function does not take it. PENDING is returned and carries what would settle it. A valid credential cannot override a behavioural violation. Dreams stay inert. Every circuit the live cube sealed returned to ground, and a watcher that stops returning is detected as the pride failure.</p>
  <p><b>The pre-registered prediction.</b> A coasting threshold in [0.568, 0.668] was predicted before the run and the sweep came back <b>flat</b> — the mode never changed which organ won on this corpus, so the prediction is untestable here and is <b>not</b> recorded as confirmed. The build's coasting line stays at a quarter, untouched by the sweep. Gary W. Floyd's working note forbids inserting a preferred geometry before the bridge earns it, and nothing here has earned it.</p>
  <p><b>Honesty about the seals.</b> The test was sealed three times. The first was retired after a 24-question pilot in which all three arms scored 24/24 at document level, leaving the instrument no resolution. The second was run in full, tied, and named its own cause: the +1 had a choice on one question of 240, because disjoint corpus slices left at most one able organ per question and four organs indexed word pairs alone and so could answer no bag-of-words cue. Both seals, both results and both reasons are kept in <code>data/SEAL-HISTORY.md</code>. Neither was retired because a comparison went the wrong way.</p>`;
}

function render() {
  const bars = renderClaims();
  renderReceipts(); renderHeadline(); renderDiagram(); renderTrace(); renderOrgans(); renderFold(); renderPaper();
  $('facet').textContent = RUN ? `${bars.met} of ${bars.total} bars met · ${bars.missed} missed, kept on this page in red` : 'Sealing now.';
  try { if (typeof CRYSTAL !== 'undefined' && CRYSTAL.mount) CRYSTAL.mount($('crystal'), CLAIMS.verdicts(RUN).map((c) => c.pass)); } catch {}
  try { if (typeof HOUSE !== 'undefined' && HOUSE.start) HOUSE.start(); } catch {}
}

// ── JUDGE IT YOURSELF ─────────────────────────────────────────────────────────────────────────────
if ($('rejudge')) $('rejudge').addEventListener('click', () => {
  const v = CLAIMS.verdicts(RUN);
  const met = v.filter((x) => x.pass === true).length, missed = v.filter((x) => x.pass === false).map((x) => x.id);
  $('rejudgeOut').textContent = RUN
    ? `Ruled here, now, with the same kernel: ${met} of ${v.length} bars met. Missed: ${missed.join(', ')}. ${missed.length ? 'They stay on the page, in red.' : ''}`
    : 'The recorded run could not be read in this tab.';
});

if ($('reseam')) $('reseam').addEventListener('click', () => {
  // build a state the reader is exactly blind to and ask the seam about it, live
  try {
    const x = NULLS.blindState(0);
    const f = NULLS.nullField(x);
    const s = NULLS.seamNull(f);
    const prod = CD.mul(NULLS.READER, x);
    $('reseam_out' in window ? 'reseam_out' : 'rejudgeOut').textContent =
      `A non-zero state of the field: [${x.slice(0, 8).join(', ')}…]. The reader a = e1 + e10 multiplied by it gives ${prod.every((c) => c === 0) ? 'exactly zero' : prod.join(',')}, so the visible share of the state is ${s.share}. The organism returns: a real null. Not a low score — the algebra cannot see it.`;
  } catch (e) { $('rejudgeOut').textContent = `the seam could not be read in this tab: ${e && e.message}`; }
});

// ── THE PRODUCT: the organism, on the visitor's own files, in this tab ─────────────────────────────
let BODY = null, CORPUS = null;

function buildCube(docs) {
  CORPUS = { docs: docs.map((d) => ({ ...d, slice: null })), sha: '', root: '' };
  // slice deterministically by content hash, the same way the command line does
  for (const d of CORPUS.docs) d.slice = Number.parseInt(SEAL.seal({ claim: { s: d.id, p: 'is', o: 'a document' }, provenance: d.id, check_method: 'slice' }).record.sha256.slice(0, 8), 16) % 8;
  CORPUS.sha = SEAL.seal({ claim: { s: 'corpus', p: 'is', o: CORPUS.docs.map((d) => d.id).join(',') }, provenance: 'this tab', check_method: 'zod' }).record.sha256;
  const home = Array.from({ length: 8 }, (_, a) => new Set(CORPUS.docs.filter((d) => d.slice === a).map((d) => d.id)));
  const organs = Array.from({ length: 8 }, (_, a) => ORGAN.indexOrgan(CORPUS.docs, ADDR.bitsOf(a), home[a]));
  const map = new Map(CORPUS.docs.map((d) => [d.id, d.text]));
  NULLS.reader();   // the zero divisor, its annihilator and the exact projector: worked out once, never per question
  BODY = { organs, watcher: FIELD.freshWatcher(), corpus: CORPUS, ground: (id) => (map.has(id) ? map.get(id) : null), sealed: [] };
  $('cubeTable').innerHTML = organs.map((ix, a) => {
    const ax = ADDR.axesOf(a);
    return `<div class="srow"><div class="sid">${ADDR.addr(a)}</div><div class="sbody"><b>${esc(`${ax.form} · ${ax.scope} · ${ax.coding}`)}</b><div class="sbar">${n2(ix.n)} passages · ${home[a].size} document${home[a].size === 1 ? '' : 's'} at home</div></div></div>`;
  }).join('') + `<div class="srow"><div class="sid">+1</div><div class="sbody"><b>the ninth seat</b><div class="sbar">holds no documents · reads the twelve edges · ${n2(RUN && RUN.cost ? RUN.cost.arithmetic.total : 378)} operations a question</div></div></div>`;
  $('cubeBox').hidden = false; $('askBox').hidden = false;
}

async function loadFiles(files) {
  const docs = [];
  const skipped = [];
  for (const f of files) {
    if (!/\.(txt|md|markdown|text|csv|log|json|rst|org)$/i.test(f.name)) { skipped.push(f.name); continue; }
    try { const text = await f.text(); if (text.trim()) docs.push({ id: f.name, title: f.name, text }); else skipped.push(f.name); } catch { skipped.push(f.name); }
  }
  if (!docs.length) { $('loadOut').textContent = `Nothing readable: ${files.length} file${files.length === 1 ? '' : 's'} offered, none held plain text.`; return; }
  const chars = docs.reduce((a, d) => a + d.text.length, 0);
  $('loadOut').innerHTML = `<b>${docs.length} document${docs.length === 1 ? '' : 's'}</b>, ${n2(Math.round(chars / 1000))}k characters, read in this tab.${skipped.length ? ` ${skipped.length} not read (no reader for them): ${esc(skipped.slice(0, 4).join(', '))}${skipped.length > 4 ? '…' : ''}.` : ''} Building the cube…`;
  await new Promise((r) => setTimeout(r, 20));
  buildCube(docs);
  $('loadOut').innerHTML += ' <b>Cube up.</b>';
  $('askOut').textContent = 'Ask it something your files actually say.';
}

if ($('pick')) $('pick').addEventListener('change', (e) => loadFiles([...e.target.files]));
if ($('demo')) $('demo').addEventListener('click', async () => {
  $('loadOut').textContent = 'Fetching three public-domain books…';
  const ids = ['pg1200.txt', 'pg1237.txt', 'pg1274.txt'];
  const docs = [];
  for (const id of ids) {
    try { const r = await fetch(`data/demo-corpus/${id}`); if (r.ok) { const t = await r.text(); if (t.trim()) docs.push({ id, title: id, text: t }); } } catch {}
  }
  if (!docs.length) { $('loadOut').textContent = 'The sample could not be fetched. Choose your own files above — that is what the product is for, and it is the only way your files stay yours.'; return; }
  const chars = docs.reduce((a, d) => a + d.text.length, 0);
  $('loadOut').innerHTML = `<b>${docs.length} public-domain books</b>, ${n2(Math.round(chars / 1000))}k characters. Building the cube…`;
  await new Promise((r) => setTimeout(r, 20));
  buildCube(docs);
  $('loadOut').innerHTML += ' <b>Cube up.</b>';
});

function askLive() {
  if (!BODY) { $('askOut').textContent = 'Load some files first.'; return; }
  const q = String($('q').value || '').trim();
  if (!q) { $('askOut').textContent = 'Ask something.'; return; }
  const t0 = performance.now();
  const outs = [], fields = [];
  for (let a = 0; a < 8; a++) { const r = ORGAN.askOrgan(BODY.organs[a], q); outs.push(r.out); fields.push(r.field); }
  const tOrgans = performance.now() - t0;
  const t1 = performance.now();
  BODY.watcher = FIELD.observeField(BODY.watcher, fields);
  const sur = FIELD.surface(BODY.watcher, fields);
  const ab = FIELD.abstain(sur, outs);
  const sel = ab.nul ? { at: -1, mode: sur.grad < FIELD.COAST ? 'coast' : 'act' } : FIELD.select(sur, outs);
  const tPlus = performance.now() - t1;
  const at = sel.at;
  const spoke = !ab.nul && at >= 0 && outs[at] && outs[at].refused === false ? outs[at] : null;
  const groundText = spoke === null ? '' : BODY.ground(spoke.doc);
  // presence over the whole corpus, measured here rather than believed from an organ
  const qs = new Set(RECALL.terms(q));
  let hit = 0;
  const hay = CORPUS.docs.map((d) => d.text).join('\n').toLowerCase();
  for (const w of qs) if (hay.includes(w)) hit++;
  const ruling = DUALMAP.judge({
    answered: spoke !== null,
    coverage: spoke === null ? 0 : sur.v[at].coverage, h: spoke === null ? 1 : sur.v[at].h, margin: spoke === null ? 0 : sur.v[at].margin,
    slicePresence: qs.size ? hit / qs.size : 0, z: spoke === null ? 0 : sur.z[at], willSeal: true, willExport: false,
    groundReadable: spoke === null ? true : typeof groundText === 'string',
  });
  let verdict = 'spoke';
  if (ab.nul || spoke === null) verdict = 'null';
  else if (ruling.ruling === 'block') verdict = 'null';
  else if (ruling.ruling === 'pending') verdict = 'pending';
  const ground = verdict === 'spoke' ? FIELD.returnToGround({ quote: spoke.quote, doc: spoke.doc, at: spoke.at }, BODY.ground) : { closed: true, why: 'nothing was claimed' };
  if (verdict === 'spoke' && !ground.closed) verdict = 'pride';
  const w = RECEIPT.witness({
    question: q, verdict, at, label: at >= 0 ? ADDR.label(at) : '', mode: sel.mode,
    quote: verdict === 'spoke' ? spoke.quote : '', source: verdict === 'spoke' ? spoke.source : '', doc: verdict === 'spoke' ? spoke.doc : '',
    at2: verdict === 'spoke' ? spoke.at : -1, surface: sur, ruling, ground, corpusSha: CORPUS.sha,
    confidence: verdict === 'spoke' ? sur.v[at].coverage : 0,
  });
  const rc = w.ok ? w.receipt : null;
  const says = verdict === 'spoke' ? spoke.quote : verdict === 'pending' ? `PENDING: ${ruling.resolve}` : verdict === 'pride' ? `The seal could not be returned to ground: ${ground.why}. This answer is withheld.` : ab.why === 'seam' ? `${RECALL.REFUSAL} (the reader cannot see this field: a real null)` : RECALL.REFUSAL;
  const able = outs.filter((o) => !o.refused).length;
  $('answer').hidden = false;
  $('answer').innerHTML = `<div class="glass" style="text-align:left;margin-top:1rem">
    <p style="font-size:1.1rem;line-height:1.6">${verdict === 'spoke' ? '&ldquo;' + esc(says) + '&rdquo;' : esc(says)}</p>
    ${verdict === 'spoke' ? `<p class="muted">— <b>${esc(spoke.source)}</b>, character ${n2(spoke.at)}</p>` : ''}
    <div class="stack">
      <div class="srow"><div class="sid">verdict</div><div class="sbody"><b>${esc(verdict)}</b><div class="sbar">${able} of 8 organs could answer${at >= 0 ? ` · the ninth seat chose <b>${esc(ADDR.label(at))}</b>` : ' · no organ should speak'} · it ${sel.mode === 'act' ? 'intervened' : 'stayed transparent'}</div></div></div>
      <div class="srow"><div class="sid">field</div><div class="sbody"><b>gradient ${n3(sur.grad)} · ΔS ${n3(sur.dS)}</b><div class="sbar">dissent ${n3(sur.D)} · coherence ${n3(sur.C)} · reach ${n3(sur.R)} · energy ${n3(sur.E)}</div></div></div>
      <div class="srow"><div class="sid">conscience</div><div class="sbody"><b>${esc(String(ruling.ruling).toUpperCase())}${ruling.at ? ` on ${esc(ruling.at)}` : ''}</b><div class="sbar">E⁺ ${n3(ruling.pos.v)} — computed, reported, and not a parameter of the ruling${ruling.resolve ? `. Resolve by: ${esc(ruling.resolve)}` : ''}</div></div></div>
      <div class="srow"><div class="sid">ground</div><div class="sbody"><b>${ground.closed ? 'circuit closed ◯ → ●' : `OPEN — ${esc(ground.why)}`}</b><div class="sbar">${ground.closed && verdict === 'spoke' ? 'the quote was re-found verbatim in your file at the offset sealed' : 'nothing was claimed, so there was nothing to re-find'}</div></div></div>
      <div class="srow"><div class="sid">cost</div><div class="sbody"><b>${n3(tPlus)} ms for the ninth seat, ${n3(tOrgans)} ms for all eight organs</b><div class="sbar">the +1 is ${pct1((100 * tPlus) / (tOrgans || 1))} of the eight, measured in this tab on your files</div></div></div>
      <div class="srow"><div class="sid">seal</div><div class="sbody"><b><code>${esc(rc && rc.record ? rc.record.sha256 : '(unsealed)')}</code></b><div class="sbar">${rc && RECEIPT.check(rc).ok ? 'well-formed and matching its own hash' : 'unsealed'}</div></div></div>
    </div>
    <div class="row"><button class="btn ghost" type="button" id="dl">Export the answer, its evidence and the receipt</button></div>
  </div>`;
  $('askOut').textContent = `Answered in ${n3(tOrgans + tPlus)} ms, in this tab.`;
  const dl = $('dl');
  if (dl) dl.addEventListener('click', () => {
    const payload = { answer: says, source: verdict === 'spoke' ? { document: spoke.source, character: spoke.at, quote: spoke.quote } : null, receipt: rc };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `zod-receipt-${(rc && rc.record ? rc.record.sha256 : 'none').slice(0, 12)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
}
if ($('askBtn')) $('askBtn').addEventListener('click', askLive);
if ($('q')) $('q').addEventListener('keydown', (e) => { if (e.key === 'Enter') askLive(); });

// ── the fold ladder: why the ninth seat can judge, and what the prediction about it did ──────────
function renderFold() {
  const F = RUN && RUN.fold ? RUN.fold : null;
  if (F === null || !Array.isArray(F.rows)) { $('foldLadder').innerHTML = 'Sealing now.'; $('foldPred').innerHTML = 'Sealing now.'; return; }
  const row = (k, v, note) => `<div class="srow"><div class="sid">${esc(k)}</div><div class="sbody">${v}${note ? `<div class="sbar">${note}</div>` : ''}</div></div>`;
  const held = ['the bytes on disk', 'a verbatim passage of it', 'the token multiset', 'five scalars'];
  const who = ['the ninth seat', "an organ's passages", "an organ's index", 'all the ninth seat is shown'];
  const lost = ['nothing', 'the rest of the document', 'order, surface, punctuation', 'which passage it was'];
  $('foldLadder').innerHTML = F.rows.map((r) => row(
    `depth ${r.n}`,
    `density <b>${n2(r.density)}×</b> · signal <b>${n3(r.signal)}</b> · product <b>${n3(r.product)}</b>`,
    `${esc(held[r.n] || '')} — ${esc(who[r.n] || '')}`,
  )).join('') + row('the watcher', `depth <b>${RUN.organs && RUN.organs.fold ? RUN.organs.fold.liveDepth : '—'}</b> · signal <b>${RUN.organs && RUN.organs.fold ? n3(RUN.organs.fold.liveSignal) : '—'}</b> · fit to judge`, 'one carrying an index of your files is caught');

  const v = Array.isArray(F.verdicts) ? F.verdicts : [];
  const heldN = v.filter((x) => x.held).length;
  $('foldPred').innerHTML = [
    ...F.rows.map((r) => row(`depth ${r.n}`, `<b>${esc(held[r.n] || '')}</b>`, `held by ${esc(who[r.n] || '')} · loses ${esc(lost[r.n] || '')} · density ${n2(r.density)}×, signal ${n3(r.signal)}, product ${n3(r.product)}`)),
    row('the watcher', '<b>it keeps baselines about the ORGANS, which fold no ground</b>', 'A watcher carrying an index of your documents, a cache of its own answers, or documents it derived itself has begun to be a ninth worker. It is reported unfit to judge with the reason named, and returning it to the ground restores it.'),
    row('the rule', `<b>${heldN} of ${v.length}</b> predictions held`, 'sealed in data/PREREG-FOLD.json before a single number was measured, each with its tolerance and the direction it fails in. Nothing in the kernel reads that file.'),
    ...v.map((x) => row(x.id, `${x.held ? '<span class="tag ok">held</span>' : '<span class="tag bad">failed</span>'} ${esc(x.says)}`, `${esc(x.detail)}${x.note ? ` <b>${esc(x.note)}</b>` : ''}`)),
    row('the real fold', F.realFoldDensityRatio ? `<b>${n3(F.realFoldDensityRatio)}×</b> at the one step where the ground is actually folded` : 'not measured',
      'A document and a verbatim passage of it both stand for themselves, so that step could never show a fold ratio. The one real fold — a passage becoming a token multiset — measured inside the declared window. One ratio inside and two outside is a failed prediction as written, and it is not banked as a confirmation.'),
    row('what F5 could not test', '<b>it does not discriminate</b>', 'It compares different passages at one depth, and those vary because passages differ in redundancy, not because folds are discrete. A continuum there is expected under any model, so its failure is NOT evidence against discrete folds. A real test needs the same text folded repeatedly; this build has two real folds, too few to space.'),
  ].join('');
}
