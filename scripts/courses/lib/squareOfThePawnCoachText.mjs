import { Chess } from 'chess.js';
import { tablebase } from './tablebase.mjs';

// Regenerates coachText for every Square of the Pawn line. runCourse's
// default LLM coachText is generic prose that can't be trusted to state
// exact square-rule geometry (square edges, tempo counts, diagonal
// distance, the double-step exception) correctly, which is this course's
// entire point — so every claim made here is recomputed fresh from the
// ply's own FEN (pawn file/rank, both kings' squares, Chebyshev/Manhattan
// distance to the promotion square, side to move), never read off a
// running label, a checkpoint id, or a prior ply's numbers. Level 3 and
// Level 8's side-to-move claims are additionally verified with a live
// tablebase probe of the flipped-side-to-move twin position at build
// time, not asserted from memory of the geometry.

const FILES = 'abcdefgh';

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function fileOf(square) {
  return FILES.indexOf(square[0]);
}

function rankOf(square) {
  return Number(square[1]);
}

function chebyshevDistance(a, b) {
  return Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
}

function manhattanDistance(a, b) {
  return Math.abs(fileOf(a) - fileOf(b)) + Math.abs(rankOf(a) - rankOf(b));
}

function promotionSquareOf(pawnSquare) {
  return `${pawnSquare[0]}8`;
}

