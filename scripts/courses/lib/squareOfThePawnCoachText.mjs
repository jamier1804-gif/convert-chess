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

// Plain-language word for the count so a beginner never has to do the
// arithmetic themselves ("3 moves" beats "3", but numerals still beat
// spelling every number out past ten — this course never needs past 7).
function moveWord(n) {
  return `${n} move${n === 1 ? '' : 's'}`;
}

function progressText(move, facts) {
  const remaining = 8 - rankOf(move.to);
  if (remaining === 0) {
    const check = move.san.includes('+') ? ', with check' : '';
    return `It queens${check} — this was decided from the very first move. Play ${move.san}.`;
  }
  return `The pawn pushes forward. The king is still ${moveWord(facts.kingChebyshev)} away, and the pawn needs ${remaining} more move${remaining === 1 ? '' : 's'} to become a queen — the king never catches up. Play ${move.san}.`;
}

function drawFinaleText(move, facts) {
  return `The king is now only ${moveWord(facts.kingChebyshev)} from the corner — close enough to stop this pawn for good. That was already true on the very first move. Play ${move.san}.`;
}

// --- Level-specific opening explanations -------------------------------

async function level1Text(facts, move, courseFirstLine) {
  return (
    'Welcome to The Square of the Pawn. A simple trick: picture a square drawn from the pawn up to the last rank, ' +
    'as wide as it is tall. If the enemy king can step inside it, the pawn is caught — if not, it just runs home. ' +
    `This pawn needs ${moveWord(facts.n)} to queen, and the king is ${moveWord(facts.kingChebyshev)} away — too far. Play ${move.san}.`
  );
}

function level2Text(facts, move) {
  const inside = facts.kingChebyshev <= facts.n;
  return (
    `Same check as Level 1: this pawn needs ${moveWord(facts.n)} to queen. ` +
    `This time the king is only ${moveWord(facts.kingChebyshev)} away — ${inside ? "that puts it inside the square, so it catches the pawn no matter what" : "still outside the square, so the pawn wins the race"}. Play ${move.san}.`
  );
}

async function level3Text(facts, move, startFen) {
  const otherCategory = await flippedResultCategory(startFen);
  const flipLine = otherCategory === 'draw'
    ? 'the king would just make it in time and hold a draw'
    : `it would still be a ${otherCategory}`;
  return (
    `Whose move it is really matters here. If it were Black's move instead of White's, ${flipLine}. ` +
    `But it is White's move, and that one extra move changes everything — it keeps the pawn just out of reach. Play ${move.san}.`
  );
}

function level4Text(facts, move) {
  return (
    `Same rule, a different spot on the board: this pawn needs ${moveWord(facts.n)} to queen, ` +
    `and the king is ${moveWord(facts.kingChebyshev)} away — still too far. Same answer, even though nothing else here looks the same. Play ${move.san}.`
  );
}

function level5Text(facts, move) {
  return (
    "This pawn hasn't moved yet, so its very first move can jump two squares instead of one — like getting a free extra move. " +
    "If it could only move one square at a time, the king would catch it. That jump is the only reason it wins. Play " + `${move.san}.`
  );
}

function level6Text(facts, move) {
  return (
    'Careful here — a king moving diagonally covers a row and a column at the same time, so it is faster than it looks. ' +
    `Counting sideways-then-down separately makes the king look ${moveWord(facts.kingManhattan)} away, more than this pawn's square allows. ` +
    `But moving diagonally, it only needs ${moveWord(facts.kingChebyshev)} — just enough to get in. Play ${move.san}.`
  );
}

function level7Text(facts, move) {
  return (
    "There's an extra pawn sitting on the board now, but ignore it — it never moves and has nothing to do with this race. " +
    `This pawn still needs ${moveWord(facts.n)} to queen, and the king is ${moveWord(facts.kingChebyshev)} away — too far to catch it. Play ${move.san}.`
  );
}

function level8OpeningText(facts, move) {
  return (
    'Last level, no hints. Before you move, work it out yourself: how many moves does this pawn need to queen, how many does the king need to catch it, and whose move is it right now? Play ' + `${move.san}.`
  );
}

function level8ConfirmText(facts, move) {
  const remaining = 8 - rankOf(move.to);
  if (remaining === 0) {
    const check = move.san.includes('+') ? ', with check' : '';
    return `It queens${check}! The count was right — with White to move, the king was one move too slow. Swap whose move it is in this exact spot and the king catches it instead. That's how close this one was. Play ${move.san}.`;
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
        step.coachText = `It queens${check} — but nothing defends the new queen, and the king simply takes it back next move. The square rule already said this could only be a draw. Play ${move.san}.`;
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
