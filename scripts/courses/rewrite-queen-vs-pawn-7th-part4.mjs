#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-vs-pawn-7th.json,
 * PART 4: fixes leftover old-template coachText on Black's moves. The
 * courseCoachText.test.ts contract only checks White moves, but the
 * /learn page renders coachText regardless of mover (see
 * src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:201-206) —
 * so these were still visible to users despite predating this rewrite.
 * Replaces "Dead draw. Play X." and "White keeps squeezing..." filler
 * with a short, honest note about what Black's move actually shows.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-vs-pawn-7th.json';

const REWRITES = {
  'win-b2-pawn-defending-king-b1-white-king-b7--1': { 30: "Black shuffles the king, but with the pawn gone there's nothing left to defend." },
  'win-e2-pawn-defending-king-e1-white-king-e7--3': { 30: "Black shuffles the king, but with the pawn gone there's nothing left to defend." },
  'win-e2-pawn-defending-king-e1-white-king-e7--4': { 30: "Black shuffles the king, but with the pawn gone there's nothing left to defend." },
  'win-b2-pawn-defending-king-b1-white-king-b7--7': { 30: "Black shuffles the king, but with the pawn gone there's nothing left to defend." },
  'win-b2-pawn-defending-king-b1-white-king-b8--9': { 30: "Black shuffles the king, but with the pawn gone there's nothing left to defend." },
  'draw-a2-pawn-defending-king-a1-white-king-a7--3': { 6: "Black's king made it home in time — the pawn queens, and with White's king still too far away, this is just a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-a7--1': { 8: "Black's king made it home in time — the pawn queens with check, and it's a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-a8--7': { 10: "Black's king made it home in time — the pawn queens, and it's a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-b7--8': { 10: "Black's king made it home in time — the pawn queens with check, and it's a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-a7--2': { 12: "Black's king made it home in time — the pawn queens, and it's a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-a8--5': { 14: "Black's king made it home in time — the pawn queens with check, and it's a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-a7--4': { 18: "Black's king made it home in time — the pawn queens, and it's a draw." },
  'draw-a2-pawn-defending-king-a1-white-king-a8--6': { 30: "With no material left on either side, Black just shuffles the king too." },
  'bishop-pawn-draw-1': { 2: "Black promotes immediately — the king was never close enough to stop it." },
  'bishop-pawn-draw-2': { 2: "Black promotes immediately — the king was never close enough to stop it." },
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
