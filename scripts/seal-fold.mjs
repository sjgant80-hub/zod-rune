// seal-fold.mjs — PRE-REGISTERS WHAT THE FOLD LAW PREDICTS, before anything is measured. It writes
// data/PREREG-FOLD.json and refuses to overwrite one that already exists, because a prediction you can rewrite after seeing
// the numbers is not a prediction.
//
// What is predicted, and the only reason these numbers are allowed in the build at all: they are a PREDICTION THAT MAY FAIL.
// They set no parameter, no threshold and no weighting anywhere in src/. The depths in src/fold.mjs are four real artefacts
// that four real processes really hold; the measurements are counting and reconstruction; nothing in the measuring code knows
// what these figures are. If the measurement comes back against them it is reported against them, with the numbers.
//
// Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Entropy-Address Equivalence as a Candidate
// Bridge to Spacetime Geometry," September 2026, sections 6 and 12: no weighting metric is chosen because it makes a desired
// result appear, and no preferred geometry is inserted before the underlying bridge has earned it. This file is how that rule
// is kept here. The ratio below is written as a number with a tolerance and a stated direction of failure, and the build does
// not read it.
//
//   node scripts/seal-fold.mjs [--force]
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = fileURLToPath(new URL('../', import.meta.url));
const out = join(here, 'data/PREREG-FOLD.json');
const sha = (s) => createHash('sha256').update(s).digest('hex');

if (existsSync(out) && !process.argv.includes('--force')) {
  const have = JSON.parse(readFileSync(out, 'utf8'));
  console.log(`data/PREREG-FOLD.json already exists, sealed ${have.sealed} (${have.sha.slice(0, 16)}).`);
  console.log('A prediction that can be rewritten after the numbers are in is not a prediction. Not overwritten.');
  process.exit(0);
}

const prereg = {
  sealed: new Date().toISOString().slice(0, 10),
  build: 'zod',
  what: 'What the fold law predicts about zod\'s four measured depths. Written before any of it was measured. Allowed to fail.',
  the_claim: 'A reader at depth n holds more of the ground and hears less of it. Each fold between the ground and what a reader holds buys density and spends signal, in one fixed ratio and its reciprocal, so that the product of the two is the same at every depth.',

  depths: [
    { n: 0, name: 'document', holds: 'the bytes on disk', who: 'the ninth seat' },
    { n: 1, name: 'passage', holds: 'a verbatim unit of it', who: "an organ's passages" },
    { n: 2, name: 'posting', holds: 'the token multiset', who: "an organ's index" },
    { n: 3, name: 'field', holds: 'five scalars', who: 'what the ninth seat is shown' },
  ],

  how_measured: {
    density: 'bytes of ground represented divided by bytes held. A counting measure: no model and no estimate.',
    signal: 'bytes of the ground recovered by actually attempting the reconstruction, divided by the ground\'s own bytes. A reconstruction measure, never an assumption.',
    independence: 'The two are measured by different means on purpose. A density defined as one over a signal would make their product 1 by arithmetic and prove nothing.',
    sizes: 'All byte counts are LIGHT-compressed sizes (vendor/light, the Konomi architecture\'s lossless codec, created by Thomas Frumkin), so "bytes" means information and not storage padding.',
  },

  predictions: [
    {
      id: 'F1',
      says: 'At depth zero the product of density and signal reads exactly 1.',
      target: 1, tolerance: 0.001,
      fails_if: 'the product at depth 0 is outside 1 ± 0.001',
      note: 'THE INSTRUMENT CHECK, and it comes first. Depth 0 is the ground standing for itself and recovering itself whole: anything but 1.000 means the instrument is wrong before any other number is worth reading.',
    },
    {
      id: 'F2',
      says: 'The product of density and signal reads 1 at EVERY depth, not only at the ground.',
      target: 1, tolerance: 0.15,
      fails_if: 'the product at any measured depth is outside 1 ± 0.15, or drifts in one direction as depth rises',
      note: 'This is the invariant itself. A drift with depth is a failure and is to be reported as one, with the direction named.',
    },
    {
      id: 'F3',
      says: 'Consecutive densities stand in one fixed ratio, and that ratio is 1.618.',
      target: 1.618, tolerance: 0.25,
      fails_if: 'any consecutive density ratio is outside 1.618 ± 0.25',
      note: 'THE PREDICTION MOST LIKELY TO FAIL, and it is written down anyway. A token multiset is plausibly very much more than 1.6 times denser than the verbatim passage it came from; if the measured ratios come back at five or fifty, that is the answer and it is reported as the answer.',
    },
    {
      id: 'F4',
      says: 'Consecutive signal fractions stand in the reciprocal of that ratio, 0.618.',
      target: 0.618, tolerance: 0.1,
      fails_if: 'any consecutive signal ratio is outside 0.618 ± 0.1',
      note: 'The other half of F3. F3 and F4 can fail independently, and which of them fails is itself the finding.',
    },
    {
      id: 'F5',
      says: 'Achievable densities come out SPACED, at that same ratio, rather than along a continuum.',
      step: 1.618, tolerance: 0.3,
      fails_if: 'the measured densities are spread smoothly instead of clustering at spaced positions',
      note: 'THE CHEAP, BRUTAL DISCRIMINATOR. A fold is discrete — nothing half-folds — so the achievable densities should be spaced. A smooth continuum disproves the fold model directly, and this is deliberately run early and on many passages rather than on four depths, because four depths would cluster trivially.',
    },
  ],

  required_signal_by_question_class: {
    what: 'How much of the ground a reader must still hold to answer each class of question honestly. These are the figures the +1\'s ABSTAIN power is held to, and they are declared HERE, before the run, so that a refusal can be audited against a number nobody chose afterwards.',
    cue6: 0.20,
    cue3: 0.35,
    cue2: 0.50,
    gist: 0.50,
    foreign: 1.01,
    mixed: 1.01,
    note: 'A six-word cue pins a passage on less of the ground than a two-word cue does, so it needs less. The two classes that must be refused are set above 1 deliberately: no depth can ever hold more of the ground than the ground, so they can never be answered, which is the point of them.',
    fails_if: 'a question class is refused at a depth that demonstrably held enough signal to answer it, or answered at a depth that did not',
  },

  honesty: {
    rule: 'These figures set no parameter in src/. Nothing in the measuring code reads this file. They are reported against the measurement whichever way it goes, and a failure is published with its numbers rather than quietly dropped.',
    cited: 'Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC — "Entropy-Address Equivalence as a Candidate Bridge to Spacetime Geometry," September 2026, sections 6 and 12.',
    what_a_red_is_worth: 'A measured red here is worth more than a comfortable green, because this prediction is cheap to run and hard to argue with either way.',
  },
};
prereg.sha = sha(JSON.stringify({ ...prereg, sha: undefined }));
writeFileSync(out, JSON.stringify(prereg, null, 2), 'utf8');
console.log(`SEALED before any measurement · data/PREREG-FOLD.json\nseal ${prereg.sha}`);
console.log(`${prereg.predictions.length} predictions, each with its tolerance and the direction it fails in.`);
console.log('Nothing in src/ reads this file.');
