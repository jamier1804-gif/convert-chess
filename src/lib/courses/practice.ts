import type { MainLineStep, Side } from './types';

export type PracticeLevelStatus = 'pending' | 'correct' | 'failed';
export type PracticeLevelStatuses = Record<string, PracticeLevelStatus>;

/** Practice recalls the taught line exactly, not every tablebase-valid move. */
export function isTaughtPracticeMove(step: MainLineStep, orig: string, dest: string, learnerSide: Side = 'white'): boolean {
  return step.mover === learnerSide && step.moveUci.slice(0, 4) === `${orig}${dest}`;
}

export function allPracticeLevelsCorrect(
  lineIds: string[],
  statuses: PracticeLevelStatuses,
): boolean {
  return lineIds.length > 0 && lineIds.every((lineId) => statuses[lineId] === 'correct');
}
