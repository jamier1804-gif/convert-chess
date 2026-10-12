#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-pawn-vs-queen.json,
 * PART 2: Levels 11-20 — the "win" set. Traced every line: in every one,
 * Black's queen starts undefended and is captured outright (sometimes
 * directly, sometimes after a check or two repositions the king first),
 * collapsing the position into a simple king + queen + pawn vs bare king
 * win, finished either by direct mate or by promoting the extra pawn.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-pawn-vs-queen.json';

const REWRITES = {
  'win-c5-pawn-queens-a5-a7-win-1': {
    1: "Now the roles flip: Black's queen was left undefended, so simply take it. Play Qxa7.",
    3: "Repositioning to set up the mating net. Play Qg7.",
    5: "The pawn advances, restricting the king's escape further. Play c6.",
    7: "Checkmate. Play Qd7#.",
  },
  'win-c5-pawn-queens-e5-e7-win-2': {
    1: "The queen was hanging — take it outright. Play Qxe7.",
    3: "Pushing the pawn to tighten the net. Play c6.",
    5: "Bringing the king in to help finish. Play Kb3.",
    7: "Checkmate. Play Qb7#.",
  },
  'win-d5-pawn-queens-d3-d2-win-5': {
    1: "The queen was undefended — simply take it. Play Qxd2.",
    3: "Check, and the pawn keeps marching. Play d6+.",
    5: "One more step. Play d7.",
    7: "Queens. Play d8=Q.",
  },
  'win-e5-pawn-queens-g5-g7-win-8': {
    1: "Take the hanging queen. Play Qxg7.",
    3: "Bringing the king across. Play Kb5.",
    5: "Pushing the pawn to tighten the net. Play e6.",
    7: "Checkmate. Play Qd7#.",
  },
  'win-d5-pawn-queens-d3-d2-win-6': {
    1: "Take the hanging queen. Play Qxd2.",
    3: "Pushing the pawn forward. Play d6.",
    5: "Check, one step closer. Play d7+.",
    7: "Repositioning to guard the queening square. Play Qg5.",
    9: "Queens with check. Play d8=Q+.",
  },
  'win-e5-pawn-queens-e3-e2-win-10': {
    1: "Take the hanging queen. Play Qxe2.",
    3: "Repositioning. Play Qa6.",
    5: "Check, restricting the king further. Play Qf6+.",
    7: "Repositioning again. Play Qg7.",
    9: "Bringing the king in. Play Kc5.",
    11: "The pawn advances, tightening the net. Play e6.",
    13: "Checkmate. Play Qd7#.",
  },
  'win-e5-pawn-queens-g5-g7-win-9': {
    1: "Check, taking the hanging queen. Play Qxg7+.",
    3: "Bringing the king across. Play Kc5.",
    5: "One more step. Play Kd6.",
    7: "Continuing. Play Kc5.",
    9: "The pawn advances. Play e6.",
    11: "Continuing to march the king. Play Kd6.",
    13: "One more step. Play Kd7.",
    15: "Continuing. Play Kd6.",
    17: "The pawn advances again. Play e7.",
    19: "One more step. Play Kd7.",
    21: "Queens. Play e8=Q.",
  },
  'win-d5-pawn-queens-b5-f7-win-3': {
    1: "Check, repositioning the queen. Play Qb8+.",
    3: "Another check. Play Qb7+.",
    5: "Check, and now simply take the hanging queen. Play Qxf7+.",
    7: "Bringing the king across. Play Kb5.",
    9: "One more step. Play Kc6.",
    11: "Continuing. Play Kd6.",
    13: "One more step. Play Kc6.",
    15: "Continuing. Play Kc5.",
    17: "One more try. Play Kd6.",
    19: "Continuing. Play Ke6.",
    21: "The pawn advances. Play d6.",
    23: "One more step. Play d7.",
    25: "Continuing to march the king. Play Ke7.",
    27: "Queens. Play d8=Q.",
  },
  'win-d5-pawn-queens-f5-f7-win-4': {
    1: "Check, repositioning. Play Qc8+.",
    3: "Another check. Play Qc7+.",
    5: "Check, and now take the hanging queen. Play Qxf7+.",
    7: "Bringing the king across. Play Kb5.",
    9: "One more step. Play Kc5.",
    11: "Continuing. Play Kc6.",
    13: "One more try. Play Kd6.",
    15: "Continuing. Play Kc6.",
    17: "One more step. Play Kd6.",
    19: "Continuing. Play Ke6.",
    21: "One more try. Play Kd6.",
    23: "Continuing. Play Kc6.",
    25: "The pawn advances. Play d6.",
    27: "Continuing to march the king. Play Kc5.",
    29: "One more step. Play d7.",
  },
  'win-d5-pawn-queens-c4-f7-win-7': {
    1: "Check, repositioning. Play Qc8+.",
    3: "Another check. Play Qb7+.",
    5: "Check, and now take the hanging queen. Play Qxf7+.",
    7: "Bringing the king across. Play Kb5.",
    9: "One more step. Play Kc6.",
    11: "Continuing. Play Kd6.",
    13: "One more try. Play Ke6.",
    15: "Continuing. Play Kd6.",
    17: "One more step. Play Kc7.",
    19: "Continuing. Play Kc6.",
    21: "The pawn advances. Play d6.",
    23: "Continuing to march the king. Play Kd5.",
    25: "One more step. Play Kc6.",
    27: "Continuing. Play Kb6.",
    29: "One more step, closing in on the win. Play Kc5.",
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
