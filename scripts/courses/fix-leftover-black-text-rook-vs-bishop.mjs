#!/usr/bin/env node
/**
 * Fixes leftover old-template coachText on Black's final move (ply 24,
 * where each of these lines is truncated) in content/courses/rook-vs-bishop.json.
 * The automated test only checks White moves, but the /learn page renders
 * coachText regardless of mover — all ten of these shared one identical
 * boilerplate sentence.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-vs-bishop.json';

const REWRITES = {
  'draw-defending-king-in-the-a8-corner-bishop-a-1': { 24: "The king stays tucked in the safe corner, same defensive idea as always. Play Kb8." },
  'draw-defending-king-in-the-a8-corner-bishop-a-2': { 24: "Repositioning the bishop along its diagonal, still covering the corner. Play Be5." },
  'draw-defending-king-in-the-a8-corner-bishop-a-3': { 24: "One more shift, still holding the same defensive setup. Play Bb6." },
  'draw-defending-king-in-the-a8-corner-bishop-a-4': { 24: "The bishop keeps shuffling along its diagonal to stay in touch with the corner. Play Bc7." },
  'draw-defending-king-in-the-a8-corner-bishop-b-5': { 24: "Continuing to hold the defensive setup. Play Ke2." },
  'draw-defending-king-in-the-a8-corner-bishop-b-6': { 24: "Repositioning the bishop, still covering the right squares. Play Bb4." },
  'draw-defending-king-in-the-a8-corner-bishop-b-7': { 24: "One more shift along the diagonal. Play Bh2." },
  'draw-defending-king-in-the-a8-corner-bishop-b-8': { 24: "The bishop keeps finding a fresh square on the same diagonal. Play Bg3." },
  'draw-defending-king-in-the-a8-corner-bishop-b-9': { 24: "Still holding the same defensive fortress. Play Bg7." },
  'draw-defending-king-in-the-h8-corner-bishop-g-10': { 24: "Same idea in the other corner — the defence holds regardless. Play Ke5." },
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
