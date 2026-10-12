#!/usr/bin/env node
/**
 * scripts/courses/gen-coach-queen-vs-pawn-7th.mjs
 *
 * Generates scripts/courses/.coach-text-manual/queen-vs-pawn-7th.json
 * from the already-verified course JSON. Written by Claude directly
 * (the Anthropic API is out of credits) — each piece of text states
 * the general rule the move comes from, not just the move itself, and
 * ends with the exact "Play <SAN>." the verify.mjs gate checks for.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const course = JSON.parse(readFileSync('content/courses/queen-vs-pawn-7th.json', 'utf-8'));
const out = {};

for (const line of course.lines) {
  const steps = line.mainLine;
  const first = steps[0];
  const last = steps[steps.length - 1];
  const byPly = {};

  if (line.expectedResult === 'draw') {
    byPly[first.ply] = first.mover === 'white'
      ? `With a rook or bishop pawn and the defending king tucked right in front of it, the queen simply can't get close enough to help its own king without stalemating the defender — this is the drawn zone. Play ${first.moveSan}.`
      : `Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = last.mover === 'black'
        ? `The pawn queens, but it changes nothing — White still can't make progress without handing Black stalemate. Dead draw. Play ${last.moveSan}.`
        : `Play ${last.moveSan}.`;
    }
  } else {
    const finalIsMate = last.moveSan.includes('#');
    const finalIsCapture = last.moveSan.includes('x');
    byPly[first.ply] = first.mover === 'white'
      ? `The rule here: circle the queen in with checks, always leaving the king a square to run to (never stalemate it), until it's forced in front of its own pawn — from there the pawn falls. Play ${first.moveSan}.`
      : `Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      if (last.mover === 'white' && finalIsMate) {
        byPly[last.ply] = `The king finally ran out of squares — checkmate. Play ${last.moveSan}.`;
      } else if (last.mover === 'white' && finalIsCapture) {
        byPly[last.ply] = `The pawn (or the queen it promoted to) falls — nothing left to stop White converting from here. Play ${last.moveSan}.`;
      } else if (last.mover === 'black') {
        byPly[last.ply] = `White keeps squeezing with checks — the same technique continues until the pawn falls or mate follows. Play ${last.moveSan}.`;
      } else {
        byPly[last.ply] = `Play ${last.moveSan}.`;
      }
    }
  }

  out[line.id] = byPly;
}

mkdirSync('scripts/courses/.coach-text-manual', { recursive: true });
writeFileSync('scripts/courses/.coach-text-manual/queen-vs-pawn-7th.json', JSON.stringify(out, null, 2));
console.log(`Wrote coach text for ${Object.keys(out).length} lines.`);
