#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const course = JSON.parse(readFileSync('content/courses/rook-vs-knight.json', 'utf-8'));
const out = {};

for (const line of course.lines) {
  const steps = line.mainLine;
  const first = steps[0];
  const last = steps[steps.length - 1];
  const byPly = {};

  if (line.expectedResult === 'draw') {
    byPly[first.ply] = `The knight is right next to its own king here — as long as it stays that close, the rook can never win it or the king, no matter how it checks. Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = `The knight keeps shuffling to a square its king still protects — nothing to win here. Play ${last.moveSan}.`;
    }
  } else {
    byPly[first.ply] = `The knight starts cut off from its own king — a separated knight has no safe squares forever, and the rook will round it up. Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = last.moveSan.includes('x')
        ? `Nowhere left to run — the separated knight finally falls. Play ${last.moveSan}.`
        : `Play ${last.moveSan}.`;
    }
  }

  out[line.id] = byPly;
}

mkdirSync('scripts/courses/.coach-text-manual', { recursive: true });
writeFileSync('scripts/courses/.coach-text-manual/rook-vs-knight.json', JSON.stringify(out, null, 2));
console.log(`Wrote coach text for ${Object.keys(out).length} lines.`);
