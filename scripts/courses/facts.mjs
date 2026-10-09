/**
 * scripts/courses/facts.mjs
 *
 * Stage 5: turn the verified main line into per-step fact objects — the
 * ONLY input the coach-text stage is allowed to see. Every claim a fact
 * object makes (a move's category, an alternative's verdict, the
 * defender's reasoning) traces directly back to a tablebase lookup already
 * captured while building the line.
 */

import { Chess } from 'chess.js';

const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

function verboseMove(fen, uci) {
  const game = new Chess(fen);
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (!move) throw new Error(`illegal main-line move ${uci} in ${fen}`);
  return { game, move };
}

function pieceAt(game, square) {
  const piece = game.get(square);
  return piece ? { color: piece.color === 'w' ? 'white' : 'black', type: PIECE_NAMES[piece.type], square } : null;
}

function findKing(game, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === 'k' && piece.color === color) return piece.square;
    }
  }
  return null;
}

function listPieces(game) {
  const pieces = [];
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece) pieces.push({
        color: piece.color === 'w' ? 'white' : 'black',
        type: PIECE_NAMES[piece.type],
        square: piece.square,
      });
    }
  }
  return pieces;
}

function fileIndex(square) { return square.charCodeAt(0) - 97; }
function boardSquare(file, rank) { return `${'abcdefgh'[file]}${rank}`; }

function skewerAfterMove(game, move) {
  if (!game.inCheck() || !['r', 'b', 'q'].includes(move.piece)) return null;
  const king = findKing(game, move.color === 'w' ? 'b' : 'w');
  if (!king) return null;
  const attacker = move.to;
  const df = Math.sign(fileIndex(king) - fileIndex(attacker));
  const dr = Math.sign(Number(king[1]) - Number(attacker[1]));
  const aligned = df === 0 || dr === 0
    || Math.abs(fileIndex(king) - fileIndex(attacker)) === Math.abs(Number(king[1]) - Number(attacker[1]));
  if (!aligned || (df === 0 && dr === 0)) return null;

  let file = fileIndex(king) + df;
  let rank = Number(king[1]) + dr;
  while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
    const targetSquare = boardSquare(file, rank);
    const target = pieceAt(game, targetSquare);
    if (target) {
      const enemyColor = move.color === 'w' ? 'black' : 'white';
      return target.color === enemyColor && target.type !== 'king'
        ? { type: 'skewer', kingSquare: king, rearPiece: target.type, rearPieceSquare: targetSquare }
        : null;
    }
    file += df;
    rank += dr;
  }
  return null;
}

// The moved line piece pins an enemy piece to its own king: along one of the
// mover's lines, the first piece met is an enemy non-king and the next is the
// enemy king.
function pinAfterMove(game, move) {
  const lines = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
  const directions = move.piece === 'q' ? [...lines.r, ...lines.b] : lines[move.piece];
  if (!directions) return null;
  const enemyColor = move.color === 'w' ? 'black' : 'white';
  for (const [df, dr] of directions) {
    let pinned = null;
    let file = fileIndex(move.to) + df;
    let rank = Number(move.to[1]) + dr;
    while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
      const target = pieceAt(game, boardSquare(file, rank));
      if (target) {
        if (target.color !== enemyColor) break;
        if (!pinned) {
          if (target.type === 'king') break;
          pinned = target;
        } else {
          if (target.type === 'king') {
            return { type: 'pin', kingSquare: target.square, pinnedPiece: pinned.type, rearPieceSquare: pinned.square };
          }
          break;
        }
      }
      file += df;
      rank += dr;
    }
  }
  return null;
}

function responseKind(previous, current) {
  if (!previous?.move.givesCheck) return null;
  if (current.move.piece === 'king') return 'king-move';
  if (current.move.isCapture && current.move.to === previous.move.to) return 'capture-checking-piece';
  return 'block-check';
}

function buildMoveFact(step) {
  const positionPieces = listPieces(new Chess(step.fenBefore));
  const { game, move } = verboseMove(step.fenBefore, step.uci);
  return {
    positionPieces,
    piece: PIECE_NAMES[move.piece],
    from: move.from,
    to: move.to,
    isCapture: !!move.captured,
    capturedPiece: move.captured ? PIECE_NAMES[move.captured] : null,
    isPromotion: !!move.promotion,
    promotedTo: move.promotion ? PIECE_NAMES[move.promotion] : null,
    givesCheck: game.inCheck(),
    givesCheckmate: game.isCheckmate(),
    tactic: skewerAfterMove(game, move) ?? pinAfterMove(game, move),
  };
}

/** Pick 2-4 "tempting" alternatives to the move actually played: prefer
 * ones that look natural but only draw or lose, so the coach text can call
 * them out specifically ("Rd1 looks natural but only draws"). */
