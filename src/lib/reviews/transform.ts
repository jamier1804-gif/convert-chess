// Board transforms for later reviews — the same lesson position, shown
// mirrored or with the colours swapped, so a learner who has remembered it a
// few times has to recall the idea rather than a picture.
//
// Both transforms are exact symmetries of the rules once castling is off the
// table: flipping files a↔h changes nothing about how any piece moves, and
// swapping colours while flipping ranks 1↔8 just renames the sides. So a
// transformed line keeps its tablebase result move for move, and no new
// verification is needed. Positions with castling rights are refused rather
// than translated.
//
// Coach text, hints, refutations and arrows name the original squares, so a
// transformed line drops them; the review page hints with the move itself.
// SAN is recomputed by replaying the transformed moves, which doubles as a
// legality check — any step that doesn't replay makes the whole line null.

import { Chess } from 'chess.js';
import type { Line, MainLineStep, Side } from '$lib/courses/types';

export type BoardTransform = 'none' | 'files' | 'colours' | 'both';

/** Box from which reviews stop showing the lesson's original orientation. */
export const TRANSFORM_FROM_BOX = 2;
const ROTATION: readonly BoardTransform[] = ['files', 'colours', 'both'];

export function reviewTransformFor(box: number, reps: number): BoardTransform {
  if (box < TRANSFORM_FROM_BOX) return 'none';
  return ROTATION[((Math.trunc(reps) % ROTATION.length) + ROTATION.length) % ROTATION.length];
}

const flipsFiles = (t: BoardTransform) => t === 'files' || t === 'both';
const swapsColours = (t: BoardTransform) => t === 'colours' || t === 'both';

export function transformSquare(square: string, t: BoardTransform): string {
  if (!/^[a-h][1-8]$/.test(square)) return square;
  let file = square.charCodeAt(0) - 97;
  let rank = Number(square[1]);
  if (flipsFiles(t)) file = 7 - file;
  if (swapsColours(t)) rank = 9 - rank;
  return `${String.fromCharCode(97 + file)}${rank}`;
}

export function transformUci(uci: string, t: BoardTransform): string {
  return `${transformSquare(uci.slice(0, 2), t)}${transformSquare(uci.slice(2, 4), t)}${uci.slice(4)}`;
}

function swapCase(ch: string): string {
  return ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
}

function expandRank(rank: string): string {
  return rank.replace(/[1-8]/g, (n) => '.'.repeat(Number(n)));
}

function compressRank(rank: string): string {
  return rank.replace(/\.+/g, (run) => String(run.length));
}

/** Transformed FEN, or null if the position can't be transformed exactly. */
export function transformFen(fen: string, t: BoardTransform): string | null {
  const [board, turn, castling, ep, halfmove = '0', fullmove = '1'] = fen.trim().split(/\s+/);
  if (!board || (turn !== 'w' && turn !== 'b')) return null;
  if (t === 'none') return fen;
  if (castling && castling !== '-') return null;

  let ranks = board.split('/').map(expandRank);
  if (ranks.length !== 8 || ranks.some((r) => r.length !== 8)) return null;
  if (flipsFiles(t)) ranks = ranks.map((r) => r.split('').reverse().join(''));
  if (swapsColours(t)) ranks = ranks.reverse().map((r) => r.split('').map(swapCase).join(''));

  const nextTurn = swapsColours(t) ? (turn === 'w' ? 'b' : 'w') : turn;
  const nextEp = ep && ep !== '-' ? transformSquare(ep, t) : '-';
  return `${ranks.map(compressRank).join('/')} ${nextTurn} - ${nextEp} ${halfmove} ${fullmove}`;
}

function transformSide(side: Side, t: BoardTransform): Side {
  if (!swapsColours(t)) return side;
  return side === 'white' ? 'black' : 'white';
}

/**
 * The whole scripted line under a transform, ready for the practice runner,
 * or null if any position or move fails to carry over.
 */
export function transformLine(line: Line, t: BoardTransform): Line | null {
  if (t === 'none') return line;
  const startFen = transformFen(line.startFen, t);
  if (!startFen) return null;

  let game: Chess;
  try {
    game = new Chess(startFen);
  } catch {
    return null;
  }

  const mainLine: MainLineStep[] = [];
  for (const step of line.mainLine) {
    const fenBefore = game.fen();
    const moveUci = transformUci(step.moveUci, t);
    let san: string;
    try {
      const move = game.move({
        from: moveUci.slice(0, 2),
        to: moveUci.slice(2, 4),
        promotion: moveUci[4],
      });
      san = move.san;
    } catch {
      return null;
    }
    mainLine.push({
      ply: step.ply,
      mover: transformSide(step.mover, t),
      moveSan: san,
      moveUci,
      fenBefore,
      fenAfter: game.fen(),
      ...(step.checkpointId ? { checkpointId: step.checkpointId } : {}),
      ...(step.acceptedMoves ? { acceptedMoves: step.acceptedMoves.map((uci) => transformUci(uci, t)) } : {}),
    });
  }

  return {
    id: line.id,
    name: line.name,
    techniqueSummary: line.techniqueSummary,
    distinctnessNote: line.distinctnessNote,
    startFen,
    sideToMove: transformSide(line.sideToMove, t),
    expectedResult: line.expectedResult,
    mainLine,
    planCheckpoints: line.planCheckpoints,
    variants: [],
  };
}

/** Short label for the review panel. */
export function transformLabel(t: BoardTransform): string | null {
  switch (t) {
    case 'files': return 'Mirrored';
    case 'colours': return 'Colours swapped';
    case 'both': return 'Mirrored, colours swapped';
    default: return null;
  }
}
