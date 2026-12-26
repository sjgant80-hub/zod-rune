# zod

**Live: https://sjgant80-hub.github.io/zod-rune/**

A sovereign distributed mind you run on your own machines. Eight organs read your own documents eight different ways; a ninth
seat above them reads the field they are in, decides which one speaks — or that none should — seals the verdict, and goes back
down to re-find the quote on your disk. No cloud, no key, no subscription, and nothing leaves the machines you own.

Every answer is a passage of your own files, quoted, with the document and the character offset named, and a receipt a
stranger can re-derive. A question your files cannot answer comes back as a real refusal, which is the most useful thing a
system like this can say.

```
node bin/zod.mjs up    --corpus ./my-documents      # nine processes come up
node bin/zod.mjs ask   "what do my files say about …" --export ./out
node bin/zod.mjs down
```

To put a vertex on a second machine, change one entry in the host map and run one command there:

```
node bin/zod.mjs up   --corpus ./my-documents --hosts "3=192.168.0.9" --self 192.168.0.4   # here
node bin/zod.mjs node 3 --corpus ./my-documents --hosts "3=192.168.0.9" --self 192.168.0.9 # there
```

## What it measured

One sealed test: sixty public-domain books fetched for it, 12,056 passages, 240 questions, with the corpus, the task, the
three arms, the success criterion and a pre-registered prediction all fixed before the first run
(`data/SEALED-TEST.json`). Nineteen of twenty-two bars met, three missed. The misses are on the page, in red, with the cause of
each named — a red that names its own fault line is the output of a round.

| | result |
|---|---|
| the organism (8+1, field read) | 107 of 160 right passages |
| the show of hands (the same eight, voting) | 107 of 160 |
| the best single organ, no combiner | 107 of 160 |
| **margin** | **0, p = 1.000 — a tie. A RED.** |
| a real null on the unanswerable | 80 of 80 |
| the ninth seat's field read | 0.048 ms against an organ's 0.272 ms — **17.4% of one organ, where the seal asked for under 5%. A RED.** |
| the organs disagreed about the passage | **7 of 160 questions. A RED, and the cause of the first one.** |
| the instrument at the ground | product reads 1.000000 — the fold ladder is measurable |
| the watcher's own depth | 0, signal 1.000, fit to judge; one carrying an index is caught |

**Why the tie.** Two or more organs could answer on 93 of 160 questions, and on 86 of those they already agreed about which
passage answers. The organs disagreed on 7. On every other question the selector and the vote were reading the same unanimous
cube and could not possibly differ, so the tie is arithmetic rather than a finding about watchers. A cue of rare words usually
has exactly one passage in 12,056 that holds them: the task admits almost no ambiguity, so the organs differ in how surely
they find that passage, rarely in which passage they find. **The named cause for the next round: the task must admit real
ambiguity, or the organs must be differentiated so that they pick different passages rather than only differ in confidence.**

## Why the ninth seat can judge at all — and what the fold prediction did

Not because it is cleverer than the organs. **Because it is less folded.** Every fold between your documents and what a
reader holds buys density and spends signal. The eight hold indexes — dense, cheap, lossy. The ninth holds the documents, so
it still holds signal the organs have spent, and `returnToGround` is it going back to **depth zero**, the only depth at
which the ground can be checked.

| depth | what is held | by | density | signal | product |
|---|---|---|---|---|---|
| 0 | the bytes on disk | the ninth seat | 1.00× | 1.000 | **1.000000** |
| 1 | a verbatim passage | an organ's passages | 1.00× | 1.000 | 1.000 |
| 2 | the token multiset | an organ's index | 1.54× | 0.241 | 0.371 |
| 3 | five scalars | all the ninth seat is shown | 27.12× | 0.017 | 0.448 |

Density is counted; signal is found by attempting the reconstruction and counting what comes back. They are measured by
different means on purpose: a density defined as one over a signal would make their product 1 by arithmetic and prove nothing.

**Five predictions were sealed in `data/PREREG-FOLD.json` before a single number was measured, and nothing in `src/`
reads that file. One held.** The instrument check held exactly — depth zero reads 1.000000. The product invariant failed,
drifting −0.5521 across the ladder. The density-ratio prediction failed as written, though the one step where the ground is
really folded measured 1.540, inside the declared window of 1.618 ± 0.25 — reported precisely and **not banked as a
confirmation**. The signal-ratio prediction failed. And the discreteness test **does not discriminate**: it compares
different passages at one depth, which is continuous under any model, so its failure is not evidence against discrete folds
and is not reported as any. That last one is a fault in the prediction, not a result, and it is written down as such.

**An abstain rule derived from depth was measured and then refused the floor.** Run against zod's own sealed data it would
have discarded 68 correct answers to prevent 6 incorrect ones. Depth reports; grounding decides. Every verdict records the
depth it was read at, the signal available and the signal required, so a refusal can be audited — and so can an answer.

## What held

- **The body is real.** Nine operating-system processes, nine process ids, talking only over TCP sockets bound to this
  machine's LAN address. No node can read another's memory. A packet for a non-neighbour is forwarded one axis at a time —
  000 → 001 → 011 → 111, three hops, each a separate process answering — and one whose hop budget is spent is refused rather
  than circulated.
