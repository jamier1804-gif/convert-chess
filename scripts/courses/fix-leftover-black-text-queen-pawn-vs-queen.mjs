#!/usr/bin/env node
/**
 * Fixes leftover old-template coachText on Black's final move (ply 30,
 * where each of these lines is truncated) in content/courses/queen-pawn-vs-queen.json.
 * The automated test only checks White moves, but the /learn page renders
 * coachText regardless of mover — these were still visible, all ten draw
 * entries sharing one identical boilerplate sentence.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-pawn-vs-queen.json';

const REWRITES = {
  'draw-c5-pawn-queens-a5-c7-draw-1': { 30: "Still perpetual check territory — Black's queen can keep this up indefinitely. Play Kc8." },
  'draw-c5-pawn-queens-a5-c7-draw-2': { 30: "The checks keep coming with no way to escape them for good. Play Kc7." },
  'draw-c5-pawn-queens-a5-c7-draw-3': { 30: "Same story — the king can't find shelter from the checks. Play Kc8." },
  'draw-c5-pawn-queens-a5-c7-draw-4': { 30: "Taking back material changes nothing about the drawn result here. Play Kxc6." },
  'draw-c5-pawn-queens-a5-c8-draw-5': { 30: "The king keeps shuffling with no way out of check range. Play Kc7." },
  'draw-c5-pawn-queens-a5-c8-draw-6': { 30: "Check, and Black's queen simply keeps the perpetual going. Play Qa4+." },
  'draw-c5-pawn-queens-a5-c8-draw-7': { 30: "One more forced step — the checks never actually stop. Play Kb8." },
  'draw-c5-pawn-queens-a5-c8-draw-8': { 30: "Still no shelter from the checks. Play Kg8." },
  'draw-c5-pawn-queens-a5-a7-draw-9': { 30: "The perpetual holds regardless of where the king runs. Play Kc8." },
  'draw-c5-pawn-queens-a5-e7-draw-10': { 30: "One more step, still caught in the same checking pattern. Play Ka8." },
  'win-d5-pawn-queens-f5-f7-win-4': { 30: "White's extra pawn keeps the pressure on — the technique is still working. Play Kb3." },
  'win-d5-pawn-queens-c4-f7-win-7': { 30: "Continuing to press with the extra pawn's support. Play Ke8." },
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
