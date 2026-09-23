import type { Arrow, Square } from '$lib/types';
import type { Line } from '$lib/courses/types';

export interface LessonVisuals {
  arrows: Arrow[];
  squares: Square[];
  note: string;
}

function piecesFromFen(fen: string) {
  const pieces: { piece: string; square: string }[] = [];
  let rank = 8;
  let file = 0;
  for (const char of fen.split(' ')[0]) {
    if (char === '/') { rank -= 1; file = 0; continue; }
    if (/\d/.test(char)) { file += Number(char); continue; }
    pieces.push({ piece: char, square: `${'abcdefgh'[file]}${rank}` });
    file += 1;
  }
  return pieces;
}

function ruleOfSquareVisuals(line: Line, lineIndex: number): LessonVisuals | null {
  // A few representative levels carry the full overlay. Repeating it on all
  // 25 positions would turn a useful diagram into wallpaper.
  if (lineIndex % 4 !== 0) return null;
  const pieces = piecesFromFen(line.startFen);
  const pawn = pieces.find((piece) => piece.piece === 'P');
  const enemyKing = pieces.find((piece) => piece.piece === 'k');
  if (!pawn || !enemyKing) return null;

  const pawnFile = pawn.square.charCodeAt(0) - 97;
  const pawnRank = Number(pawn.square[1]);
  const kingFile = enemyKing.square.charCodeAt(0) - 97;
  const movesToPromote = 8 - pawnRank;
  const edgeFile = Math.max(0, Math.min(7, pawnFile + Math.sign(kingFile - pawnFile || 1) * movesToPromote));
  const fromFile = Math.min(pawnFile, edgeFile);
  const toFile = Math.max(pawnFile, edgeFile);
  const squares: Square[] = [];

  for (let rank = pawnRank; rank <= 8; rank += 1) {
    for (let file = fromFile; file <= toFile; file += 1) {
      const onOutline = rank === pawnRank || rank === 8 || file === fromFile || file === toFile;
      if (onOutline) squares.push({ square: `${'abcdefgh'[file]}${rank}`, brush: 'y' });
    }
  }

  return {
    arrows: [{ orig: pawn.square, dest: `${pawn.square[0]}8`, brush: 'g' }],
    squares,
    note: 'Gold outlines the pawn’s square; the green arrow shows its race to promotion.',
  };
}

/** Selective teaching overlays: never more than the opening position of a line. */
export function lessonVisuals(courseId: string, line: Line, stepIndex: number, lineIndex: number): LessonVisuals | null {
  const firstUserStep = line.mainLine.findIndex((step) => step.mover === 'white');
  if (stepIndex !== firstUserStep) return null;

  if (courseId === 'square-of-the-pawn') {
    const square = ruleOfSquareVisuals(line, lineIndex);
    if (square) return square;
  }

  const selectedConceptLines: Record<string, number[]> = {
    'opposition-key-squares': [0, 4, 11],
    breakthrough: [0, 4, 9],
    'cutting-off-the-king': [0, 9, 16],
    'rook-behind-the-passed-pawn': [0, 10, 20],
    'wrong-bishop': [0, 8],
    triangulation: [0, 7, 15],
  };
  const isSelected = lineIndex === 0 || selectedConceptLines[courseId]?.includes(lineIndex);
  if (!isSelected) return null;

  const step = line.mainLine[stepIndex];
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const pieces = piecesFromFen(step.fenBefore);
  const enemyKing = pieces.find((piece) => piece.piece === 'k');

  return {
    arrows: [{ orig: from, dest: to, brush: 'g' }],
    squares: enemyKing ? [{ square: enemyKing.square, brush: 'y' }] : [],
    note: 'The green arrow shows the plan; gold marks the key defensive reference.',
  };
}