- **The eight really read differently.** Three reading axes, one a bit of the address: words or words-and-order, sentence
  scope or paragraph scope, document statistics or LIGHT code length. A lexical organ cannot tell two orderings of the same
  words apart; a structural one can.
- **The null is the algebra's.** Four non-zero sixteen-dimensional states exist that the reader is exactly blind to, and the
  seam returns a null on every one, agreeing with fifth-number's own gated kernel. A softmax that must sum to one cannot
  refuse; this can.
- **The conscience cannot be bought.** A perfect positive score with one severe, well-supported negative beside it is
  BLOCKED, and raising the positive moves no ruling, because the ruling function does not take it. PENDING is returned and
  carries what would settle it.
- **Behaviour outranks credentials.** The same deviating behaviour judged with no credential and with a perfect one returns
  the identical verdict. `admit()` takes a window and a signature; there is no credential parameter to argue with.
- **Dreams are inert.** The night cross-connects passages across organs with the threshold dropped; wake-review holds every
  one that is wrong in a way it checks for. The asking path has no quarantine parameter, so a dream cannot reach an answer.
- **The circuit returns to ground.** Every verdict the live cube sealed was re-found verbatim in its source document on disk.
  A watcher that stops doing that is detected as the pride failure — and now measurably: a watcher carrying an index of your
  documents, a cache of its own answers, or documents it derived itself is reported unfit to judge, with the reason named.

## Run it yourself

```
node scripts/seal-test.mjs      # re-seal the test (the corpus ids are in data/SEALED-TEST.json)
node scripts/run-sealed.mjs     # the headline comparison
node scripts/measure-cost.mjs   # the ninth seat's cost, warm and on its own
node scripts/seal-fold.mjs      # seal the fold predictions (refuses to overwrite one that exists)
node scripts/measure-fold.mjs   # the fold ladder, and the predictions reported against it
node scripts/run-organs.mjs     # the null, the conscience, immunity, sleep, the receipt
node scripts/run-wire.mjs --routed   # nine real processes, and a packet that hops
node scripts/build-run.mjs      # rule on all eighteen bars
node --test test/*.test.mjs     # 237 tests
```

The mutation gate is the only arbiter of done here: `node scripts/gates.mjs --witness <path to witness.mjs>`. Every gated
file is CLEAN. The gate found a real bug while this was being built — the structural organs were silently reading as lexical
ones — and `data/SEAL-HISTORY.md` records it, along with every seal this build wrote and why each was retired.

## What this is built with, and who made what

> Powered by the Konomi architecture, created by Thomas Frumkin.

> DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.

zod is this estate's own build. The body it stands in is Thomas Frumkin's Konomi architecture: eight vertices and a silent
centre, neighbour by one bit flip, dimension-ordered routing, three rounds to sync, a vertex that is itself a cube, and the
ladder 9 → 72 → 648 → 5,832. That architecture left the ninth seat for an observer; this build fills it.

The mathematics of how a watcher reads a field and when it should act is drawn on and credited in full where it is used:

- Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "The Laws of Entropy-Time: Rewriting
  Thermodynamics with the Guided Entropy Principle," February 2026 — the core form ΔS = D·C·R·(1 + αE − β‖∇S‖), which the
  ninth seat reads on the cube's own twelve edges.
- Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "GEP Plasma Architecture," March 2026 — the
  coasting rule: stay transparent while the system self-organises, intervene only on a steepening gradient.
- Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "From GEP Stabilization to Dual-Map Ethical
  Reasoning," Derivation v0.2 — the parallel negative map and its non-compensating aggregator.
- Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "GEP-Based Security: Behavioral Entropy
  Signatures for Cybersecurity and DevOps," 2025 — behaviour authoritative over identity.
- Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Dream State Architecture," 2025 — the
  two-phase night and its wake-state review.
- Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Entropy-Address Equivalence as a Candidate
  Bridge to Spacetime Geometry," September 2026, §6 and §12 — the honesty line this build is held to: no weighting metric is
  chosen because it makes a desired result appear, and no preferred geometry is inserted before the underlying bridge has
  earned it. The pre-registered prediction in `data/SEALED-TEST.json` is recorded before the run, reported whether it holds or
  fails, and is not permitted to change the build. It came back **untestable** on this corpus, and is **not** recorded as
  confirmed.

Neither body of work is co-author of zod, and zod is not an implementation of either. The right description is: the estate's
organism, standing in Thomas Frumkin's architecture, drawing on Gary W. Floyd's GEP and DSI.

Built from the estate's own gated organs, reused byte for byte and not rewritten: `the-weave` (grounded recall), `fifth-number`
(the Cayley-Dickson tower and the abstain seam), `femto-cube` (the entropy coordinator whose measured tie this build acts on),
`konomi-mesh` (the question generator), `sentinel` (behavioural entropy signatures), `dream-gate` (the wake-state review),
`dsi-bridge` (the crossing record), `LIGHT` (the codec), `witness` / proof-of-play (the mutation gate), `house-standard` (the
page). Where a vendored kernel could not be used directly — a browser has no `node:crypto`, and femto-cube's coordinator pulls
in a model chain this build never calls — the carried version is held by a test to answering identically to the original on
every input it is given (`test/seal.test.mjs`, `test/baseline.test.mjs`).

MIT licence, holder Simon Gant. Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).
