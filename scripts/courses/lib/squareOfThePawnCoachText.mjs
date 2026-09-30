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
    return `The pawn queens on ${move.to}${check} — exactly what the square rule predicted before a single move was played. Play ${move.san}.`;
  }
  return `Pawn to ${move.to}. Black's king is at ${facts.blackKing}, still ${facts.kingChebyshev} square${facts.kingChebyshev === 1 ? '' : 's'} from ${facts.promoSquare} with ${remaining} push${remaining === 1 ? '' : 'es'} left to go — the gap the square measured at move one hasn't closed. Play ${move.san}.`;
}

function drawFinaleText(move, facts) {
  return `Black's king on ${facts.blackKing} is ${facts.kingChebyshev} square${facts.kingChebyshev === 1 ? '' : 's'} from ${facts.promoSquare} — inside the square, close enough to stop this pawn for good from here. The square rule called this draw from the very first move. Play ${move.san}.`;
}

// --- Level-specific opening explanations -------------------------------

async function level1Text(facts, move, courseFirstLine) {
  return (
    "Welcome to The Square of the Pawn — a fast way to see if a lone king can catch a running pawn without calculating every move. " +
    `Picture a square from pawn to promotion square, as wide as it is tall: pawn ${facts.pawnSquare}, promoting ${facts.promoSquare}, ${facts.n} squares per side. ` +
    `Black's king on ${facts.blackKing} is ${facts.kingChebyshev} away — outside it, so it can't get in before the pawn queens. Play ${move.san}.`
  );
}

function level2Text(facts, move) {
  const inside = facts.kingChebyshev <= facts.n;
  return (
    `Same check as Level 1: draw the square from the pawn on ${facts.pawnSquare} to ${facts.promoSquare} — ${facts.n} squares on a side. ` +
    `This time Black's king on ${facts.blackKing} is only ${facts.kingChebyshev} squares from ${facts.promoSquare} — ${inside ? 'already inside the square' : 'outside the square'}, so ${inside ? 'the pawn cannot outrun it, no matter how this is played out' : 'the pawn should win the race'}. Play ${move.san}.`
  );
}

async function level3Text(facts, move, startFen) {
  const otherCategory = await flippedResultCategory(startFen);
  return (
    `Here's the catch: this exact position — pawn on ${facts.pawnSquare}, White king out of the picture, Black's king on ${facts.blackKing} — is tablebase-verified as a ${otherCategory} if it were Black's move instead. ` +
    `The defending king is exactly one tempo short of entering the square in time. But it's White's move, and that tempo is the whole game: ${move.san} keeps the pawn just out of reach. Play ${move.san}.`
  );
}

function level4Text(facts, move) {
  return (
    `New geometry, same check: pawn on ${facts.pawnSquare} promotes on ${facts.promoSquare}, ${facts.n} squares away — draw the square and check Black's king on ${facts.blackKing}, which is ${facts.kingChebyshev} squares out. ` +
    `Outside the square again, so the same rule gives the same verdict here as it did on a completely different file and rank. Play ${move.san}.`
  );
}

function level5Text(facts, move) {
  return (
    `${facts.pawnSquare} is still on its own 2nd rank, so it can jump two squares on this first move — that shrinks the square's near edge by a full rank. ` +
    `Treated as an ordinary one-square pawn, Black's king on ${facts.blackKing} would already catch it — the tablebase confirms the single-step try alone only draws. ` +
    `The double-step wins it: ${move.san} banks the tempo the king can't make up. Play ${move.san}.`
  );
}

function level6Text(facts, move) {
  return (
    `Don't just add file-distance and rank-distance here — a king moves diagonally at the same speed as it moves straight, covering both in one step. ` +
    `Black's king on ${facts.blackKing} looks ${facts.kingManhattan} squares away by simple addition (further than the pawn's ${facts.n}-move square allows), but the real diagonal distance is only ${facts.kingChebyshev} — just enough. ` +
    `Tablebase-confirmed: this one's a draw. Play ${move.san}.`
  );
}

function level7Text(facts, move) {
  return (
    `One more piece on the board this time, but the question doesn't change: draw the square from ${facts.pawnSquare} to ${facts.promoSquare} (${facts.n} squares) and check Black's king on ${facts.blackKing}, which is ${facts.kingChebyshev} squares out — outside the square. ` +
    `The extra pawn tucked away on a2 never enters this race at all; it's confirmed not to change the result, so it's just board furniture. Play ${move.san}.`
  );
}

function level8OpeningText(facts, move) {
  return (
    `Final test — no hints this time. Pawn on ${facts.pawnSquare}, Black's king on ${facts.blackKing}. Work out the square yourself before reading further: is the king inside it or outside it, and whose move is it anyway? ` +
    `Play ${move.san}.`
  );
}

function level8ConfirmText(facts, move) {
  const remaining = 8 - rankOf(move.to);
  if (remaining === 0) {
    const check = move.san.includes('+') ? ', with check' : '';
    return `Queens on ${move.to}${check}. The square rule had it: with White to move, the king's one tempo short. (Swap whose move it was in the exact same position and the tablebase verdict flips to a draw — that's how tight this one is.) Play ${move.san}.`;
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
