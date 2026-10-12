#!/usr/bin/env node
/**
 * Replaces terse move narration with compact, board-grounded teaching copy.
 * Rich hand-written explanations are preserved; this targets only prompts
 * that lack both enough detail and a causal/mechanical explanation.
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const COURSE_DIR = 'content/courses';
const KEEP_AS_AUTHORED = new Set([
  'basic-checkmates',
  'bishop-knight-mate',
  'lucena-position',
  'opposition-key-squares',
  'queen-vs-rook',
  'short-side-defense',
  'square-of-the-pawn',
]);

const CONCEPT = {
  'bishop-knight-mate': 'Coordinate the king, bishop, and knight to drive the bare king toward a corner controlled by the bishop.',
  'bishop-vs-knight': 'Compare the bishop’s long-range control with the knight’s ability to blockade and attack both colours.',
  'bishop-vs-pawns': 'Keep the bishop connected to the pawn’s route or promotion square while the king covers the opposite colour.',
  breakthrough: 'Create a passed pawn by using one pawn to deflect or remove the blocker in front of the other.',
  'cutting-off-the-king': 'Use the rook as a barrier so the defending king cannot approach the pawn.',
  'knight-vs-pawns': 'Place the knight where its jumps can blockade the passer and cover more than one advance.',
  'lucena-position': 'Build a rook bridge so the king can escape checks and escort the pawn to promotion.',
  'minor-piece-pawn-vs-minor': 'Coordinate king, minor piece, and pawn before advancing into the defender’s blockade.',
  'opposite-bishops': 'Control the colour complex the opposing bishop cannot challenge and use the king on the other colour.',
  outflanking: 'When the direct king route is blocked, change files and approach the critical square from the side.',
  'philidor-position': 'Hold the checking rank until the pawn advances, then use checking distance from behind.',
  'queen-pawn-vs-queen': 'Balance forcing checks with king safety while keeping the pawn’s promotion threat alive.',
  'queen-vs-pawn-7th': 'Force the king in front of its pawn, avoid stalemate, and bring the queen’s king closer.',
  'queen-vs-rook': 'Reduce the rook’s checking room while coordinating the queen with the king.',
  'rook-behind-the-passed-pawn': 'Keep the rook active behind the passer so every pawn move lengthens the rook’s range.',
  'rook-pawn-exception': 'Check whether the defending king can reach the corner before relying on ordinary opposition rules.',
  'rook-vs-bishop': 'Restrict the king and separate the bishop from its shelter before trying to win material.',
  'rook-vs-knight': 'Separate the knight from its king while avoiding checks and jumps that gain time.',
  'stalemate-perpetual': 'Look for forcing checks or a position with no legal moves instead of defending material directly.',
  'trade-or-dont-trade': 'Evaluate the king-and-pawn ending before exchanging rooks.',
  triangulation: 'Use a three-move king route to return to the key position with the opponent to move.',
  'vancura-position': 'Check from the side and keep enough distance that the attacking king cannot find shelter.',
  'wrong-bishop': 'Judge the ending by whether the bishop controls the rook pawn’s promotion corner.',
};

const CAUSAL = /\b(because|so that|so |therefore|which|while|instead|prevents?|forces?|keeps?|stops?|controls?|blocks?|threatens?|protects?|allows?|covers?|removes?)\b/i;

function bodyOf(text) {
  return text
    .replace(/^Welcome to [^.]+\.\s*/i, '')
    .replace(/\s*Play\s+[^.]+\.\s*$/i, '')
    .trim();
}

function needsRewrite(text) {
  const body = bodyOf(text ?? '');
  const words = body ? body.split(/\s+/).length : 0;
  return words <= 8 || (words <= 14 && !CAUSAL.test(body));
}

function movePurpose(step) {
  const game = new Chess(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const piece = game.get(from)?.type;
  const move = game.move({ from, to, promotion: step.moveUci[4] ?? 'q' });
  if (!move || !piece) throw new Error(`illegal move ${step.moveUci} at ply ${step.ply}`);

  if (game.isCheckmate()) return 'This move removes the final escape and completes the mating net.';
  if (move.promotion) return `Promote on ${to}; the passed pawn has reached its target before the defender can stop it.`;
  if (move.captured) return `Remove the ${move.captured === 'p' ? 'pawn' : ({ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' })[move.captured]}; this eliminates a concrete defensive resource.`;
  if (game.inCheck()) return 'Give check, forcing an immediate king response and gaining time for the plan.';

  if (piece === 'k') return `Improve the king on ${to}, where it controls new neighbouring squares and supports the next stage of the plan.`;
  if (piece === 'q') return `Reposition the queen on ${to}, preserving checks and restrictions while the king or pawn improves.`;
  if (piece === 'r') return `Activate the rook on ${to}, keeping checking and cutoff options available instead of becoming passive.`;
  if (piece === 'b') return `Shift the bishop to ${to}, maintaining long-range control of the pawn’s route and key diagonals.`;
  if (piece === 'n') return `Reroute the knight to ${to}, changing which advances and entry squares it can cover.`;
  return `Advance the pawn to ${to}, making progress while the verified result remains intact.`;
}

let rewritten = 0;
for (const filename of readdirSync(COURSE_DIR).filter((name) => name.endsWith('.json')).sort()) {
  const path = `${COURSE_DIR}/${filename}`;
  const course = JSON.parse(readFileSync(path, 'utf8'));
  if (KEEP_AS_AUTHORED.has(course.id)) continue;
  let changed = false;

  for (let lineIndex = 0; lineIndex < course.lines.length; lineIndex++) {
    const line = course.lines[lineIndex];
    const learnerSteps = line.mainLine.filter((step) => step.mover === 'white');
    for (let moveIndex = 0; moveIndex < learnerSteps.length; moveIndex++) {
      const step = learnerSteps[moveIndex];
      if (!needsRewrite(step.coachText)) continue;

      const parts = [];
      if (lineIndex === 0 && moveIndex === 0) parts.push(`Welcome to ${course.title}.`);
      else if (moveIndex === 0) parts.push(CONCEPT[course.id]);
      else parts.push('After Black’s reply, reassess the same plan before moving.');
      parts.push(movePurpose(step));

      const acceptedCount = step.acceptedMoves?.length ?? 1;
      if (acceptedCount > 1) {
        parts.push(`${acceptedCount} moves preserve the ${line.expectedResult}; this line uses ${step.moveSan} to demonstrate one clear route.`);
      }
      step.coachText = `${parts.filter(Boolean).join(' ')}\n\nPlay ${step.moveSan}.`;
      rewritten++;
      changed = true;
    }
  }

  if (changed) writeFileSync(path, `${JSON.stringify(course, null, 2)}\n`);
}

console.log(`Rewrote ${rewritten} thin coach explanations.`);
