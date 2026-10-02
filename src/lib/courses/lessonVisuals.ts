import { Chess } from 'chess.js';
import type { Arrow, Square } from '$lib/types';
import type { Line, MainLineStep } from '$lib/courses/types';

export interface LessonVisuals {
  arrows: Arrow[];
  squares: Square[];
  note: string;
}

type BoardPiece = { piece: string; square: string };

function piecesFromFen(fen: string): BoardPiece[] {
  const pieces: BoardPiece[] = [];
  let rank = 8;
  let file = 0;
  for (const char of fen.split(' ')[0]) {
    if (char === '/') {
      rank -= 1;
      file = 0;
      continue;
    }
    if (/\d/.test(char)) {
      file += Number(char);
      continue;
    }
    pieces.push({ piece: char, square: `${'abcdefgh'[file]}${rank}` });
    file += 1;
  }
  return pieces;
}

function fileIndex(square: string): number {
  return square.charCodeAt(0) - 97;
}

function square(file: number, rank: number): string {
  return `${'abcdefgh'[file]}${rank}`;
}

function allSquaresOnFile(file: number): Square[] {
  return Array.from({ length: 8 }, (_, index) => ({
    square: square(file, index + 1),
    brush: 'b' as const,
    fill: true,
  }));
}

function allSquaresOnRank(rank: number): Square[] {
  return Array.from({ length: 8 }, (_, file) => ({
    square: square(file, rank),
    brush: 'b' as const,
    fill: true,
  }));
}

// Draws the actual geometric square (gold) plus the defending king's square
// (blue) fresh from THIS ply's own fenBefore — every level, every White
// move, not just the course's first position. Recomputed per ply (never
// cached from the line's startFen) so the box visibly shrinks as the pawn
// advances and the king's blue marker tracks its real square each move.
function pawnSquareRuleVisuals(step: MainLineStep): LessonVisuals | null {
  const pieces = piecesFromFen(step.fenBefore);
  const pawn = pieces.find((piece) => piece.piece === 'P');
  const enemyKing = pieces.find((piece) => piece.piece === 'k');
  if (!pawn || !enemyKing) return null;

  const pawnFile = fileIndex(pawn.square);
  const pawnRank = Number(pawn.square[1]);
  const kingFile = fileIndex(enemyKing.square);
  const kingRank = Number(enemyKing.square[1]);
  // A pawn still on its own 2nd rank can double-step, pulling the box's
  // near edge a full rank closer — mirrors squareOfThePawnCoachText.mjs's
  // movesToQueen so this overlay never contradicts what the text claims.
  const movesToPromote = pawnRank === 2 ? 8 - pawnRank - 1 : 8 - pawnRank;
  const candidateEdges = [pawnFile - movesToPromote, pawnFile + movesToPromote].filter((file) => file >= 0 && file <= 7);
  if (!candidateEdges.length) return null;
  // Near an edge, only one full square fits on the board. When both fit,
  // draw the one facing the defending king.
  const edgeFile = candidateEdges.length === 1 ? candidateEdges[0] : candidateEdges.reduce((best, candidate) => (Math.abs(candidate - kingFile) < Math.abs(best - kingFile) ? candidate : best));
  const fromFile = Math.min(pawnFile, edgeFile);
  const toFile = Math.max(pawnFile, edgeFile);

  // Fill the complete geometric zone, not merely its outline — the zone is
  // the concept being taught, so every highlighted cell earns its place.
  const squares: Square[] = [];
  for (let rank = pawnRank; rank <= 8; rank += 1) {
    for (let file = fromFile; file <= toFile; file += 1) {
      squares.push({ square: square(file, rank), brush: 'y', fill: true });
    }
  }
  const kingInside = kingFile >= fromFile && kingFile <= toFile && kingRank >= pawnRank;
  squares.push({ square: enemyKing.square, brush: 'b', fill: true });

  return {
    arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
    squares,
    note: kingInside
      ? `Gold marks the square; blue is the defending king on ${enemyKing.square} — already inside, so the pawn can't escape it.`
      : `Gold marks the square; blue is the defending king on ${enemyKing.square} — still outside, so the pawn runs it down.`,
  };
}

