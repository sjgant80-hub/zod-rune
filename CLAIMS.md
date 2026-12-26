# The bars, and what the run said

Twenty-two pass marks, written down before the runs and frozen by the seal. **Nineteen met, three missed.** The misses stay here
and on the live page, in red, with the cause of each named — a red that names its own fault line is the output of a round and
is worth more than a flattering number.

The bars are `src/claims.mjs`, which is mutation-gated. The runs they read are `data/RESULT.json` (the sealed comparison),
`data/WIRE-RUN.json` (nine real processes), `data/ORGANS.json` (the null, the conscience, immunity, sleep, the receipt) and
`data/COST.json` (the ninth seat's cost, warm and measured on its own). `node scripts/build-run.mjs` rules on all eighteen;
the live page rules on them again in the visitor's own browser, with the same kernel.

## The sealed test

Sixty public-domain Project Gutenberg texts, fetched for this test, whose ids appear in no prior round of any estate build —
60 documents, 16.9 M characters, 12,056 paragraphs of 400 characters or more. 240 questions from konomi-mesh's gated
generator: cues of distinctive words taken from one passage, and cues of words that appear in no passage at all and must be
refused. The corpus, the task, the three arms, the success criterion and a pre-registered prediction were all fixed in
`data/SEALED-TEST.json` before the first run. Every seal this build wrote, and the reason each earlier one was retired, is in
`data/SEAL-HISTORY.md`; none was retired because a comparison went the wrong way, and the full numbers of each are kept.

## Met

| | bar | what the run said |
|---|---|---|
| **C1** | The cube is a cube | 8 vertices, diameter 3, syncs in three rounds, not in two |
| **C2** | It runs on real processes, not threads | 9 distinct process ids answered over sockets bound to 192.168.0.4 |
| **C3** | A packet hops, it is not dialled | 000→001 in 1, 000→011 in 2, 000→111 in 3; a spent hop budget refused |
| **C4** | The eight organs really do read differently | 2 distinct passage counts; sentence-scope organs hold 388,534 passages, paragraph-scope 50,757 |
| **C5** | A real null comes back | 80/80 unanswerable questions refused — 100% |
| **C6** | The null is the algebra's, not a string | 4 blind states, all non-zero, all exactly annihilated, all returning a null, all agreeing with fifth-number's gated kernel |
| **C7** | The circuit returns to ground | 3 circuits closed, 0 open; a quote absent from its source is detected |
| **C8** | A watcher that stops touching the floor is detectable | the pride failure is reported at 2 closed circuits in 22 seals |
| **C9** | A stranger can re-derive the verdict | re-derives on a fresh organism; one edited character is refused by the record's own hash |
| **C10** | A perfect answer does not buy back a severe failure | E⁺ 1.000 with `irreversible` at severity 0.70, support 1 → **BLOCK** |
| **C11** | Non-compensation is structural, not a weighting | raising E⁺ from nothing to perfect moved no ruling: `rule()` does not take it |
| **C12** | PENDING is returnable and says what would settle it | PENDING on `unknown` — resolve by: a readable source document |
| **C13** | A valid credential cannot override a behavioural violation | ISOLATE with no credential, ISOLATE with a perfect one — identical |
| **C14** | The immune layer admits its own running and stops what it has never seen | 100% of held-out ordinary running admitted; scripted and random intruders 100% stopped |
| **C15** | A dream is inert until wake-review passes it | the answer did not change under a pushed quarantine; all 4 bad dreams held, 4 of 64 flagged |
| **C19** | The instrument reads true at the ground | the product at depth 0 is **1.000000** — density 1.0000 × signal 1.0000 |
| **C20** | A reader at depth n holds more and hears less | density 1.00 → 1.00 → 1.54 → 27.12 rises; signal 1.000 → 1.000 → 0.241 → 0.017 falls |
| **C21** | The pre-registered fold prediction is reported whichever way it went | 1 of 5 held (F1); failed: F2, F3, F4, F5 — each with its numbers |
| **C22** | The watcher judges from the ground, and is caught when it stops | the live watcher sits at depth 0 and is fit; one carrying an index is caught; returning to ground restores it |

## Missed — three reds

### C16 · The +1 beats the show of hands — **MISSED**

**The bar:** on the fresh sealed test the organism cites the right passage on strictly more questions than the vote,
significant by an exact two-sided McNemar sign test at p < 0.05.

**The run:** organism **107/160**, vote **107/160**, best single organ **107/160**. Margin **0**. Discordant pairs: 0 in the
organism's favour, 0 against. p = 1.000. **A tie.**

**The cause, measured in the same run and reported as C18:** two or more organs could answer on 93 of the 160 answerable
questions, and on 86 of those they already agreed about which passage answers. **The organs disagreed on 7.** On every other
question the selector and the vote were reading the same unanimous cube and could not possibly differ — so the tie is
arithmetic, not a finding about watchers. A cue of rare words usually has exactly one passage in 12,056 that holds them: this
task admits almost no genuine ambiguity, so the organs differ in how surely they find that passage, rarely in which passage
they find.

**The named fix for the next round:** either the task must admit real ambiguity — questions where several passages are
plausible — or the organs must be differentiated in a way that changes *which* passage they pick, not only how sure they are
about the same one.

### C17 · The +1 costs a field read, not an inference — **MISSED**

**The bar:** the ninth seat's field read costs under 5% of one organ's inference, measured warm and on its own against the
median organ.

**The run:** 0.0475 ms against the median organ's 0.272 ms — **17.44%**. Against the cheapest organ, the hardest test of the
claim, **21.10%**. Against all eight organs together, 0.51%. The field read is **378 arithmetic operations** a question —
twelve edge differences, forty field scalars, six surface terms, a 16×16 integer projector, eight selection scores and
twenty-four baseline updates — and that number does not change with the corpus, while an organ's posting-list walk does.
Measured across corpora of 8, 15, 30 and 60 documents it stayed between 29% and 72% of one organ (`data/SCALING.json`),
because a cue of rare words walks short posting lists whatever the corpus size, so the organ does not get dearer either.

**It is cheap in absolute terms and it is not under 5% of one organ. The bar as written was missed and is recorded as missed.**

### C18 · The organs disagree often enough for a watcher to matter — **MISSED**

**The bar:** on at least a quarter of the answerable questions two or more organs can answer AND they do not already agree on
the passage — below that there is nothing above them to select.

**The run:** **7 of 160 — 4.4%.**

This is the cause of C16 and the single most useful number this round produced. A selector with nothing to select between
cannot beat a vote, and the vote has nothing to count either.

## The pre-registered prediction — untestable, and **not** confirmed

`data/SEALED-TEST.json` records, before the run, that the coasting threshold maximising the organism's citation accuracy would
fall in [0.568, 0.668]. The sweep over the stored field reads came back **flat**: the mode never changed which organ won on
this corpus, so the prediction could not be tested here. It is reported as untestable and **not** as confirmed. The build's
coasting line stays at a quarter, untouched by the sweep.

Gary W. Floyd's working note "Entropy-Address Equivalence as a Candidate Bridge to Spacetime Geometry," September 2026, §6
and §12, forbids choosing a weighting metric because it makes a desired result appear, and forbids inserting a preferred
geometry before the underlying bridge has earned it. Nothing here has earned it.

## The gate

`node scripts/gates.mjs --witness <path to witness.mjs>` — every gated file CLEAN, recorded in `data/gates.json`.

The gate earned its keep on this build. A surviving mutant on the shingle separator meant no test could tell one marker from
another; the test written to kill it — *a lexical organ cannot tell two orderings of the same words apart and a structural one
can* — then failed on the real code. The four structural organs had been joining word pairs with an underscore, which
the-weave's tokeniser strips, so word order never reached the index and those organs were secretly lexical ones. Fixing it
**lowered** the headline from 140/160 to 107/160, because weighting adjacency genuinely hurts on a bag-of-rare-words cue. The
earlier number is kept at `data/RESULT-structural-bug.json` and is not quoted as a result anywhere, because it was measured on
a cube that was not the cube the seal describes.

## The fold ladder — why the ninth seat can judge at all

The substrate claim, in one line: **a reader at depth n holds more and hears less.** The eight organs are FOLDED — they hold
indexes, which are dense, cheap and lossy. The ninth is UNFOLDED — it holds the documents themselves. That is what makes the
observer fit to judge, and it is not that it is cleverer than the organs: it is **less folded** than they are, so it still
holds signal they have spent. `returnToGround` is therefore not a courtesy. It is the watcher going back to **depth zero**,
the only depth at which the ground can be checked.

Four depths, each a real thing a real process really holds, with two numbers measured by different means — density by
counting, signal by actually attempting the reconstruction and seeing what came back:

| depth | what is held | by | density | signal | product |
|---|---|---|---|---|---|
| 0 | the bytes on disk | the ninth seat | 1.00× | 1.000 | **1.000000** |
| 1 | a verbatim passage | an organ's passages | 1.00× | 1.000 | 1.000 |
| 2 | the token multiset | an organ's index | 1.54× | 0.241 | 0.371 |
| 3 | five scalars | all the ninth seat is shown | 27.12× | 0.017 | 0.448 |

### What was predicted before any of it was measured — and what the measurement said

`data/PREREG-FOLD.json`, sealed `ac975453d19b6c9b…` before a single number existed, five predictions each with its
tolerance and the direction it fails in. **Nothing in `src/` reads that file.** One held.

- **F1 HELD.** At depth zero the product reads **1.000000**, inside a thousandth. The instrument is right, which is the only
  reason the rest is worth reading.
- **F2 FAILED.** The product does not hold at 1 beyond the ground: 1.0000, 1.0000, 0.3713, 0.4479, drifting **−0.5521** from
  depth 0 to depth 3. The invariant is not invariant on this measurement.
- **F3 FAILED as written** — and the detail matters. Measured density ratios 1.000, 1.540, 17.612 against 1.618 ± 0.25. The
  first step, depth 0 to 1, **could never have shown a fold ratio**: a document and a verbatim passage of it both stand for
  themselves, so 1.000 was arithmetic, not evidence. The one step where the ground is really folded — a passage becoming a
  token multiset — measured **1.540, inside the declared window**. One ratio inside and two outside is a failed prediction,
  and the one that is inside is reported precisely and **is not banked as a confirmation**.
- **F4 FAILED.** Signal ratios 1.000, 0.241, 0.069 against 0.618 ± 0.1. Not close.
- **F5 DOES NOT DISCRIMINATE, and that is a fault in the prediction rather than a result.** It compares the densities of
  hundreds of *different passages at one depth*, and those vary because passages differ in redundancy, not because folds are
  discrete. A continuum there is expected under any model whatever, so its failure is **not** evidence against discrete folds
  and is not reported as any. A real discreteness test needs the same text folded repeatedly; this build has two real folds,
  too few to space.

### The abstain rule derived from depth — measured, and NOT given the floor

The pre-registration also declared how much of the ground each class of question needs. Run against zod's own sealed data, a
rule derived from those figures **would have discarded 68 correct answers to prevent 6 incorrect ones.** At depth 2 an index
holds 0.241 of the ground, and the pre-registration asked for 0.35 to 0.50 on three of the four answerable classes — which the
organs in fact answer at 100%. The figures were too high by about a factor of two.

So depth **reports** and grounding **decides**. `depthGate` runs on every turn and records what it would have decided, with
the signal available and the signal required, so a refusal can be audited against numbers nobody chose afterwards — and so can
an answer. Wiring it to decide would have shipped a worse product, and that is a measurement written into `data/FOLD.json`,
not a preference.

### The watcher's own depth is the pride failure, made measurable

The baselines the ninth seat keeps are about the **organs**, not the documents: they fold no ground, so it is still at depth
zero. A watcher that starts carrying an index of the corpus, a cache of its own answers, or documents it derived itself has
begun to be a ninth worker — and that is exactly the failure this estate has been circling under a dozen names. It is now
reported, with the reason named, and `toGround` unfolds it: **.618 as an operation**.
