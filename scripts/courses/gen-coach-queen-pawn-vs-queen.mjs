#!/usr/bin/env node
/**
 * Nearly every line here opens with an immediate queen trade (the
 * search geometry put the queens in reach of each other) — so the
 * real, honest rule to state is "check whether the resulting pawn
 * ending is good for you before trading queens," not perpetual check
 * (which isn't what these particular lines demonstrate).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const course = JSON.parse(readFileSync('content/courses/queen-pawn-vs-queen.json', 'utf-8'));
const out = {};

for (const line of course.lines) {
  const steps = line.mainLine;
  const first = steps[0];
  const last = steps[steps.length - 1];
  const byPly = {};

  const opensWithTrade = first.moveSan.startsWith('Q') && first.moveSan.includes('x');

  if (line.expectedResult === 'draw') {
    byPly[first.ply] = opensWithTrade
      ? `Before trading queens, always check the resulting pawn ending first — here, even up a pawn, the king and pawn ending on its own is just a draw. Play ${first.moveSan}.`
      : `The extra pawn isn't enough on its own — Black's checks keep coming, and there's no way to escape them without giving up the pawn (or worse) to trade queens off. Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = `${last.mover === 'black' ? 'The position holds — n' : 'N'}othing changes: the draw was decided the moment the queens came off (or stayed on with no way to make progress). Play ${last.moveSan}.`;
    }
  } else {
    byPly[first.ply] = opensWithTrade
      ? `Check the pawn ending before trading queens — here it's a clean win on its own, so simplifying is exactly right. Play ${first.moveSan}.`
      : `Keep the extra pawn's promotion threat alive and meet every check — eventually the checks run out and the pawn queens. Play ${first.moveSan}.`;
    if (last.ply !== first.ply) {
      byPly[last.ply] = `${last.mover === 'black' ? 'White keeps making progress — t' : 'T'}he pawn (or the resulting king and pawn ending) wins from here. Play ${last.moveSan}.`;
    }
  }

  out[line.id] = byPly;
}

mkdirSync('scripts/courses/.coach-text-manual', { recursive: true });
writeFileSync('scripts/courses/.coach-text-manual/queen-pawn-vs-queen.json', JSON.stringify(out, null, 2));
console.log(`Wrote coach text for ${Object.keys(out).length} lines.`);
