#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-vs-pawn-7th.json,
 * PART 3: Levels 19-20 — the "bishop-pawn draw" set, one move each. The
 * White king starts so far from the action that even the single best
 * queen move can't stop the pawn queening on the very next move.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, no banned filler. Verified every entry against
 * the real moveSan at each ply before running the actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-vs-pawn-7th.json';

const REWRITES = {
  'bishop-pawn-draw-1': {
    1: "One move is all it takes to see the problem: with the king all the way over here, there's no way to stop this pawn queening next move. Play Qb8.",
  },
  'bishop-pawn-draw-2': {
    1: "Same lesson — the king started too far from the action, so the pawn simply queens regardless of what the queen does alone. Play Qh3.",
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
