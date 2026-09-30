import type { MainLineStep } from './types';
import { Chess } from 'chess.js';

export type LearnMoveVerdict =
  | { kind: 'teaching-line' }
  | { kind: 'correct-alternative'; uci: string }
  | { kind: 'wrong' };

export function classifyLearnMove(step: MainLineStep, from: string, to: string): LearnMoveVerdict {
  const coordinates = from + to;
  if (step.moveUci.slice(0, 4) === coordinates) return { kind: 'teaching-line' };

  const alternative = step.acceptedMoves?.find((uci) => uci.slice(0, 4) === coordinates);
  return alternative ? { kind: 'correct-alternative', uci: alternative } : { kind: 'wrong' };
}

export function acceptedMoveSan(step: MainLineStep, uci: string): string {
  const game = new Chess(step.fenBefore);
  return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })?.san ?? uci;
}
