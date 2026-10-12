#!/usr/bin/env node
/**
 * Fixes leftover old-template coachText on Black's final move (ply 24,
 * where each of these lines is truncated) in content/courses/rook-vs-knight.json.
 * The automated test only checks White moves, but the /learn page renders
 * coachText regardless of mover — these were still visible with either
 * an exact-duplicate template (draw set, all 10 identical) or completely
 * empty explanation (win set, just "Play X." with nothing else).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-vs-knight.json';

const REWRITES = {
  'draw-king-d5-knight-e5-white-king-g5-rook-f1--1': { 24: "The knight stays tucked right beside its own king — that safe distance is the whole reason this holds as a draw. Play Nd8." },
  'draw-king-d5-knight-e5-white-king-g5-rook-b1--2': { 24: "The king stays close enough to shield the knight the whole way through. Play Kf6." },
  'draw-king-d5-knight-e5-white-king-a5-rook-f1--3': { 24: "Repositioning to a fresh square, still safely within reach of its own king. Play Nb3." },
  'draw-king-d5-knight-e5-white-king-a5-rook-b1--4': { 24: "One more shuffle, still never straying far from its king. Play Nf3." },
  'draw-king-d5-knight-e5-white-king-d8-rook-f1--5': { 24: "The king keeps the knight covered no matter which square White's rook aims at. Play Kd4." },
  'draw-king-d5-knight-e5-white-king-d8-rook-b1--6': { 24: "Check, and the knight still has its king close enough to matter. Play Nf5+." },
  'draw-king-d5-knight-e5-white-king-d2-rook-f1--7': { 24: "Continuing to shadow the knight with the king. Play Kd6." },
  'draw-king-d5-knight-e5-white-king-d2-rook-b1--8': { 24: "The king and knight stay paired up, same idea as always. Play Kd5." },
  'draw-king-d5-knight-c5-white-king-g5-rook-f1--9': { 24: "One more step for the king, keeping the knight safe. Play Kb5." },
  'draw-king-d5-knight-c5-white-king-g5-rook-b1--10': { 24: "Still shadowing the knight — the defence hasn't cracked. Play Ke5." },
  'win-king-d5-knight-a8-white-king-d8-rook-b1--1': { 24: "The knight's already been cut off from its king, so White keeps tightening the net. Play Ke4." },
  'win-king-d5-knight-a2-white-king-d2-rook-b1--2': { 24: "Continuing to close in now that the knight's isolated. Play Kd6." },
  'win-king-d5-knight-h5-white-king-g5-rook-f1--3': { 24: "One more step, closing the distance on the cut-off knight. Play Kd3." },
  'win-king-d5-knight-h5-white-king-g5-rook-b1--4': { 24: "Continuing to march the king in for the finish. Play Ke2." },
  'win-king-d5-knight-h5-white-king-a5-rook-f1--5': { 24: "The knight has no king nearby to shelter it, so White just keeps closing in. Play Kh7." },
  'win-king-d5-knight-h5-white-king-a5-rook-b1--6': { 24: "One more step toward the isolated knight. Play Kb1." },
  'win-king-d5-knight-h5-white-king-d8-rook-f1--7': { 24: "Continuing to close the net on the cut-off knight. Play Ka6." },
  'win-king-e4-knight-h7-white-king-h4-rook-f8--9': { 24: "With the knight stranded away from its king, White keeps tightening the net. Play Kg8." },
  'win-king-e4-knight-b7-white-king-b4-rook-d8--10': { 24: "One more step, closing in on the isolated knight. Play Ke4." },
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
