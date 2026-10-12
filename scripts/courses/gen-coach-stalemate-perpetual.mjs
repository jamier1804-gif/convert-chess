#!/usr/bin/env node
/**
 * This course's 12 lines split into three genuinely different
 * mechanisms (checked here, not assumed): some open by trading the
 * rook right back for the queen and walking into an immediate
 * recapture — netting a dead draw on bare kings, nothing to do with
 * perpetual check at all. Others just keep giving checks/repositioning
 * for the full demonstration without ever being forced to give
 * anything up — a genuine fortress. At least one ends in an actual
 * stalemate. Coach text must match whichever one actually happened,
 * not a generic "perpetual check" claim.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Chess } from 'chess.js';

const course = JSON.parse(readFileSync('content/courses/stalemate-perpetual.json', 'utf-8'));
const out = {};

for (const line of course.lines) {
  const steps = line.mainLine;
  const first = steps[0];
  const last = steps[steps.length - 1];
  const byPly = {};
  const finalChess = new Chess(last.fenAfter);

  const opensWithCapture = first.moveSan.includes('x');
  const bareKingsAtEnd = !last.fenAfter.split(' ')[0].match(/[qQrR]/);
  const isStalemateEnd = finalChess.isStalemate();

  if (opensWithCapture) {
    byPly[first.ply] = `Here the resource is simplest of all: trade the rook right back for the queen, even walking it somewhere it can be recaptured — once it's bare king vs bare king, nothing is left to win with. Play ${first.moveSan}.`;
  } else {
    byPly[first.ply] = `Keep the rook giving checks from a safe distance and never let the king get pinned down — the queen alone can't force a breakthrough if the king always has an escape square. Play ${first.moveSan}.`;
  }

  if (last.ply !== first.ply) {
    if (isStalemateEnd) {
      byPly[last.ply] = `And there's the resource in full: White has no legal move at all here — stalemate, dead draw. Play ${last.moveSan}.`;
    } else if (bareKingsAtEnd) {
      byPly[last.ply] = `Bare king vs bare king — the draw was already settled the moment the pieces came off. Play ${last.moveSan}.`;
    } else {
      byPly[last.ply] = `The rook just keeps finding a new checking square — the queen never gets the king pinned down long enough to force anything. Play ${last.moveSan}.`;
    }
  }

  out[line.id] = byPly;
}

mkdirSync('scripts/courses/.coach-text-manual', { recursive: true });
writeFileSync('scripts/courses/.coach-text-manual/stalemate-perpetual.json', JSON.stringify(out, null, 2));
console.log(`Wrote coach text for ${Object.keys(out).length} lines.`);
