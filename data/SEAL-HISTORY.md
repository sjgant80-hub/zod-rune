# Seal history — every seal this build wrote, and why

Gary W. Floyd's honesty line (Lumiea Systems Research Division — ThunderStruck Service LLC — "Entropy-Address Equivalence as a
Candidate Bridge to Spacetime Geometry," September 2026, §6 and §12) forbids choosing a metric because it makes a desired
result appear. A test may only be re-sealed for a reason that has nothing to do with which way a result went, and the reason
has to be written down. Both seals are kept in this folder; neither is deleted.

## Seal 1 — `763baeff4078515f…` (`SEALED-TEST-v1-ceiling.json`) — RETIRED, ceiling effect

Task: cite the right **document**. A 24-question pilot was run to check the instrument before the full run.

**The pilot result, in full: all three arms scored 24/24 — organism 100%, vote 100%, best single organ 100%, zero discordant
pairs.** With 60 documents and cues of two to six distinctive words, naming the document is trivial for any arm, so the test
has no resolution: it cannot separate the organism from the show of hands even in principle, because there is no headroom.

This is why it was retired, and the reason is stated before the replacement was run: an instrument that reads 100% for every
arm measures nothing. It was NOT retired because a comparison went the wrong way — there was no comparison to go either way.
The pilot numbers are above, unedited, so anyone can check that claim.

## Seal 2 — the live seal (`SEALED-TEST.json`) — passage-level citation

Task: cite the right **passage**. The cue is drawn from one passage of one document out of roughly twelve thousand passages,
and the answer is right when the quoted text actually overlaps that passage. Granularity-neutral: an organ reading at
sentence scope and an organ reading at paragraph scope are judged by whether their quote intersects the source passage, so
neither axis of the cube is favoured. Everything else — the corpus, the generator, the seed, the arms, the criterion and the
pre-registered prediction — is carried over unchanged.

No arm was run on seal 2 before seal 2 was written.

## Seal 2 — `894bed277f735bd8…` (`SEALED-TEST-v2-partition.json`) — RUN IN FULL, result kept, RETIRED as a configuration

Task: cite the right **passage** out of 12,056. Configuration: each organ held a DISJOINT eighth of the documents.

**The full result, unedited, in `data/RESULT-seal2-tie.json`:**

| arm | answerable (160) | must refuse (80) |
|---|---|---|
| organism (8+1) | 151 | 80 |
| vote (show of hands) | 151 | 80 |
| best single organ | 151 | 80 |

McNemar: 0 discordant either way, p = 1.000. **TIE. A red.**

**And the measurement that names its cause, from the same run:**

- questions where NO organ could answer at all: **231 of 240**
- questions with exactly one able organ: **8**
- questions with two or more able organs: **1**

**The +1 had a choice on one question out of two hundred and forty.** A selector with nothing to select between cannot beat a
vote, and the vote has nothing to count either, so all three arms return the same thing on every question and the tie is
arithmetic rather than a finding about watchers. Two causes compound, and both are visible in the organs' own behaviour without
looking at the arm comparison at all:

1. **Disjoint slices.** One document lives in exactly one organ's slice, so at most one organ can ever hold the passage a cue
   came from. Differentiating the organs by making them blind to each other's files removes the competition the ninth seat
   exists to arbitrate.
2. **A structural axis that could not answer.** The four organs with `form = structural` indexed adjacent word PAIRS only. A
   cue is a bag of rare words that are not adjacent in the source, so those four organs could not match any cue at all — and
   when the single organ holding the right document was one of them, nothing in the cube could answer. An axis that cannot
   answer any content query is a broken organ, not a reading axis.

Note that 151/160 on the answerable kinds in that table is an artefact and not an accuracy: the items handed to the question
generator carried no `id`, so the ground truth came back empty and a refusal scored as correct. The arms are still equal to
each other under it — the tie and the candidate counts above are real — but the 94.4% figure means nothing and is not quoted
anywhere as a result.

## Seal 3 — the live seal (`SEALED-TEST.json`) — the same test, the two faults fixed

Same corpus, same generator, same seed, same arms, same criterion, same pre-registered prediction. Three changes, each one
fixing a fault named above from the organs' own behaviour, none of them chosen by looking at which way an arm comparison went:

1. **Every organ reads the whole corpus**, and keeps its own slice as an EMPHASIS (`HOME_BOOST = 1.25`) rather than as
   blinkers. All eight are candidates for every question, so the ninth seat has something to select and the vote has something
   to count. The organs stay differentiated by their three reading axes and by which slice they hold at home.
2. **A structural organ reads words AND adjacent pairs**, the pairs weighted `ORDER_WEIGHT = 3`. It reads the same content as
   a lexical organ and is rewarded when the order matches too, which is what that axis was always supposed to mean.
3. **The question items carry their `id`**, so the ground truth is real and a refusal on an answerable question scores zero.

No arm was run on seal 3 before seal 3 was written. Seal 2's numbers above are not deleted and not restated as anything other
than what they are: a tie whose cause was measured.

## The mutation gate found that the organs were not doing what seal 3 says — and the numbers changed

Seal 3 says a structural organ reads "words AND adjacent pairs, pairs weighted ORDER_WEIGHT 3". It did not. The pairs were
joined with an underscore, and the index is built through the-weave's `terms`, which keeps only runs of letters and digits —
so `heron_stood` was split straight back into `heron` and `stood` before it ever reached a posting list. **The four structural
organs were secretly lexical ones**, differing from their lexical neighbours only in that shared words were counted three
times over.

Nothing in the arm comparison showed this. The mutation gate did: a surviving mutant on the shingle separator meant no test
distinguished one marker from another, and the test written to kill it — *a lexical organ cannot tell two orderings apart and
a structural one can* — failed on the real code.

The marker is now `q7q`, which survives that tokenisation, and the test holds the behaviour rather than the spelling.

**What it did to the numbers.** The run on the broken organs is kept at `data/RESULT-structural-bug.json`:

| | organism | vote | best single | discordant | p |
|---|---|---|---|---|---|
| organs secretly lexical | 140/160 | 139/160 | 139/160 | 1 / 0 | 1.000 |
| organs reading word order | 107/160 | 107/160 | 107/160 | 0 / 0 | 1.000 |

Accuracy **fell**, and the margin went from +1 to 0. Reading word order genuinely hurts on this task: a cue is a bag of rare
words that are *not* adjacent in the source, so weighting adjacency pulls a structural organ away from the passage the cue
came from. That is a real finding about the axis, not a regression to be hidden — and the reported result is the one measured
on organs that do what the seal says they do. The 140/160 is not quoted as a result anywhere, because it was measured on a
cube that was not the cube described.