function pickAlternatives(playedUci, allMoves, resultFilter) {
  const others = allMoves.filter((m) => m.uci !== playedUci);
  const mistakes = others.filter((m) => !resultFilter(m));
  const nonMistakes = others.filter((m) => resultFilter(m));
  const picked = [...mistakes.slice(0, 4)];
  if (picked.length < 2) picked.push(...nonMistakes.slice(0, 2 - picked.length));
  return picked.slice(0, 4);
}

/**
 * Builds one fact object per mainline step. `expectedResult` is the
 * LINE's overall target ('win' or 'draw') — it changes what counts as
 * "preserving" the result for each mover and how alternatives are worded.
 */
export function buildFacts(mainLineSteps, expectedResult = 'win') {
  const moveFacts = mainLineSteps.map(buildMoveFact);
  return mainLineSteps.map((step, index) => {
    const isWhite = step.mover === 'white';
    const resultFilter = resultFilterFor(isWhite, expectedResult);

    const alternatives = pickAlternatives(step.uci, step.alternatives, resultFilter).map((m) => ({
      san: m.san,
      uci: m.uci,
      verdict: describeVerdict(m, isWhite, expectedResult),
    }));

    const fact = {
      ply: step.ply,
      mover: step.mover,
      fenBefore: step.fenBefore,
      fenAfter: step.fenAfter,
      san: step.san,
      uci: step.uci,
      checkpointId: step.checkpointId ?? null,
      alternatives,
      move: moveFacts[index],
    };
    const previous = index > 0 ? { step: mainLineSteps[index - 1], move: moveFacts[index - 1] } : null;
    fact.responseToPreviousMove = previous ? responseKind(previous, { step, move: moveFacts[index] }) : null;
    if (index >= 2 && mainLineSteps[index - 2].mover === step.mover) {
      fact.previousSequence = {
        moveSan: mainLineSteps[index - 2].san,
        tactic: moveFacts[index - 2].tactic,
        replySan: mainLineSteps[index - 1].san,
        replyKind: responseKind(
          { step: mainLineSteps[index - 2], move: moveFacts[index - 2] },
          { step: mainLineSteps[index - 1], move: moveFacts[index - 1] },
        ),
      };
    }
    const reply = mainLineSteps[index + 1];
    if (reply) {
      fact.lineReply = {
        san: reply.san,
        uci: reply.uci,
        piece: moveFacts[index + 1].piece,
        responseKind: responseKind({ step, move: moveFacts[index] }, { step: reply, move: moveFacts[index + 1] }),
      };
    }
    const followup = mainLineSteps[index + 2];
    if (followup && followup.mover === step.mover) {
      fact.lineFollowup = {
        san: followup.san,
        uci: followup.uci,
        piece: moveFacts[index + 2].piece,
        isCapture: moveFacts[index + 2].isCapture,
        capturedPiece: moveFacts[index + 2].capturedPiece,
        captureSquare: moveFacts[index + 2].isCapture ? moveFacts[index + 2].to : null,
      };
    }
    if (!isWhite && step.dtz != null) {
      fact.defenderReasoning = `Most stubborn defense available — every other legal move loses faster (dtz ${step.dtz} here vs. less for the alternatives).`;
    }
    return fact;
  });
}

function resultFilterFor(isWhite, expectedResult) {
  if (expectedResult === 'draw') {
    return (m) => m.category === 'draw';
  }
  return isWhite
    ? (m) => m.category === 'loss' || m.checkmate
    : (m) => m.category === 'win';
}

function describeVerdict(move, isWhiteMoverPerspective, expectedResult) {
  // `move.category` is already from the perspective of the side to move
  // AFTER the move (i.e. the opponent of whoever we're describing).
  if (expectedResult === 'draw') {
    if (move.category === 'draw') return isWhiteMoverPerspective ? 'still only draws (best try)' : 'holds the draw';
    if (isWhiteMoverPerspective) {
      if (move.category === 'win' || move.category === 'cursed-win') return 'hands the win away — a real mistake';
      if (move.category === 'loss' || move.category === 'blessed-loss') return 'actually wins (an unexpected extra try)';
      return 'unclear';
    }
    if (move.category === 'win' || move.category === 'cursed-win') return 'loses — lets the win through';
    if (move.category === 'loss' || move.category === 'blessed-loss') return 'actually wins for the defender (an unexpected escape)';
    return 'unclear';
  }
  if (isWhiteMoverPerspective) {
    if (move.category === 'loss' || move.checkmate) return 'still wins';
    if (move.category === 'draw' || move.category === 'blessed-loss') return 'only draws';
    if (move.category === 'win' || move.category === 'cursed-win') return 'throws the win away';
    return 'unclear';
  }
  if (move.category === 'win') return 'still loses (best try)';
  if (move.category === 'draw' || move.category === 'cursed-win') return 'lets the defender escape with a draw';
  if (move.category === 'loss' || move.category === 'blessed-loss') return 'loses faster';
  return 'unclear';
}