// Rook Pawn Exception: the promotion corner (gold) plus the defending
// king's own square (blue), with the note stating the real, mechanically
// computed king-move distance between them — never an asserted "inside the
// zone" verdict, since whether that king actually draws also depends on
// whose move it is (this course's own Level 5/7 point). Recomputed fresh
// from THIS ply's own fenBefore every White move, not just the line's
// first — the corner target never moves, but the defending king's distance
// to it shrinks or grows exactly as the position plays out.
function rookPawnExceptionVisuals(step: MainLineStep): LessonVisuals | null {
  const pieces = piecesFromFen(step.fenBefore);
  const pawn = pieces.find((piece) => piece.piece === 'P');
  const defendingKing = pieces.find((piece) => piece.piece === 'k');
  if (!pawn || !defendingKing) return null;

  const pawnFile = fileIndex(pawn.square);
  // Every position in this course has White's pawn queening on rank 8 —
  // the corner square this course is actually about is always this file's
  // 8th-rank square.
  const corner = square(pawnFile, 8);
  const kingFile = fileIndex(defendingKing.square);
  const kingRank = Number(defendingKing.square[1]);
  const distance = Math.max(Math.abs(kingFile - pawnFile), Math.abs(8 - kingRank));

  return {
    arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
    squares: [
      { square: corner, brush: 'y', fill: true },
      { square: defendingKing.square, brush: 'b', fill: true },
    ],
    note: distance === 0
      ? `Gold marks ${corner}, the promotion corner. Blue is the defending king — already standing on it.`
      : `Gold marks ${corner}, the promotion corner. Blue is the defending king on ${defendingKing.square}, ${distance} king move${distance === 1 ? '' : 's'} away.`,
  };
}

// Breakthrough: every White move is a pawn move, and the course is about
// one thing — sacrificing a pawn to clear a path for another. For a
// capturing move, red marks the square the sacrificed/capturing pawn left
// and blue marks the square it lands on (the square given up or won).
// Gold always marks the file of whichever White pawn is passed (no Black
// pawn left on its file or the two adjacent files, ahead of it) right
// after this move — the running pawn the whole sacrifice was for.
// Recomputed fresh from THIS ply's own fenBefore/fenAfter every White
// move, never cached from the line's start, so the gold file only appears
// once a pawn actually IS passed (never before the sacrifice that creates
// it) and tracks whichever pawn holds that status as the position changes.
function isPawnPassed(pieces: BoardPiece[], pawnSquare: string, isWhite: boolean): boolean {
  const file = fileIndex(pawnSquare);
  const rank = Number(pawnSquare[1]);
  const enemyPawn = isWhite ? 'p' : 'P';
  return !pieces.some((piece) => {
    if (piece.piece !== enemyPawn) return false;
    const otherFile = fileIndex(piece.square);
    if (Math.abs(otherFile - file) > 1) return false;
    const otherRank = Number(piece.square[1]);
    return isWhite ? otherRank > rank : otherRank < rank;
  });
}

