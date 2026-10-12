#!/usr/bin/env node
/**
 * Fixes leftover old-template coachText on Black's final move (ply 20,
 * where each of these lines is truncated) in content/courses/stalemate-perpetual.json.
 * The automated test only checks White moves, but the /learn page renders
 * coachText regardless of mover — these were still visible, sharing one
 * of two identical boilerplate sentences across 11 different lines.
 * (Leaves the one genuinely unique entry at ply 6 untouched — it already
 * explains the actual stalemate resource specifically.)
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/stalemate-perpetual.json';

const REWRITES = {
  'white-king-a1-rook-a2-vs-queen-c2-king-c-2': { 20: "With everything traded off, there's nothing left for either side to make progress with. Play Kf3." },
  'white-king-a1-rook-a2-vs-queen-c2-king-d-4': { 20: "Bare kings now — the draw was locked in the moment the material came off. Play Kf6." },
  'white-king-a1-rook-b1-vs-queen-b3-king-c-7': { 20: "Nothing left to fight over once the pieces traded off. Play Kf5." },
  'white-king-a1-rook-b1-vs-queen-c1-king-d-9': { 20: "Just two kings left on the board — a dead draw. Play Kf7." },
  'white-king-a1-rook-a2-vs-queen-b3-king-c-1': { 20: "The rook keeps sliding to a fresh checking square, and the queen never gets a moment to actually trap the king. Play Kc4." },
  'white-king-a1-rook-a2-vs-queen-b3-king-d-3': { 20: "With the material gone, there's nothing left to decide. Play Ke4." },
  'white-king-a1-rook-a2-vs-queen-c2-king-a-6': { 20: "Another fresh checking square for the rook — the queen still can't pin the king down. Play Ke8." },
  'white-king-a1-rook-b1-vs-queen-c2-king-c-8': { 20: "Same idea — the rook always has another check in hand. Play Kd5." },
  'white-king-a1-rook-b1-vs-queen-b3-king-e-10': { 20: "The rook keeps the perpetual going from a new angle each time. Play Kc4." },
  'white-king-a1-rook-b2-vs-queen-b3-king-d-11': { 20: "Still no way to pin the king down for good. Play Ke6." },
  'white-king-a1-rook-a3-vs-queen-c2-king-d-12': { 20: "Bare kings — nothing left to play for. Play Kd2." },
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
