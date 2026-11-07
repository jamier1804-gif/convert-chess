import { Chess, type Square as ChessSquare } from 'chess.js';
import type { Arrow, Square } from '$lib/types';
import type { Line, MainLineStep, StepVisuals, VisualColor } from '$lib/courses/types';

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
  // On rank 2 the double-step effectively starts the race from rank 3:
  // draw the six-by-six box from rank 3, not a misleading six-by-seven
  // rectangle that includes the pawn's original rank.
  const squareStartRank = pawnRank === 2 ? 3 : pawnRank;
  for (let rank = squareStartRank; rank <= 8; rank += 1) {
    for (let file = fromFile; file <= toFile; file += 1) {
      // Every cell of the zone, including the pawn's own square and a king
      // standing inside: they are part of the square being taught.
      squares.push({ square: square(file, rank), brush: 'y', fill: true });
    }
  }
  const kingInside = kingFile >= fromFile && kingFile <= toFile && kingRank >= squareStartRank;

  return {
    arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
    squares,
    note: kingInside
      ? `The highlighted box is the pawn's square. The defending king on ${enemyKing.square} is already inside, so the pawn can't escape it.`
      : `The highlighted box is the pawn's square. The defending king on ${enemyKing.square} is still outside, so the pawn runs it down.`,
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

  const arrows: Arrow[] = [{ orig: from, dest: to, brush: 'g' }];
  let note: string;
  if (passedPawn) {
    const promotion = `${passedPawn.square[0]}${isWhite ? 8 : 1}`;
    if (passedPawn.square !== promotion) arrows.push({ orig: passedPawn.square, dest: promotion, brush: 'b' });
    note = `Blue is the road for your passed pawn on ${passedPawn.square}.`;
  } else if (move.captured) {
    note = 'The capture clears the way for another pawn.';
  } else {
    return null;
  }

  return { arrows, squares: [], note };
}

const SQUARE_PATTERN = /\b[a-h][1-8]\b/g;

