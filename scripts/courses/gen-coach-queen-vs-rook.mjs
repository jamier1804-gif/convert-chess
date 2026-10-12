#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const course = JSON.parse(readFileSync('content/courses/queen-vs-rook.json', 'utf-8'));
const out = {};

for (const line of course.lines) {
  const steps = line.mainLine;
  const first = steps[0];
  const last = steps[steps.length - 1];
  const byPly = {};

  byPly[first.ply] = `The rule: keep checking to drive the enemy king away from its rook, and bring your own king up to help — the rook can't run forever without either getting forked or having to give itself up to stop a check. Play ${first.moveSan}.`;

  if (last.ply !== first.ply) {
    byPly[last.ply] = last.moveSan.includes('x')
      ? `Cut off and out of checks, the rook finally has to fall — the win of the rook is the whole point here, the rest is a trivial queen mate. Play ${last.moveSan}.`
      : `Play ${last.moveSan}.`;
  }

  out[line.id] = byPly;
}

mkdirSync('scripts/courses/.coach-text-manual', { recursive: true });
writeFileSync('scripts/courses/.coach-text-manual/queen-vs-rook.json', JSON.stringify(out, null, 2));
console.log(`Wrote coach text for ${Object.keys(out).length} lines.`);
