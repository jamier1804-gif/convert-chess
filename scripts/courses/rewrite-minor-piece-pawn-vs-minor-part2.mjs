#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/minor-piece-pawn-vs-minor.json,
 * PART 2: Levels 8-15 — knight + pawn vs knight, the "draw" set. Unlike
 * Part 1, Black's knight here is properly placed and defended from the
 * start, and holds a genuine blockade of the pawn's path throughout.
 * Level 8 is the clearest illustration: the position resolves via a
 * forced trade (b6+ Nxb6 Nxb6 Kxb6) that removes the pawn along with
 * both knights, leaving nothing to play for — a dead draw.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/minor-piece-pawn-vs-minor.json';

const REWRITES = {
  'knight-draw-b4-pawn-knights-on-b2-b6-draw-1': {
    1: "Different story this time — Black's knight is well placed and defended, so there's no free capture. Watch how it ends: sometimes a well-timed trade of everything leaves nothing left to actually win with. Play b5.",
    3: "Bringing the king across. Play Kc3.",
    5: "One more step. Play Kc4.",
    7: "Continuing. Play Kb4.",
    9: "Check, using the knight actively. Play Na4+.",
    11: "Check with the pawn — forcing a trade. Play b6+.",
    13: "Recapturing — but this trades away the extra pawn along with both knights. Play Nxb6.",
    15: "With nothing left but bare kings, it's just a dead draw from here. Play Kb3.",
    17: "One more step. Play Kc3.",
    19: "Continuing to shuffle. Play Kb3.",
    21: "One more step. Play Ka3.",
    23: "Continuing — there's nothing left to play for. Play Ka2.",
  },
  'knight-draw-b4-pawn-knights-on-b2-b6-draw-2': {
    1: "This time Black's knight successfully holds the blockade the whole way through. Play Kd4.",
    3: "One more step. Play Ke5.",
    5: "Pushing the pawn forward. Play b5.",
    7: "Repositioning the knight. Play Nd1.",
    9: "Continuing to march the king. Play Kd6.",
    11: "Repositioning again. Play Nc3.",
    13: "One more shift. Play Na4.",
    15: "Check, still hunting for a way through that doesn't exist. Play Nc5+.",
    17: "Continuing to march the king. Play Kc6.",
    19: "One more step. Play Kc7.",
    21: "Continuing. Play Kc6.",
    23: "The pawn advances, but Black's knight is always right there to meet it. Play b6.",
  },
  'knight-draw-b4-pawn-knights-on-b2-b6-draw-3': {
    1: "Bringing the king across. Play Kd4.",
    3: "Repositioning the knight. Play Nc4.",
    5: "One more step. Play Ke5.",
    7: "Continuing. Play Kd4.",
    9: "Repositioning the knight again. Play Nb2.",
    11: "One more step. Play Ke5.",
    13: "Repositioning. Play Nd3.",
    15: "One more shift. Play Nf4.",
    17: "Continuing. Play Nh5.",
    19: "One more step for the king. Play Ke4.",
    21: "Repositioning the knight once more. Play Ng3.",
    23: "Continuing to shuffle — the blockade never breaks. Play Ke5.",
  },
  'knight-draw-b4-pawn-knights-on-b2-b6-draw-4': {
    1: "Bringing the king across. Play Kd4.",
    3: "One more step. Play Kc4.",
    5: "Continuing. Play Kb5.",
    7: "One more step. Play Ka5.",
    9: "Continuing to shuffle. Play Kb5.",
    11: "Repositioning the knight. Play Na4.",
    13: "One more step. Play Ka5.",
    15: "Repositioning again. Play Nc3.",
    17: "With everything in place, push the pawn. Play b5.",
    19: "Repositioning the knight once more. Play Ne4.",
    21: "One more step. Play Ka4.",
    23: "Continuing — Black's knight always finds its way back to the blockade. Play Kb4.",
  },
  'knight-draw-b4-pawn-knights-on-b2-b7-draw-5': {
    1: "Bringing the king across. Play Kc4.",
    3: "One more step. Play Kb5.",
    5: "Repositioning the knight. Play Na4.",
    7: "One more shift. Play Nc3.",
    9: "Continuing to march the king. Play Kc4.",
    11: "Check, using the knight actively. Play Ne4+.",
    13: "Check with the pawn too. Play b5+.",
    15: "Continuing. Play Kb4.",
    17: "Repositioning the knight. Play Nc5.",
    19: "One more step. Play Kc4.",
    21: "Continuing to shuffle. Play Kb3.",
    23: "One more step — nothing breaks through. Play Kc2.",
  },
  'knight-draw-b4-pawn-knights-on-b2-b7-draw-6': {
    1: "Bringing the king across. Play Kc4.",
    3: "One more step. Play Kb5.",
    5: "Repositioning the knight. Play Nc4.",
    7: "Continuing. Play Kc5.",
    9: "Check, still no way through. Play Nd6+.",
    11: "Repositioning again. Play Nf7.",
    13: "One more shift. Play Ne5.",
    15: "Continuing to shuffle. Play Kb5.",
    17: "One more step. Play Ka5.",
    19: "Repositioning the knight once more. Play Nf3.",
    21: "One more shift. Play Nh4.",
    23: "Continuing — the blockade holds. Play Ng6.",
  },
  'knight-draw-b4-pawn-knights-on-b2-a6-draw-7': {
    1: "Bringing the king across. Play Kc4.",
    3: "One more step. Play Kc5.",
    5: "Continuing. Play Kd6.",
    7: "Repositioning the knight. Play Nc4.",
    9: "One more step for the king. Play Kd5.",
    11: "Continuing. Play Kc5.",
    13: "One more step. Play Kb5.",
    15: "Continuing to shuffle. Play Ka5.",
    17: "One more step. Play Ka4.",
    19: "Repositioning the knight. Play Nb2.",
    21: "One more step. Play Ka5.",
    23: "Continuing — the blockade never breaks. Play Na4.",
  },
  'knight-draw-b4-pawn-knights-on-b2-a6-draw-8': {
    1: "Bringing the king across. Play Kc4.",
    3: "Check, using the knight actively. Play Na4+.",
    5: "One more step. Play Kb5.",
    7: "Repositioning the knight. Play Nc5.",
    9: "One more shift. Play Nd3.",
    11: "Continuing to march the king. Play Kc5.",
    13: "Repositioning again. Play Ne5.",
    15: "One more step. Play Kd6.",
    17: "Repositioning the knight. Play Nd7.",
    19: "Continuing. Play Kc5.",
    21: "One more shift. Play Nf8.",
    23: "Continuing to shuffle — Black's knight always makes it back. Play Nh7.",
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
