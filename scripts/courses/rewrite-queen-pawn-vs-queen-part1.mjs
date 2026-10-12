#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-pawn-vs-queen.json,
 * PART 1: Levels 1-10 — the "draw" set. Traced every line's full move
 * sequence (including Black's replies) and found real variety, not one
 * mechanism:
 *  - Levels 1, 2, 3, 4, 7, 9: queens trade off almost immediately,
 *    collapsing into a plain king-and-pawn ending that Black's king
 *    blockades — sometimes it even goes on to simply capture the pawn
 *    outright once the shown line runs long enough (Levels 4, 5).
 *  - Levels 6, 10: no trade at all — an extended, genuinely inconclusive
 *    tug-of-war of checks and repositioning with both queens still on,
 *    illustrating why an extra pawn alone doesn't guarantee progress
 *    when the defending queen always has another check in hand.
 *  - Level 8: the pawn gets captured outright by Black's queen (Qxc5+)
 *    partway through — the "extra pawn" evaporates before it matters,
 *    and the queens trade off later anyway.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-pawn-vs-queen.json';

const REWRITES = {
  'draw-c5-pawn-queens-a5-c7-draw-1': {
    1: "Welcome to Queen and Pawn vs Queen — proof that an extra pawn, even with queens still on, is often nowhere near enough. Trading queens right here collapses this into a plain king-and-pawn ending, and Black's king is perfectly placed to blockade it forever. Play Qxc7+.",
    3: "Bringing the king across, but Black's king already has the pawn covered. Play Kb3.",
    5: "One more step. Play Ka3.",
    7: "Continuing to probe. Play Ka4.",
    9: "One more step. Play Kb3.",
    11: "Continuing. Play Kb2.",
    13: "One more attempt. Play Kc3.",
    15: "Trying the other side of the board. Play Kd4.",
    17: "Continuing. Play Kd5.",
    19: "One more step. Play Ke4.",
    21: "Back again — nothing changes. Play Kd4.",
    23: "One more try. Play Ke4.",
    25: "Continuing. Play Kf3.",
    27: "Back once more. Play Ke4.",
    29: "Still no way through — the blockade holds. Play Kd3.",
  },
  'draw-c5-pawn-queens-a5-c7-draw-2': {
    1: "Same trade — collapsing straight into a blockaded pawn ending. Play Qxc7+.",
    3: "Bringing the king across. Play Ka3.",
    5: "One more step. Play Ka4.",
    7: "Continuing. Play Kb4.",
    9: "One more attempt. Play Kc3.",
    11: "Continuing. Play Kb3.",
    13: "One more step. Play Kb4.",
    15: "Trying again. Play Kc3.",
    17: "Continuing. Play Kd4.",
    19: "One more step. Play Kc4.",
    21: "Continuing. Play Kb5.",
    23: "One more try. Play Ka4.",
    25: "Continuing. Play Kb5.",
    27: "With nothing else working, the pawn finally pushes — though the blockade holds regardless. Play c6.",
    29: "Still no way through. Play Ka4.",
  },
  'draw-c5-pawn-queens-a5-c7-draw-3': {
    1: "Check, repositioning the queen for a trade. Play Qa8+.",
    3: "Offering the trade directly. Play Qd5.",
    5: "Taking the queen. Play Qxd7+.",
    7: "With queens off, this is now a blockaded pawn ending. Play Kc3.",
    9: "Bringing the king across. Play Kd4.",
    11: "One more step. Play Kd5.",
    13: "Continuing. Play Ke5.",
    15: "Back again. Play Kd4.",
    17: "One more attempt. Play Kd3.",
    19: "Continuing. Play Kc4.",
    21: "One more step. Play Kc3.",
    23: "Continuing. Play Kb3.",
    25: "One more try. Play Ka4.",
    27: "Continuing. Play Kb5.",
    29: "The pawn finally pushes — though the blockade holds regardless. Play c6.",
  },
  'draw-c5-pawn-queens-a5-c7-draw-4': {
    1: "Same trade, collapsing into a blockaded pawn ending. Play Qxc7+.",
    3: "Bringing the king across. Play Kc3.",
    5: "One more step. Play Kb2.",
    7: "Continuing. Play Kb3.",
    9: "One more attempt. Play Ka3.",
    11: "Continuing. Play Ka4.",
    13: "One more step. Play Ka5.",
    15: "Back again. Play Ka4.",
    17: "Continuing. Play Kb5.",
    19: "With nothing else working, the pawn pushes. Play c6.",
    21: "Continuing to probe. Play Kb6.",
    23: "One more step. Play Ka5.",
    25: "Continuing. Play Kb4.",
    27: "One more try. Play Kb3.",
    29: "Still no way through — and moments later Black's king simply grabs the pawn outright. Play Ka3.",
  },
  'draw-c5-pawn-queens-a5-c8-draw-5': {
    1: "Check, forcing a trade. Play Qb6+.",
    3: "Taking the queen. Play Qxb7+.",
    5: "With queens off, bring the king across. Play Kc3.",
    7: "Pushing the pawn forward. Play c6.",
    9: "Continuing to march the king. Play Kb4.",
    11: "One more step. Play Kc5.",
    13: "Continuing. Play Kd5.",
    15: "One more attempt. Play Kd4.",
    17: "Trying the other side. Play Ke3.",
    19: "Continuing. Play Ke4.",
    21: "One more step. Play Ke5.",
    23: "Continuing. Play Kf6.",
    25: "One more try. Play Kf7.",
    27: "Back again. Play Kf6.",
    29: "Still no way through — Black's king already scooped up the pawn a few moves back. Play Ke6.",
  },
  'draw-c5-pawn-queens-a5-c8-draw-6': {
    1: "This time there's no trade — both queens stay on, checking and repositioning back and forth. Play Qa7.",
    3: "Repositioning. Play Qa3.",
    5: "Bringing the king in, though the queen checks make real progress difficult. Play Kb3.",
    7: "Check, gaining a tempo. Play Qa5+.",
    9: "Another check. Play Qa4+.",
    11: "Repositioning. Play Qc4.",
    13: "One more step for the king. Play Ka4.",
    15: "Repositioning again. Play Qb4.",
    17: "One more shift. Play Qb5.",
    19: "Continuing to march the king. Play Ka3.",
    21: "Repositioning once more. Play Qb4.",
    23: "One more shift. Play Qf4.",
    25: "Continuing. Play Kb4.",
    27: "One more step. Play Kc4.",
    29: "Still no breakthrough — Black's queen always has a check or a defence ready. Play Qf6.",
  },
  'draw-c5-pawn-queens-a5-c8-draw-7': {
    1: "Check, forcing the trade. Play Qb4+.",
    3: "Taking the queen. Play Qxb7+.",
    5: "With queens off, bring the king across. Play Kc3.",
    7: "One more step. Play Kc4.",
    9: "Continuing. Play Kb3.",
    11: "One more attempt. Play Kc3.",
    13: "Continuing. Play Kc4.",
    15: "One more step. Play Kd4.",
    17: "Trying the other side. Play Kd3.",
    19: "Continuing. Play Kc2.",
    21: "One more try. Play Kd3.",
    23: "Continuing. Play Ke3.",
    25: "One more step. Play Ke4.",
    27: "Continuing. Play Kd5.",
    29: "Still no way through — the pawn's never even needed to move. Play Ke4.",
  },
  'draw-c5-pawn-queens-a5-c8-draw-8': {
    1: "Repositioning the queen. Play Qa7.",
    3: "Check. Play Qb8+.",
    5: "Another check. Play Qb7+.",
    7: "Bringing the king across — but Black's queen just grabbed the pawn outright a couple of moves back, so the extra material's already gone. Play Kc3.",
    9: "Continuing. Play Kb2.",
    11: "One more step. Play Kb3.",
    13: "Continuing. Play Ka4.",
    15: "Repositioning the queen. Play Qf3.",
    17: "One more step. Play Kb3.",
    19: "Repositioning again. Play Qc6.",
    21: "Offering a trade. Play Qc2.",
    23: "Recapturing — and now it's bare kings with nothing left to fight over. Play Kxc2.",
    25: "Shuffling. Play Kb1.",
    27: "One more step. Play Kc2.",
    29: "Continuing — a dead draw either way. Play Kb3.",
  },
  'draw-c5-pawn-queens-a5-a7-draw-9': {
    1: "Same trade, collapsing into a blockaded pawn ending. Play Qxa7+.",
    3: "Bringing the king across. Play Kc2.",
    5: "One more step. Play Kb3.",
    7: "Continuing. Play Kc4.",
    9: "One more attempt. Play Kb4.",
    11: "Continuing. Play Kc4.",
    13: "One more step. Play Kb3.",
    15: "Trying the other side. Play Kc3.",
    17: "Continuing. Play Kd4.",
    19: "One more try. Play Kd3.",
    21: "Continuing. Play Ke4.",
    23: "One more step. Play Ke5.",
    25: "Back again. Play Kd4.",
    27: "Continuing. Play Kd5.",
    29: "With nothing else working, the pawn finally pushes — though the blockade holds regardless. Play c6.",
  },
  'draw-c5-pawn-queens-a5-e7-draw-10': {
    1: "No trade here either — just an extended sequence of checks, with the king never quite able to escape them for long enough to make progress. Play Qa8+.",
    3: "Another check. Play Qa7+.",
    5: "Repeating the check — the king's options are genuinely this limited. Play Qa8+.",
    7: "A check from a fresh angle. Play Qb7+.",
    9: "One more check. Play Qb8+.",
    11: "Continuing. Play Qa7+.",
    13: "Another check. Play Qa6+.",
    15: "One more, from a different square. Play Qd3+.",
    17: "Back to the same idea. Play Qa6+.",
    19: "Continuing the checks. Play Qb5+.",
    21: "One more. Play Qa5+.",
    23: "Continuing. Play Qb5+.",
    25: "One more check. Play Qc6+.",
    27: "Continuing. Play Qb5+.",
    29: "Still no breakthrough after all these checks — that's the whole problem with this kind of ending. Play Qb6+.",
  },
};

const course = JSON.parse(readFileSync(PATH, 'utf8'));
let applied = 0;
for (const line of course.lines) {
  const patch = REWRITES[line.id];
  if (!patch) { console.warn('NO PATCH FOR', line.id); continue; }
  for (const step of line.mainLine) {
    if (patch[step.ply] !== undefined) {
      step.coachText = patch[step.ply];
      applied++;
    }
  }
}
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${Object.keys(REWRITES).length} levels.\n`);