function squaresIn(text: string): string[] {
  return text.match(SQUARE_PATTERN) ?? [];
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

const BRUSH: Record<VisualColor, Arrow['brush']> = { green: 'g', blue: 'b', red: 'r', yellow: 'y' };

// The coaching text the learner reads, without the closing "Play X." line
// (its destination square is already the arrow, not something to explain).
function explanationText(step: MainLineStep): string {
  return (step.coachText ?? '').replace(/\s*Play\s+[^.]+\.\s*$/i, '');
}

const PROMOTION_WORDS = /queening square|promotion square|promot|queens? next|queen(?:s|ing)? (?:next|first)/i;
const PATH_WORDS = /in front of (?:the|your|its|their|black’s|white’s|black's|white's) (?:own )?pawn|pawn[’']s (?:path|road)|its (?:path|road)|squares in front/i;

/**
 * A highlighted square must mean something the learner can read: the text
 * names it, or the text talks about the queening square / the pawn's path
 * and the square is exactly that. Anything else is noise that implies a
 * relationship the lesson never explains, so it is not drawn.
 */
export function isExplainedSquare(square: string, step: MainLineStep): boolean {
  const text = explanationText(step);
  if (new Set(squaresIn(text)).has(square)) return true;
  const promotion = new Set<string>();
  const path = new Set<string>();
  for (const piece of piecesFromFen(step.fenBefore)) {
    if (piece.piece !== 'P' && piece.piece !== 'p') continue;
    const file = piece.square[0];
    const rank = Number(piece.square[1]);
    const white = piece.piece === 'P';
    promotion.add(`${file}${white ? 8 : 1}`);
    for (let r = rank + (white ? 1 : -1); white ? r <= 8 : r >= 1; r += white ? 1 : -1) path.add(`${file}${r}`);
  }
  if (PROMOTION_WORDS.test(text) && promotion.has(square)) return true;
  if (PATH_WORDS.test(text) && path.has(square)) return true;
  return false;
}

function authoredVisuals(visuals: StepVisuals, step: MainLineStep): LessonVisuals {
  return {
    arrows: (visuals.arrows ?? []).map((arrow) => ({ orig: arrow.from, dest: arrow.to, brush: BRUSH[arrow.color] })),
    squares: (visuals.squares ?? [])
      .filter((item) => isExplainedSquare(item.square, step))
      .map((item) => ({ square: item.square, brush: BRUSH[item.color] ?? 'y', fill: true })),
    note: visuals.note ?? '',
  };
}

// Mating lessons: show the fence that creates the box. For a queen this is
// the pair of rank/file rays between her and the board edges on the king's
// side. Highlighting the king's currently legal region instead produced a
// patchwork with diagonal holes: technically legal-move information, but it
// did not visually explain the lesson's "build the box" idea.
const MAX_BOX_SQUARES = 30;
function kingBoxVisuals(step: MainLineStep): LessonVisuals | null {
  const pieces = piecesFromFen(step.fenAfter);
  const king = pieces.find((piece) => piece.piece === 'k');
  if (!king) return null;
  const queen = pieces.find((piece) => piece.piece === 'Q');
  if (queen) {
    const queenFile = fileIndex(queen.square);
    const queenRank = Number(queen.square[1]);
    const kingFile = fileIndex(king.square);
    const kingRank = Number(king.square[1]);
    const fence = new Set<string>();

    const fileDirection = Math.sign(kingFile - queenFile);
    for (let file = queenFile + fileDirection; fileDirection && file >= 0 && file <= 7; file += fileDirection) {
      fence.add(square(file, queenRank));
    }
    const rankDirection = Math.sign(kingRank - queenRank);
    for (let rank = queenRank + rankDirection; rankDirection && rank >= 1 && rank <= 8; rank += rankDirection) {
      fence.add(square(queenFile, rank));
    }

    const squares = Array.from(fence).sort();
    if (!squares.length) return null;
    return {
      arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
      squares: squares.map((sq) => ({ square: sq, brush: 'y' as const, fill: true })),
      note: 'Gold shows the queen’s rank-and-file fence around the king.',
    };
  }

  // Rook and other basic mating lessons retain the reachable-region model:
  // without a queen there is not a two-sided rank/file corner to draw.
  const game = new Chess(step.fenAfter);
  const occupied = new Map(pieces.filter((piece) => piece !== king).map((piece) => [piece.square, piece.piece]));
  const seen = new Set<string>([king.square]);
  const queue = [king.square];
  while (queue.length) {
    const current = queue.shift()!;
    for (let df = -1; df <= 1; df += 1) for (let dr = -1; dr <= 1; dr += 1) {
      const f = fileIndex(current) + df;
      const r = Number(current[1]) + dr;
      if ((df === 0 && dr === 0) || f < 0 || f > 7 || r < 1 || r > 8) continue;
      const next = square(f, r);
      if (seen.has(next) || occupied.has(next) || game.isAttacked(next as ChessSquare, 'w')) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  // The defending king's own square is part of its box, so it stays lit.
  // Squares the attacker's pieces stand on after the move aren't the king's
  // space, so they're left out.
  const squares = Array.from(seen).filter((sq) => !occupied.has(sq)).sort();
  if (!squares.length || squares.length > MAX_BOX_SQUARES) return null;
  return {
    arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
    squares: squares.map((sq) => ({ square: sq, brush: 'y' as const, fill: true })),
    note: 'Gold shows the box the enemy king is trapped in.',
  };
}

// Bishop-and-knight mate has no rectangular rook/queen wall. Its "box" is
// the connected region the bare king can still inhabit without crossing a
// square controlled by the attacking king, bishop or knight. Show that whole
// region only once it is compact; while the net is temporarily open during a
// reroute, the authored tactical highlights are clearer than colouring most
// of the board.
const MAX_MINOR_PIECE_BOX_SQUARES = 12;
function bishopKnightBoxVisuals(step: MainLineStep): LessonVisuals | null {
  const pieces = piecesFromFen(step.fenAfter);
  const defendingKing = pieces.find((piece) => piece.piece === 'k');
  if (!defendingKing) return null;

  const occupied = new Set(pieces.filter((piece) => piece !== defendingKing).map((piece) => piece.square));
  const controlled = new Set<string>();
  for (const piece of pieces) {
    const file = fileIndex(piece.square);
    const rank = Number(piece.square[1]);
    if (piece.piece === 'K') {
      for (let df = -1; df <= 1; df += 1) for (let dr = -1; dr <= 1; dr += 1) {
        const nextFile = file + df;
        const nextRank = rank + dr;
        if ((df !== 0 || dr !== 0) && nextFile >= 0 && nextFile <= 7 && nextRank >= 1 && nextRank <= 8) {
          controlled.add(square(nextFile, nextRank));
        }
      }
    } else if (piece.piece === 'N') {
      for (const [df, dr] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
        const nextFile = file + df;
        const nextRank = rank + dr;
        if (nextFile >= 0 && nextFile <= 7 && nextRank >= 1 && nextRank <= 8) controlled.add(square(nextFile, nextRank));
      }
    } else if (piece.piece === 'B') {
      for (const [df, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        let nextFile = file + df;
        let nextRank = rank + dr;
        while (nextFile >= 0 && nextFile <= 7 && nextRank >= 1 && nextRank <= 8) {
          const next = square(nextFile, nextRank);
          controlled.add(next);
          if (occupied.has(next)) break;
          nextFile += df;
          nextRank += dr;
        }
      }
    }
  }

  const seen = new Set<string>([defendingKing.square]);
  const queue = [defendingKing.square];
  while (queue.length) {
    const current = queue.shift()!;
    for (let df = -1; df <= 1; df += 1) for (let dr = -1; dr <= 1; dr += 1) {
      const nextFile = fileIndex(current) + df;
      const nextRank = Number(current[1]) + dr;
      if ((df === 0 && dr === 0) || nextFile < 0 || nextFile > 7 || nextRank < 1 || nextRank > 8) continue;
      const next = square(nextFile, nextRank);
      if (seen.has(next) || controlled.has(next) || occupied.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }

  const box = Array.from(seen).sort();
  if (!box.length || box.length > MAX_MINOR_PIECE_BOX_SQUARES) return null;
  const authored = step.visuals ? authoredVisuals(step.visuals, step) : null;
  return {
    arrows: authored?.arrows ?? [],
    squares: box.map((sq) => ({ square: sq, brush: 'y' as const, fill: true })),
    note: box.length === 1
      ? 'The highlighted square is the king’s entire box after this move.'
      : `The highlighted ${box.length} squares are the box the king is trapped inside after this move.`,
  };
}

// Opposition lessons: after the move, when the kings face each other on a
// file, rank or diagonal with one or three squares between them, blue marks
// those squares: direct or distant opposition. (Five would break the
// three-highlight limit, and the lessons never use it.)
function oppositionVisuals(step: MainLineStep): LessonVisuals | null {
  const after = piecesFromFen(step.fenAfter);
  const white = after.find((piece) => piece.piece === 'K')?.square;
  const black = after.find((piece) => piece.piece === 'k')?.square;
  if (!white || !black) return null;
  const df = fileIndex(black) - fileIndex(white);
  const dr = Number(black[1]) - Number(white[1]);
  const aligned = df === 0 || dr === 0 || Math.abs(df) === Math.abs(dr);
  const gap = Math.max(Math.abs(df), Math.abs(dr)) - 1;
  if (!aligned || (gap !== 1 && gap !== 3)) return null;
  const between: Square[] = [];
  for (let i = 1; i <= gap; i += 1) {
    between.push({ square: square(fileIndex(white) + Math.sign(df) * i, Number(white[1]) + Math.sign(dr) * i), brush: 'b', fill: true });
  }
  // A piece between the kings blocks the face-off, so it isn't opposition.
  const occupied = new Set(after.map((piece) => piece.square));
  if (between.some((item) => occupied.has(item.square))) return null;
  return {
    arrows: [{ orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' }],
    squares: between,
    note: gap === 1 ? 'The highlighted square is between the kings: the opposition.' : 'The highlighted squares are between the kings: the distant opposition.',
  };
}

/**
 * What the board shows while the learner is asked to move: the course's
 * teaching overlay (if any), plus a green arrow for the move to play on
 * every prompt. Null on the opponent's moves.
 */
export function lessonVisuals(courseId: string, line: Line, stepIndex: number, _lineIndex?: number): LessonVisuals | null {
  const step = line.mainLine[stepIndex];
  if (!step || step.mover !== line.sideToMove) return null;
  const teaching = teachingVisuals(courseId, line, stepIndex) ?? { arrows: [], squares: [], note: '' };
  const orig = step.moveUci.slice(0, 2);
  const dest = step.moveUci.slice(2, 4);
  const hasMoveArrow = teaching.arrows.some((arrow) => arrow.orig === orig && arrow.dest === dest);
  const arrows = hasMoveArrow ? teaching.arrows : [...teaching.arrows, { orig, dest, brush: 'g' as const }];
  // No fallback from squares the text happens to name: it lit squares that
  // were only mentioned in passing ("Kf2 lets the king reach d3"), which
  // showed nothing and cluttered the board. Only teaching zones and authored
  // highlights are drawn.
  return { ...teaching, arrows, squares: highlightsSquares(courseId, line) ? teaching.squares : [] };
}

/**
 * Highlighted squares are kept for the Rule of the Square, where the shaded
 * box is the lesson. Other lessons used them loosely, so they are off; their
 * arrows still show.
 */
function highlightsSquares(courseId: string, line: Line): boolean {
  return courseId === 'pawn-endgame-fundamentals' && (line.sequenceId ?? line.id).startsWith('rule-of-the-square');
}

/**
 * Selective teaching overlays. A diagram is returned only when a concrete,
 * mechanically verified board relationship explains the lesson text.
 */
function teachingVisuals(courseId: string, line: Line, stepIndex: number): LessonVisuals | null {
  const step = line.mainLine[stepIndex];
  if (!step || step.mover !== line.sideToMove) return null;

  if (courseId === 'expert-endgames' && line.id.startsWith('bn-mate-')) {
    const box = bishopKnightBoxVisuals(step);
    if (box) return box;
  }

  // Authored overlays in the lesson data take precedence over generated ones.
  if (step.visuals) return authoredVisuals(step.visuals, step);

  if (courseId === 'basic-checkmates') return kingBoxVisuals(step);
  if (courseId === 'pawn-endgame-fundamentals') {
    if (line.id.startsWith('rule-of-the-square-')) return pawnSquareRuleVisuals(step);
    if (line.id.startsWith('pawn-breakthroughs')) return breakthroughVisuals(step);
    if (line.id.startsWith('opposition-') || line.id.startsWith('distant-opposition-')) return oppositionVisuals(step);
  }

  // A tactical relationship can be worth drawing in any lesson.
  const skewer = skewerVisuals(step);
  if (skewer) return skewer;

  // No generic fallback: highlighting a king merely because it exists adds
  // noise and can imply a relationship that the lesson is not teaching.
  return null;
}

export type ArrowMode = 'all' | 'teaching' | 'off';

/**
 * The arrows to draw for the player's arrow setting: all of them, only the
 * teaching ones (the green arrow that points at the move to play is left
 * out), or none.
 */
export function arrowsForMode<T extends { orig: string; dest?: string }>(arrows: T[], moveUci: string | undefined, mode: ArrowMode): T[] {
  if (mode === 'off') return [];
  if (mode === 'all' || !moveUci) return arrows;
  const [orig, dest] = [moveUci.slice(0, 2), moveUci.slice(2, 4)];
  return arrows.filter((arrow) => !(arrow.orig === orig && arrow.dest === dest));
}