function breakthroughVisuals(step: MainLineStep): LessonVisuals | null {
  const game = new Chess(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const move = game.move({ from, to, promotion: step.moveUci[4] });
  if (!move || move.piece !== 'p') return null;

  const after = piecesFromFen(step.fenAfter);
  const isWhite = move.color === 'w';
  const ownPawn = isWhite ? 'P' : 'p';
  const passedPawn = after
    .filter((piece) => piece.piece === ownPawn)
    .find((piece) => isPawnPassed(after, piece.square, isWhite));

  const squares: Square[] = [];
  if (move.captured) {
    squares.push({ square: from, brush: 'r', fill: true });
    squares.push({ square: to, brush: 'b', fill: true });
  }
  let note: string;
  if (passedPawn) {
    const passedFile = fileIndex(passedPawn.square);
    for (let rank = 1; rank <= 8; rank += 1) {
      squares.push({ square: square(passedFile, rank), brush: 'y', fill: true });
    }
    note = move.captured
      ? `Red is the pawn that gave itself up on ${to}; gold marks the ${passedPawn.square[0]}-file, now clear for White's pawn on ${passedPawn.square} to run.`
      : `Gold marks the ${passedPawn.square[0]}-file, clear for White's pawn on ${passedPawn.square} to run all the way to promotion.`;
  } else if (move.captured) {
    note = `Red is the pawn that gave itself up on ${to} — blue is where it fell, clearing the way for another pawn.`;
  } else {
    return null;
  }

  return {
    arrows: [{ orig: from, dest: to, brush: 'g' }],
    squares,
    note,
  };
}

const SQUARE_PATTERN = /\b[a-h][1-8]\b/g;

function squaresIn(text: string): string[] {
  return text.match(SQUARE_PATTERN) ?? [];
}

function splitIntoSentences(text: string): string[] {
  return text.split(/(?<=[.?!])\s+/);
}

// Extracts only the squares the lesson text itself names as key squares for
// the pawn in play. This never re-derives key squares from geometry — it
// reads back exactly what the already oracle-verified coachText already
// asserts, so the overlay can never contradict the shipped teaching text.
// Recognised phrasings (all seen verbatim in the published course):
//   "This pawn's key squares are d6, e6 and f6"
//   "key squares (b5, c5, d5)" / "key square (c6, d6 or e6)"
//   "keep Black's king off d6, e6 and f6 — this pawn's key squares —"
//   "it takes this pawn's key square e6"
// A sentence that merely mentions "a key square" without naming one (e.g.
// "Kf5 reaches a key square") yields nothing, by design: guessing which
// square that is would be inventing a claim the text doesn't make.
function extractNamedKeySquares(text: string): Set<string> {
  const found = new Set<string>();
  for (const sentence of splitIntoSentences(text)) {
    if (!/key square/i.test(sentence)) continue;

    const listAfterAre = /key squares?\s+are\s+(.*)$/i.exec(sentence);
    if (listAfterAre) {
      for (const sq of squaresIn(listAfterAre[1])) found.add(sq);
      continue;
    }

    const listInParens = /key squares?\s*\(([^)]*)\)/i.exec(sentence);
    if (listInParens) {
      for (const sq of squaresIn(listInParens[1])) found.add(sq);
      continue;
    }

    const listBeforeDash = /off\s+([a-h][1-8](?:[,\s]+(?:and|or)?\s*[a-h][1-8])*)\s*[—-]\s*this pawn'?s key squares?\s*[—-]/i.exec(sentence);
    if (listBeforeDash) {
      for (const sq of squaresIn(listBeforeDash[1])) found.add(sq);
      continue;
    }

    const singleSquare = /key square\s+([a-h][1-8])\b/i.exec(sentence);
    if (singleSquare) {
      found.add(singleSquare[1].toLowerCase());
    }
  }
  return found;
}

function keySquareVisuals(line: Line, stepIndex: number): LessonVisuals | null {
  const step = line.mainLine[stepIndex];
  if (!step) return null;

  // Squares accumulate across the line: once the coachText names a pawn's
  // key squares, they stay valid (the pawn hasn't moved) and stay marked on
  // every later step of the same short line, rather than flashing once.
  const namedSquares = new Set<string>(line.keySquares ?? []);
  for (let i = 0; i <= stepIndex; i += 1) {
    const text = line.mainLine[i].coachText;
    if (!text) continue;
    for (const sq of extractNamedKeySquares(text)) namedSquares.add(sq);
  }

  const arrow: Arrow = {
    orig: step.moveUci.slice(0, 2),
    dest: step.moveUci.slice(2, 4),
    brush: 'g',
  };

  if (namedSquares.size === 0) {
    // The move itself is still worth an arrow even when this particular
    // step's text doesn't name a key square explicitly.
    return { arrows: [arrow], squares: [], note: '' };
  }

  const squares: Square[] = Array.from(namedSquares)
    .sort()
    .map((sq) => ({ square: sq, brush: 'y', fill: true }));

  return {
    arrows: [arrow],
    squares,
    note: squares.length === 1 ? `Gold marks ${squares[0].square}, the key square for this pawn.` : `Gold marks this pawn's key squares: ${squares.map((s) => s.square).join(', ')}.`,
  };
}

