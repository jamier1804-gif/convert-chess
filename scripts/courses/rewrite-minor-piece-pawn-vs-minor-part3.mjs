#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/minor-piece-pawn-vs-minor.json,
 * PART 3: Levels 16-18 — bishop + pawn vs bishop (same colour), the
 * "win" set. Same mechanism as the knight-win set: the defending bishop
 * starts undefended and is captured outright on the first move.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/minor-piece-pawn-vs-minor.json';

const REWRITES = {
  'bishop-win-b4-pawn-bishops-on-d4-b6-win-2': {
    1: "Now with bishops instead of knights — same idea though: the defending bishop was hanging, so take it. Play Bxb6.",
    3: "Repositioning the bishop. Play Ba5.",
    5: "Bringing the king across. Play Kb3.",
    7: "One more step. Play Ka4.",
    9: "Pushing the pawn forward. Play b5.",
    11: "Continuing to march the king. Play Kb4.",
    13: "One more step. Play Kc3.",
    15: "The pawn advances. Play b6.",
    17: "One more step. Play b7.",
    19: "Queens with check. Play b8=Q+.",
  },
  'bishop-win-b4-pawn-bishops-on-d4-b6-win-1': {
    1: "Grab the hanging bishop right away. Play Bxb6.",
    3: "Repositioning. Play Be3.",
    5: "Bringing the king across. Play Kd4.",
    7: "Pushing the pawn forward. Play b5.",
    9: "Repositioning the bishop again. Play Bc1.",
    11: "One more shift. Play Bb2.",
    13: "Back again — no rush with the defender gone. Play Bc1.",
    15: "One more shift. Play Bg5.",
    17: "Repositioning once more. Play Bc1.",
    19: "One more step for the king. Play Ke4.",
    21: "The pawn advances. Play b6.",
    23: "One more step. Play b7.",
  },
  'bishop-win-e4-pawn-bishops-on-g4-e6-win-3': {
    1: "Grab the hanging bishop. Play Bxe6.",
    3: "Repositioning. Play Bd5.",
    5: "One more shift. Play Bc4.",
    7: "Bringing the king across. Play Kb4.",
    9: "One more step. Play Kb5.",
    11: "Continuing. Play Kc6.",
    13: "Repositioning the bishop. Play Bd3.",
    15: "One more step for the king. Play Kb6.",
    17: "Continuing. Play Kc5.",
    19: "One more step. Play Kd4.",
    21: "Repositioning the bishop once more. Play Bb1.",
    23: "Continuing to close in. Play Kc5.",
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
