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

const lineSpecs = [
  {
    id: 'checks-from-behind',
    name: 'Checks From Behind',
    techniqueSummary:
      "Build a rook bridge to block checks from behind.",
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
      "Shift the bridge to block checks from the side.",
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
      "Rebuild the bridge against checks from the opposite flank.",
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
      "Two-file cutoff: the rook pawn still draws.",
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
      "Three-file cutoff: now the rook pawn wins.",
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
      "Make room to escape checks near the board’s edge.",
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
      "Dodge the checks and reach the Lucena setup.",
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
      "Find the only check that keeps the win.",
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

runCourse(courseSpec).then(({ shipped, dropped }) => {
  process.stderr.write(`\n=== ${courseSpec.title}: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const d of dropped) process.stderr.write(`  DROPPED: ${d.name} — ${d.droppedReason}\n`);
}).catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
