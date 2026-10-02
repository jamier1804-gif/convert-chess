#!/usr/bin/env node
/**
 * scripts/courses/build-lucena.mjs
 *
 * Builds every line of "The Lucena Position" course in one run:
 * regenerates line 1 (for the new 4-checkpoint schema), then the 5 lines
 * approved after manual review of the line-planning search, plus an
 * "approach" line and a "mistake" line. Each start position is
 * tablebase-verified against its claimed result before anything else
 * happens — a line that doesn't check out is dropped, not shipped.
 */

import { runCourse } from './generate-course.mjs';
import { writeCourseJson } from './output.mjs';
import { applyLucenaPedagogy } from './lib/lucenaPedagogy.mjs';
import { applyLucenaCoachText } from './lib/lucenaCoachText.mjs';

const lineSpecs = [
  {
    id: 'checks-from-behind',
    name: 'Checks From Behind',
    techniqueSummary:
      "Build the classic Lucena bridge, shielding your king from rear checks so the pawn can promote.",
    distinctnessNote:
      "The baseline Lucena setup: pawn on a central file, the defending king cut off two files away, and the " +
      "defending rook checking from directly behind the pawn along its file. Every other line in this course " +
      "changes at least one of: the direction the defender checks from, which side the defending king is cut " +
      "off toward, the pawn's file (including the rook-pawn exception), or the winning idea required at the " +
      "key decision point.",
    startFen: '3K4/3P1k2/8/8/8/8/3r4/R7 w - - 0 1',
    pawnFile: 3,
    expectedResult: 'win',
  },
  {
    id: 'checks-from-the-side-same-side',
    name: 'Checks From the Side',
    techniqueSummary:
      "When checks come across the rank, reposition your rook to shield your king and keep the winning plan alive.",
    distinctnessNote:
      'Rook checks from the side (a rank, not the pawn\'s file), on the SAME side as the king\'s cutoff — a ' +
      'genuinely different first phase than "Checks From Behind" since the checks come from a different direction.',
    startFen: '3K4/3P1k2/8/8/8/6r1/8/R7 w - - 0 1',
    pawnFile: 3,
    expectedResult: 'win',
  },
  {
    id: 'checks-from-the-side-opposite-side',
    name: 'Checks From the Opposite Side',
    techniqueSummary:
      "Adapt the bridge when the rook checks from the opposite flank, where your king needs a different escape route.",
    distinctnessNote:
      'Rook checks from the side, OPPOSITE the king\'s cutoff direction — a third check-direction pattern distinct ' +
      'from both "Checks From Behind" and "Checks From the Side".',
    startFen: '5K2/3k1P2/8/8/8/7r/8/R7 w - - 0 1',
    pawnFile: 5,
    expectedResult: 'win',
  },
  {
    id: 'rook-pawn-draw',
    name: 'The Rook-Pawn Exception',
    techniqueSummary:
      "With only a two-file cutoff, there is no room to build the bridge and the defending king reaches the corner.",
    distinctnessNote:
      'A rook-pawn (a-file) with the king cut off only 2 files does NOT win — the only line in this course with ' +
      'a different expected result. Taught immediately before the next line as a direct contrast: same pawn, ' +
      'one more file of cutoff distance, opposite result.',
    startFen: 'K7/P1k5/8/8/8/8/r7/7R w - - 0 1',
    pawnFile: 0,
    expectedResult: 'draw',
  },
  {
    id: 'rook-pawn-win',
    name: 'The Rook-Pawn Exception — Just Enough Room',
    techniqueSummary:
      "Push the defending king one file farther away, creating just enough room to build the bridge and promote.",
    distinctnessNote:
      'Same pawn file and same rook style as "The Rook-Pawn Exception", only the cutoff distance differs (3 files ' +
      'instead of 2) — this is the exact boundary case where the result flips from draw to win.',
    startFen: 'K7/P2k4/8/8/8/8/r7/7R w - - 0 1',
    pawnFile: 0,
    expectedResult: 'win',
  },
  {
    id: 'beside-own-king',
    name: 'Checks From Beside Its Own King',
    techniqueSummary:
      "When the rook checks beside its own king near the board edge, create space before starting the bridge.",
    distinctnessNote:
      'Defending rook checks from directly beside its own king — a pattern that only produced real (non-trivial) ' +
      'content at the board edge; every central-file attempt at this placement was too easy to be worth teaching.',
    startFen: 'K7/P2kr3/8/8/8/8/8/7R w - - 0 1',
    pawnFile: 0,
    expectedResult: 'win',
  },
  {
    id: 'approach',
    name: 'Reaching the Position',
    techniqueSummary:
      "Dodge the defender’s checks and walk your king into position before beginning the Lucena bridge.",
    distinctnessNote:
      'The attacking king starts away from the queening square entirely (not yet in the standard setup) — every ' +
      'other line in this course begins with the king already in position. Verified: the tablebase\'s own best ' +
      'play spends its first several moves walking the king in and dodging checks before the familiar technique ' +
      '(cut off, king out, build the bridge) begins.',
    startFen: '8/3P1k2/8/2K5/8/8/3r4/R7 w - - 0 1',
    pawnFile: 3,
    expectedResult: 'win',
    maxPlies: 20,
  },
  {
    id: 'spot-the-check',
    name: 'Spot the Check',
    techniqueSummary:
      "At the critical moment, find the only rook check that preserves the win instead of letting it slip away.",
    distinctnessNote:
      'A short "spot the mistake" line starting 2 plies into the position (after 1.Re1 Rc2) — the tablebase ' +
      'confirms the tempting Re2 throws the win away, where the correct Rf1+ keeps it. A genuinely different start ' +
      'position from line 1\'s own opening move, not a relabeling of it.',
    startFen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 2 2',
    pawnFile: 3,
    expectedResult: 'win',
    maxPlies: 10,
  },
];

const courseSpec = {
  id: 'lucena-position',
  trackId: 'rook-endgames',
  title: 'The Lucena Position',
  description:
    'Rook and pawn vs rook, pawn one step from queening. The single most important rook-endgame technique — ' +
    'learn every situation where the winning method changes.',
  lineSpecs,
};

runCourse(courseSpec).then(({ courseJson, shipped, dropped, outPath }) => {
  applyLucenaPedagogy(courseJson);
  applyLucenaCoachText(courseJson);
  writeCourseJson(outPath, courseJson);
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
