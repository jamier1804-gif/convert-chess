#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const course = JSON.parse(readFileSync('content/courses/rook-vs-bishop.json', 'utf-8'));
const out = {};

for (const line of course.lines) {
  const steps = line.mainLine;
  const first = steps[0];
  const last = steps[steps.length - 1];
  const byPly = {};

  if (line.expectedResult === 'draw') {
    byPly[first.ply] = `Try as White might, there's no way to dislodge the bishop from covering both its own king and the key squares — the bishop's colour lets it control the right corner forever. Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = `The bishop just keeps shuffling along its diagonal to stay in touch — the fortress holds no matter how White probes. Play ${last.moveSan}.`;
    }
  } else {
    byPly[first.ply] = `The defending king is stuck in the corner the bishop can't actually control (the wrong colour for this corner) — drive it in and the bishop has no way to stop the mate. Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = last.moveSan.includes('#')
        ? `Trapped in the wrong corner with the bishop unable to help — checkmate. Play ${last.moveSan}.`
        : `The king's run out of squares in the corner the bishop can't defend. Play ${last.moveSan}.`;
    }
  }

  out[line.id] = byPly;
}

mkdirSync('scripts/courses/.coach-text-manual', { recursive: true });
writeFileSync('scripts/courses/.coach-text-manual/rook-vs-bishop.json', JSON.stringify(out, null, 2));
console.log(`Wrote coach text for ${Object.keys(out).length} lines.`);
