import type { MainLineStep } from './types';
import { Chess } from 'chess.js';

export type LearnMoveVerdict =
  | { kind: 'teaching-line' }
  | { kind: 'correct-alternative'; uci: string }
  // A legal move that is better than the scene's test move, with its own explanation.
  | { kind: 'better-move'; text: string }
  // A legal move the lesson names as instructively wrong, with its own explanation.
  | { kind: 'refuted'; text: string; reply?: string }
  | { kind: 'wrong' };

// `promotion` is the piece the learner chose when the move reaches the last
// rank (q, r, b or n). Omit it for every other move.
export function classifyLearnMove(step: MainLineStep, from: string, to: string, promotion?: string): LearnMoveVerdict {
  const coordinates = from + to;
  const uci = coordinates + (promotion ?? '');

  // A promotion must match the piece in the teaching line, not just the squares.
  const teachingMatches = step.moveUci.slice(0, 4) === coordinates
    && (step.moveUci.length <= 4 || step.moveUci[4] === promotion);
  if (teachingMatches) return { kind: 'teaching-line' };

  const alternative = step.acceptedMoves?.find((candidate) => candidate === uci);
  if (alternative) return { kind: 'correct-alternative', uci: alternative };

  const betterMove = step.betterMoves?.[uci];
  if (betterMove) return { kind: 'better-move', text: betterMove };

  const refutation = step.refutations?.[uci];
  if (typeof refutation === 'string') return { kind: 'refuted', text: refutation };
  if (refutation) return { kind: 'refuted', text: refutation.text, reply: refutation.reply };

  return { kind: 'wrong' };
}

// A pawn reaching the last rank: the learner has to choose the promotion piece.
export function isPromotionMove(step: MainLineStep, from: string, to: string): boolean {
  const piece = new Chess(step.fenBefore).get(from as Parameters<Chess['get']>[0]);
  return piece?.type === 'p' && (to[1] === '8' || to[1] === '1');
}

export function acceptedMoveSan(step: MainLineStep, uci: string): string {
  const game = new Chess(step.fenBefore);
  return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })?.san ?? uci;
}