function cutoffWallVisuals(step: MainLineStep, lineIndex: number): LessonVisuals | null {
  // Level 1 (index 0) introduces a file wall. Level 3 (index 2) is the
  // rotated example, where the same idea becomes a rank wall — see
  // build-cutting-off-the-king.mjs's LEVEL_SPECS for the curriculum this
  // indexing tracks.
  if (lineIndex !== 0 && lineIndex !== 2) return null;
  const game = new Chess(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const moved = game.get(from as Parameters<Chess['get']>[0]);
  if (moved?.type !== 'r') return null;

  const fileWall = lineIndex === 0;
  return {
    arrows: [{ orig: from, dest: to, brush: 'g' }],
    squares: fileWall ? allSquaresOnFile(fileIndex(to)) : allSquaresOnRank(Number(to[1])),
    note: fileWall ? `Blue shows the ${to[0]}-file wall: the king cannot cross a line controlled by the rook.` : `Blue shows the ${to[1]}th-rank wall: the rook keeps the king on the far side.`,
  };
}

function shortSideDefenseVisuals(line: Line, step: MainLineStep, lineIndex: number): LessonVisuals | null {
  // Introduce the board geography once. Later lessons rely on the player
  // recognising it without painting half the board on every move.
  if (lineIndex !== 0) return null;
  const pieces = piecesFromFen(step.fenBefore);
  const pawn = pieces.find((piece) => piece.piece.toLowerCase() === 'p');
  const defendingKing = pieces.find((piece) => piece.piece === (pawn?.piece === 'p' ? 'K' : 'k'));
  if (!pawn || !defendingKing) return null;

  const pawnFile = fileIndex(pawn.square);
  const kingFile = fileIndex(defendingKing.square);
  const kingIsRight = kingFile > pawnFile;
  const shortFiles = kingIsRight ? Array.from({ length: 7 - pawnFile }, (_, index) => pawnFile + index + 1) : Array.from({ length: pawnFile }, (_, index) => index);
  const longFiles = kingIsRight ? Array.from({ length: pawnFile }, (_, index) => index) : Array.from({ length: 7 - pawnFile }, (_, index) => pawnFile + index + 1);

  return {
    arrows: [
      {
        orig: step.moveUci.slice(0, 2),
        dest: step.moveUci.slice(2, 4),
        brush: 'g',
      },
    ],
    squares: [
      ...shortFiles.map((file) => ({
        square: square(file, 1),
        brush: 'y' as const,
        fill: true,
      })),
      ...longFiles.map((file) => ({
        square: square(file, 1),
        brush: 'b' as const,
        fill: true,
      })),
    ],
    note: 'Gold is the short side for the king. Blue is the long side, which the rook needs for distant checks.',
  };
}

function bishopKnightMateVisuals(line: Line, step: MainLineStep): LessonVisuals | null {
  const finalPosition = line.mainLine.at(-1)?.fenAfter;
  if (!finalPosition) return null;
  const finalKing = piecesFromFen(finalPosition).find((piece) => piece.piece === 'k')?.square;
  const bishop = piecesFromFen(line.startFen).find((piece) => piece.piece === 'B')?.square;
  if (!finalKing || !bishop) return null;
  const bishopIsLight = (fileIndex(bishop) + Number(bishop[1])) % 2 === 0;
  const eligibleCorners = bishopIsLight ? ['a8', 'h1'] : ['a1', 'h8'];
  const targetCorner = eligibleCorners.reduce((best, candidate) => {
    const distance = Math.max(Math.abs(fileIndex(finalKing) - fileIndex(candidate)), Math.abs(Number(finalKing[1]) - Number(candidate[1])));
    const bestDistance = Math.max(Math.abs(fileIndex(finalKing) - fileIndex(best)), Math.abs(Number(finalKing[1]) - Number(best[1])));
    return distance < bestDistance ? candidate : best;
  });

  const game = new Chess(step.fenAfter);
  const defendingKing = piecesFromFen(step.fenAfter).find((piece) => piece.piece === 'k')?.square;
  if (!defendingKing) return null;

  const kingFile = fileIndex(defendingKing);
  const kingRank = Number(defendingKing[1]);
  const controlledEscapes: Square[] = [];
  for (let df = -1; df <= 1; df += 1) {
    for (let dr = -1; dr <= 1; dr += 1) {
      if (df === 0 && dr === 0) continue;
      const nextFile = kingFile + df;
      const nextRank = kingRank + dr;
      if (nextFile < 0 || nextFile > 7 || nextRank < 1 || nextRank > 8) continue;
      const candidate = square(nextFile, nextRank);
      if (candidate !== targetCorner && game.isAttacked(candidate as Parameters<Chess['isAttacked']>[0], 'w')) {
        controlledEscapes.push({ square: candidate, brush: 'b', fill: true });
      }
    }
  }

  return {
    arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
    squares: [
      { square: targetCorner, brush: 'y', fill: true },
      ...controlledEscapes.sort((a, b) => a.square.localeCompare(b.square)),
    ],
    note: `Gold marks ${targetCorner}, the bishop-coloured mating corner. Blue marks nearby squares your pieces control after this move.`,
  };
}

function triangulationVisuals(step: MainLineStep): LessonVisuals | null {
  // Every learner move gets a green arrow. On the ply that mechanically
  // completes the triangle, also mark the return square in gold so the
  // tempo-switching loop remains visually distinct from the conversion.
  const arrow = { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' as const };
  if (step.checkpointId !== 'triangulate') {
    return { arrows: [arrow], squares: [], note: '' };
  }
  const to = step.moveUci.slice(2, 4);
  return {
    arrows: [arrow],
    squares: [{ square: to, brush: 'y', fill: true }],
    note: `Gold marks ${to}: the king completes its three-square circuit and hands Black the move.`,
  };
}

function lucenaVisuals(line: Line, step: MainLineStep): LessonVisuals | null {
  const startPieces = piecesFromFen(line.startFen);
  // The promoting pawn can belong to either side depending on the line —
  // most levels have White promoting, but a pawn could just as easily
  // belong to Black with the board effectively mirrored. Whichever side
  // owns the pawn determines the promotion rank and who is "defending".
  const whitePawn = startPieces.find((piece) => piece.piece === 'P');
  const blackPawn = startPieces.find((piece) => piece.piece === 'p');
  const pawn = whitePawn ?? blackPawn;
  if (!pawn) return null;
  const promotionRank = whitePawn ? '8' : '1';
  const promotionSquare = `${pawn.square[0]}${promotionRank}`;
  const before = new Chess(step.fenBefore);
  const beforePieces = piecesFromFen(step.fenBefore);
  // The defending rook is always the one belonging to whichever side does
  // NOT own the pawn, and it's that rook giving the checks.
  const defendingRook = beforePieces.find((piece) => piece.piece === (whitePawn ? 'r' : 'R'))?.square;
  const checkedKing = beforePieces.find((piece) => piece.piece === (whitePawn ? 'K' : 'k'))?.square;
  const tactic = skewerVisuals(step);
  const arrows: Arrow[] = tactic?.arrows ?? [
    { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' },
  ];

  if (before.inCheck() && defendingRook && checkedKing) {
    arrows.push({ orig: defendingRook, dest: checkedKing, brush: 'r' });
  }

  const bridgeSquares = step.checkpointId === 'build-bridge'
    ? allSquaresOnRank(4).filter((item) => item.square !== promotionSquare)
    : [];
  const noteParts = [`Gold marks ${promotionSquare}, the promotion square.`];
  if (bridgeSquares.length) noteParts.push('Blue marks the fourth-rank bridge.');
  if (before.inCheck()) noteParts.push('Red shows the incoming rook check.');
  else if (tactic) noteParts.push('Red shows the verified skewer behind the checked king.');

  return {
    arrows,
    squares: [
      { square: promotionSquare, brush: 'y', fill: true },
      ...bridgeSquares,
    ],
    note: noteParts.join(' '),
  };
}

function rayBeyondKing(attacker: string, king: string): string[] {
  const fileDelta = Math.sign(fileIndex(king) - fileIndex(attacker));
  const rankDelta = Math.sign(Number(king[1]) - Number(attacker[1]));
  const aligned = fileDelta === 0 || rankDelta === 0 || Math.abs(fileIndex(king) - fileIndex(attacker)) === Math.abs(Number(king[1]) - Number(attacker[1]));
  if (!aligned || (fileDelta === 0 && rankDelta === 0)) return [];

  const out: string[] = [];
  let file = fileIndex(king) + fileDelta;
  let rank = Number(king[1]) + rankDelta;
  while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
    out.push(square(file, rank));
    file += fileDelta;
    rank += rankDelta;
  }
  return out;
}

function skewerVisuals(step: MainLineStep): LessonVisuals | null {
  if (!step.moveSan.includes('+')) return null;
  const game = new Chess(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const move = game.move({ from, to, promotion: step.moveUci[4] });
  if (!move || !['r', 'b', 'q'].includes(move.piece)) return null;

  const board = piecesFromFen(game.fen());
  const enemyKing = board.find((piece) => piece.piece === (move.color === 'w' ? 'k' : 'K'));
  if (!enemyKing) return null;
  const beyond = rayBeyondKing(to, enemyKing.square);
  const rearPiece = beyond.map((candidate) => board.find((piece) => piece.square === candidate)).find(Boolean);
  if (!rearPiece || rearPiece.piece.toLowerCase() === 'k') return null;
  const sameEnemyColor = move.color === 'w' ? rearPiece.piece === rearPiece.piece.toLowerCase() : rearPiece.piece === rearPiece.piece.toUpperCase();
  if (!sameEnemyColor) return null;

  return {
    arrows: [
      { orig: from, dest: to, brush: 'g' },
      { orig: to, dest: rearPiece.square, brush: 'r' },
    ],
    squares: [],
    note: `Red shows the skewer: the king must answer the check, exposing the piece on ${rearPiece.square}.`,
  };
}

function basicCheckmateVisuals(line: Line, step: MainLineStep): LessonVisuals | null {
  const pieces = piecesFromFen(step.fenBefore);
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const movingPiece = pieces.find((piece) => piece.square === from)?.piece;
  const defendingKing = pieces.find((piece) => piece.piece === 'k');
  if (!movingPiece || !defendingKing) return null;

  let supportPiece: BoardPiece | undefined;
  let note: string;

  if (line.id === 'queen-rook-ladder') {
    supportPiece = pieces.find((piece) => piece.piece === (movingPiece === 'Q' ? 'R' : 'Q'));
    note = 'Yellow is the next wall square, blue is the other heavy piece protecting the ladder, and red is the boxed king.';
  } else if (line.id === 'two-rook-ladder') {
    supportPiece = pieces.find((piece) => piece.piece === 'R' && piece.square !== from);
    note = 'Yellow is the next ladder step, blue is the rook holding the previous wall, and red is the boxed king.';
  } else if (line.id === 'queen-shrink-the-box') {
    supportPiece = pieces.find((piece) => piece.piece === (movingPiece === 'Q' ? 'K' : 'Q'));
    note = movingPiece === 'Q'
      ? 'Yellow is the queen’s next box square, blue is your supporting king, and red is the boxed king.'
      : 'Yellow is your king’s next step, blue is the queen holding the box, and red is the boxed king.';
  } else if (line.id === 'rook-build-the-barrier') {
    supportPiece = pieces.find((piece) => piece.piece === (movingPiece === 'R' ? 'K' : 'R'));
    note = movingPiece === 'R'
      ? 'Yellow is the rook’s next wall square, blue is your supporting king, and red is the boxed king.'
      : 'Yellow is your king’s next step, blue is the rook holding the wall, and red is the boxed king.';
  } else {
    return null;
  }

  return {
    arrows: [{ orig: from, dest: to, brush: 'g' }],
    squares: [
      { square: to, brush: 'y', fill: true },
      ...(supportPiece ? [{ square: supportPiece.square, brush: 'b' as const, fill: true }] : []),
      { square: defendingKing.square, brush: 'r', fill: true },
    ],
    note,
  };
}

/**
 * Selective teaching overlays. A diagram is returned only when a concrete,
 * mechanically verified board relationship explains the lesson text.
 */
export function lessonVisuals(courseId: string, line: Line, stepIndex: number, lineIndex: number): LessonVisuals | null {
  const firstUserStep = line.mainLine.findIndex((step) => step.mover === 'white');
  const step = line.mainLine[stepIndex];
  if (!step || step.mover !== 'white') return null;

  if (courseId === 'lucena-position') return lucenaVisuals(line, step);
  if (courseId === 'triangulation') return triangulationVisuals(step);
  if (courseId === 'basic-checkmates') return basicCheckmateVisuals(line, step);

  // A tactical relationship can be worth drawing even outside Level 1.
  const skewer = skewerVisuals(step);
  if (skewer) return skewer;

  // Opposition and key squares: every white move gets its arrow, and the
  // Explicit key-square overlays persist throughout the line. Older course
  // data can still name coordinates in coachText as a backwards-compatible
  // fallback, but rewritten prose no longer has to carry UI metadata.
  if (courseId === 'opposition-key-squares') return keySquareVisuals(line, stepIndex);
  if (courseId === 'bishop-knight-mate') return bishopKnightMateVisuals(line, step);
  // Every White move gets the box + defending-king overlay, not just the
  // line's first move — the square shrinking (or the king's blue marker
  // creeping toward/away from it) each ply IS the lesson.
  if (courseId === 'square-of-the-pawn') return pawnSquareRuleVisuals(step);
  if (courseId === 'rook-pawn-exception') return rookPawnExceptionVisuals(step);
  if (courseId === 'breakthrough') return breakthroughVisuals(step);

  if (stepIndex !== firstUserStep) return null;
  if (courseId === 'cutting-off-the-king') return cutoffWallVisuals(step, lineIndex);
  if (courseId === 'short-side-defense') return shortSideDefenseVisuals(line, step, lineIndex);

  // No generic fallback: highlighting a king merely because it exists adds
  // noise and can imply a relationship that the lesson is not teaching.
  return null;
}
