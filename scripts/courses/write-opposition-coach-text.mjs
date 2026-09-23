#!/usr/bin/env node
/**
 * Local, zero-API coach-text writer for Opposition and Key Squares.
 *
 * It reads the verified course line, classifies each player move from its FEN
 * and UCI, then chooses course-specific copy. The final SAN instruction is
 * always appended from the shipped move — prose never controls the chess.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const PATH = 'static/courses/opposition-key-squares.json';
const course = JSON.parse(readFileSync(PATH, 'utf8'));

const WIN_INTROS = [
  "New position, same pawn-ending drama: your king has to do the heavy lifting before the pawn gets any ideas about becoming a queen.",
  "Welcome back to opposition — the part of chess where two kings stare at each other until somebody runs out of useful squares.",
  "This pawn is ambitious, but ambition without king support is just a quick way to get captured. Let's build the route first.",
  "Another pawn ending, another tiny battle over one extremely important square. Win that square and the pawn gets to dream big.",
  "The board looks almost empty, which means every king move is suddenly a major life decision. Our job is to take the key squares.",
  "No tactics, no fireworks, just two kings arguing over whose turn it is. Unfortunately for Black, we know the argument.",
];

const DRAW_INTROS = [
  "Now for the rude side of pawn endings: sometimes the pawn is close, the king looks active, and the position still refuses to win.",
  "This setup is a draw with correct defence. We'll keep asking awkward questions so you can see exactly why the door stays shut.",
  "The pawn has plenty of confidence, but Black owns the key squares. Let's test the fortress without pretending a miracle is coming.",
  "Welcome to the 'looks winning from far away' section. Up close, the defending king has everything covered.",
  "Here the opposition works for the defender. We can probe and shuffle, but Black should always have the matching answer.",
  "This is the annoying bit every pawn-pusher has to learn: an extra pawn is not the same thing as a win.",
];

const WIN_FORWARD = [
  "The pawn can wait — your king is the real battering ram. Take more ground and squeeze Black away from the key squares.",
  "March the king forward first. The closer it gets to the promotion route, the fewer useful squares Black has left.",
  "Keep the king in front of the pawn where it can clear the road. Pawns are brave; they are not especially good bodyguards.",
  "Claim the next key square with the king. Once Black gives ground, the pawn can follow without being left on its own.",
  "Make Black answer another king move. This is how opposition turns one square of progress into the whole position.",
];

const WIN_SIDEWAYS = [
  "Black is guarding the front door, so use the side entrance. This sidestep keeps the opposition fight alive and starts the outflank.",
  "Don't charge straight into the defending king. Step around it and make Black choose which key square to abandon.",
  "A sideways king move looks quiet, but it asks a nasty question: follow us and lose ground, or stay put and let us around.",
  "Shift the king across while staying close to the pawn. We're changing the angle, not giving up the plan.",
  "The direct route is crowded, so reroute the king. Pawn endings reward patience almost as much as they punish autopilot.",
];

const WIN_BACK = [
  "Yes, we're stepping back. Opposition is about whose turn it is, and this little retreat hands the awkward move back to Black.",
  "One step backwards can create two steps forward. Reset the opposition and make the defending king commit first.",
  "Don't confuse retreating with giving up — we're spending a tempo so Black has to surrender the useful square.",
  "Back up and keep the structure intact. The pawn is safe; what matters now is forcing Black to move.",
];

const DRAW_KING = [
  "Keep probing with the king, but notice the problem: Black can mirror the approach and stay connected to the key squares.",
  "Try another angle. The move keeps the pawn protected, yet the defending king still has enough room to hold the blockade.",
  "This is the best practical question we can ask. Black's answer will show why activity alone does not make the position winning.",
  "Stay close to the pawn and test the edge of the defence. There is pressure here, just not a way through with correct play.",
  "The king keeps working because rushing the pawn would only make Black's job easier. Probe first, push later.",
  "Shuffle the king and make Black prove the draw again. A defender who forgets the opposition for one move can still get punished.",
];

const WIN_PAWN = [
  "The king has cleared enough of the road, so now the pawn gets its turn. Keep it moving while it is safely supported.",
  "We've done the king work; cash it in with a pawn push. Black has less room and one more promotion threat to worry about.",
  "Advance the pawn before Black can reorganise. The king stays close enough to escort it all the way.",
  "Time for the small piece to become the big problem. Push while your king controls the squares that matter.",
];

const DRAW_PAWN = [
  "Push the pawn and force the defender to show the setup. It gains space, but Black still reaches the square in front of it.",
  "The pawn advances because standing still teaches us nothing. Black's king remains close enough to rebuild the blockade.",
  "Give the pawn a try, but keep expectations sensible: without control of the key squares, one more rank does not change the result.",
  "Move the pawn up and make Black respond. The defence still works, but this is the most testing way to continue.",
];

const CHECK_LINES = [
  "It even comes with check — always nice when the lesson includes a little free tempo.",
  "The check forces Black to respond before the defending king can settle back into position.",
  "Check makes the decision for Black. The king has to move while our plan keeps rolling.",
];

const pick = (items, seed) => items[Math.abs(seed) % items.length];
const rank = (square) => Number(square[1]);
const file = (square) => square.charCodeAt(0) - 97;

function moveFacts(step) {
  const chess = new Chess(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const piece = chess.get(from);
  const dx = file(to) - file(from);
  const dy = rank(to) - rank(from);
  const move = chess.move({ from, to, promotion: step.moveUci[4] ?? 'q' });
  if (!move) throw new Error(`Illegal shipped move at ply ${step.ply}: ${step.moveUci}`);
  const pawnSquare = chess.board().flat().find((p) => p?.type === 'p' && p.color === 'w')?.square ?? null;
  const kingSquare = chess.board().flat().find((p) => p?.type === 'k' && p.color === 'w')?.square ?? null;
  const pawnProtected = pawnSquare && kingSquare
    ? Math.max(Math.abs(file(pawnSquare) - file(kingSquare)), Math.abs(rank(pawnSquare) - rank(kingSquare))) === 1
    : false;
  return {
    piece: piece?.type,
    dx,
    dy,
    check: step.moveSan.includes('+') || step.moveSan.includes('#'),
    promotion: step.moveSan.includes('='),
    pawnProtected,
    destinationRank: rank(to),
  };
}

function explanation(line, step, lineIndex, playerMoveIndex, playerMoveCount) {
  const facts = moveFacts(step);
  // Advancing by one per player move cycles through the whole phrase bank;
  // using the raw ply here creates short modulo loops on alternating plies.
  const seed = lineIndex * 31 + playerMoveIndex;
  const winning = line.expectedResult === 'win';
  const parts = [];

  if (playerMoveIndex === 0) {
    parts.push(pick(winning ? WIN_INTROS : DRAW_INTROS, lineIndex));
  }

  if (facts.promotion) {
    parts.push("The escort job is finished and the promotion square is clear. Give that pawn the upgrade it has been demanding all lesson.");
  } else if (facts.piece === 'p') {
    parts.push(pick(winning ? WIN_PAWN : DRAW_PAWN, seed));
    if (facts.destinationRank === 7 && facts.pawnProtected) {
      parts.push("On the seventh rank it is one step from promotion, and your king makes sure Black cannot simply take it.");
    }
  } else if (winning) {
    const family = facts.dy < 0 ? WIN_BACK : Math.abs(facts.dx) > 0 ? WIN_SIDEWAYS : WIN_FORWARD;
    parts.push(pick(family, seed));
  } else {
    parts.push(pick(DRAW_KING, seed));
  }

  if (facts.check && !facts.promotion) parts.push(pick(CHECK_LINES, seed));
  if (playerMoveIndex === playerMoveCount - 1 && !winning) {
    parts.push("The pattern is the point: every route meets the same calm defence, so the position stays drawn.");
  }

  return `${parts.join(' ')}\n\nPlay ${step.moveSan}.`;
}

let written = 0;
for (let lineIndex = 0; lineIndex < course.lines.length; lineIndex++) {
  const line = course.lines[lineIndex];
  const playerSteps = line.mainLine.filter((step) => step.mover === 'white');
  for (let i = 0; i < playerSteps.length; i++) {
    const step = playerSteps[i];
    // Preserve the hand-written tone benchmark in Level 1. The remaining
    // levels are reproducibly regenerated whenever this script runs.
    if (lineIndex === 0 && step.coachText) continue;
    step.coachText = explanation(line, step, lineIndex, i, playerSteps.length);
    written++;
  }
}

writeFileSync(PATH, `${JSON.stringify(course, null, 2)}\n`);
console.log(`Wrote ${written} local coach bubbles to ${PATH}.`);