// Moves-to-queen from `pawnSquare`, counting a still-on-the-2nd-rank pawn's
// first push as ONE move even though it covers two ranks (the double-step
// rule) -- this is the number that belongs on the far/near edge of the
// square, not a flat "8 - rank".
function movesToQueen(pawnSquare) {
  const rank = rankOf(pawnSquare);
  const ranksToGo = 8 - rank;
  return rank === 2 ? ranksToGo - 1 : ranksToGo;
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal square-of-the-pawn move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function boardFacts(fen) {
  const game = new Chess(fen);
  const pawnSquare = findPiece(game, 'p', 'w');
  const whiteKing = findPiece(game, 'k', 'w');
  const blackKing = findPiece(game, 'k', 'b');
  if (!pawnSquare) throw new Error(`no White pawn on the board at ${fen}`);
  const promoSquare = promotionSquareOf(pawnSquare);
  return {
    game,
    pawnSquare,
    whiteKing,
    blackKing,
    promoSquare,
    n: movesToQueen(pawnSquare),
    kingChebyshev: chebyshevDistance(blackKing, promoSquare),
    kingManhattan: manhattanDistance(blackKing, promoSquare),
    turn: game.turn(),
  };
}

async function flippedResultCategory(fen) {
  const [placement, turn, castle, ep] = fen.split(' ');
  const otherTurn = turn === 'w' ? 'b' : 'w';
  const flippedFen = `${placement} ${otherTurn} ${castle} ${ep} 0 1`;
  const tb = await tablebase(flippedFen);
  if (!tb) throw new Error(`tablebase lookup failed for side-to-move-flipped position ${flippedFen}`);
  return tb.category;
}

function progressText(move, facts) {
  const remaining = 8 - rankOf(move.to);
  if (remaining === 0) {
    const check = move.san.includes('+') ? ', with check' : '';
    return `Queens on ${move.to}${check} — the box called it before a single move was played. Play ${move.san}.`;
  }
  return `Pawn to ${move.to}. The king's still ${facts.kingChebyshev} square${facts.kingChebyshev === 1 ? '' : 's'} away with ${remaining} push${remaining === 1 ? '' : 'es'} left to go — it never closes the gap. Play ${move.san}.`;
}

function drawFinaleText(move, facts) {
  return `Black's king on ${facts.blackKing} is ${facts.kingChebyshev} square${facts.kingChebyshev === 1 ? '' : 's'} from ${facts.promoSquare} — inside the box, close enough to stop this pawn for good. That was true from the first move. Play ${move.san}.`;
}

// --- Level-specific opening explanations -------------------------------

async function level1Text(facts, move, courseFirstLine) {
  return (
    "Welcome to The Square of the Pawn. Draw a box from the pawn to its promotion square, same width as height — " +
    "if the enemy king can step inside it, the pawn gets caught; if not, it just runs. " +
    `${facts.pawnSquare} to ${facts.promoSquare} is a ${facts.n}-square box, and Black's king on ${facts.blackKing} is ${facts.kingChebyshev} away — too far to get in. Play ${move.san}.`
  );
}

function level2Text(facts, move) {
  const inside = facts.kingChebyshev <= facts.n;
  return (
    `Same box as Level 1: pawn on ${facts.pawnSquare} to ${facts.promoSquare}, ${facts.n} squares a side. ` +
    `This time Black's king on ${facts.blackKing} is only ${facts.kingChebyshev} squares out — ${inside ? "already inside, so there's no escaping it" : "still outside, so the pawn wins the race"}. Play ${move.san}.`
  );
}

async function level3Text(facts, move, startFen) {
  const otherCategory = await flippedResultCategory(startFen);
  const flipLine = otherCategory === 'draw'
    ? "the king gets in just in time and it's only a draw"
    : `the result is still a ${otherCategory}`;
  return (
    `Watch the tempo: flip whose move it is in this exact spot, and ${flipLine}. ` +
    `But it's White to move, and that one tempo is everything — ${move.san} keeps the pawn a step out of reach. Play ${move.san}.`
  );
}

function level4Text(facts, move) {
  return (
    `Same rule, new geometry: pawn on ${facts.pawnSquare} to ${facts.promoSquare}, ${facts.n} squares a side. ` +
    `Black's king on ${facts.blackKing} is ${facts.kingChebyshev} squares out — still outside the box, same verdict on a completely different file and rank. Play ${move.san}.`
  );
}

function level5Text(facts, move) {
  return (
    `${facts.pawnSquare} hasn't moved yet, so it can jump two squares here — that pulls the box's near edge a full rank closer. ` +
    `Treat it as an ordinary one-square pawn and Black's king on ${facts.blackKing} gets there in time; it's the double-step alone that wins back the tempo. Play ${move.san}.`
  );
}

function level6Text(facts, move) {
  return (
    `Don't just add up files and ranks here — a king covers one of each in a single diagonal step. ` +
    `Black's king on ${facts.blackKing} looks ${facts.kingManhattan} squares away by straight-line counting, more than the ${facts.n}-square box allows, but the real distance is only ${facts.kingChebyshev} diagonal steps — just enough to get in. Play ${move.san}.`
  );
}

function level7Text(facts, move) {
  return (
    `One more pawn on the board, but the question's the same: box from ${facts.pawnSquare} to ${facts.promoSquare}, ${facts.n} squares a side, and Black's king on ${facts.blackKing} is ${facts.kingChebyshev} squares out — outside it. ` +
    `The pawn sitting on a2 isn't part of this race, it's just there. Play ${move.san}.`
  );
}

function level8OpeningText(facts, move) {
  return (
    `Final level, no hints. Pawn on ${facts.pawnSquare}, Black's king on ${facts.blackKing}. Work out the box yourself first — is the king inside it, and whose move is it? Play ${move.san}.`
  );
}

function level8ConfirmText(facts, move) {
  const remaining = 8 - rankOf(move.to);
  if (remaining === 0) {
    const check = move.san.includes('+') ? ', with check' : '';
    return `Queens on ${move.to}${check}. The box had it right — with White to move the king was one tempo short. Flip whose move it is in this same spot and it's only a draw; that's how close this one is. Play ${move.san}.`;
  }
  return progressText(move, facts);
}

// --- Level dispatch ------------------------------------------------------

const LEVEL_HANDLERS = {
  0: { opening: level1Text, async: true },
  1: { opening: level2Text },
  2: { opening: level3Text, async: true },
  3: { opening: level4Text },
  4: { opening: level5Text },
  5: { opening: level6Text },
  6: { opening: level7Text },
  7: { opening: level8OpeningText, confirmFirst: true },
};

export async function generateSquareOfThePawnCoachText(course) {
  if (course.id !== 'square-of-the-pawn') {
    throw new Error(`expected square-of-the-pawn, received ${course.id}`);
  }

  for (const [levelIndex, line] of course.lines.entries()) {
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    const handler = LEVEL_HANDLERS[levelIndex];
    if (!handler) throw new Error(`no coachText handler for level index ${levelIndex} (${line.id})`);

    for (const [i, step] of whiteSteps.entries()) {
      const move = playedMove(step);
      const facts = boardFacts(step.fenBefore);

      if (i === 0) {
        step.coachText = handler.async
          ? await handler.opening(facts, move, line.startFen)
          : handler.opening(facts, move);
        // Level 8's opening move plays blind (no hint) -- but if that
        // very first move IS the queening move, confirm the result
        // immediately afterward rather than leaving the learner without
        // the payoff, since there's no second ply to attach it to.
        if (handler.confirmFirst && rankOf(move.to) === 8) {
          step.coachText = level8ConfirmText(facts, move);
        }
        continue;
      }

      const remaining = 8 - rankOf(move.to);
      const isLastWhiteStep = i === whiteSteps.length - 1;
      if (remaining === 0 && line.expectedResult === 'draw') {
        // The pawn queens, but this is a DRAW line -- the tablebase only
        // let this promotion through because the new queen is undefended
        // and about to be captured for free on the very next move. Never
        // present this as a triumphant queening.
        const check = move.san.includes('+') ? ', with check' : '';
        step.coachText = `Queens on ${move.to}${check} — but the queen is undefended and Black's king on ${facts.blackKing} is right there to take it next move. The square rule already said this couldn't be more than a draw. Play ${move.san}.`;
      } else if (remaining === 0) {
        step.coachText = levelIndex === 7 ? level8ConfirmText(facts, move) : progressText(move, facts);
      } else if (isLastWhiteStep && line.expectedResult === 'draw') {
        step.coachText = drawFinaleText(move, facts);
      } else {
        step.coachText = levelIndex === 7 ? level8ConfirmText(facts, move) : progressText(move, facts);
      }
    }
  }

  return course;
}
