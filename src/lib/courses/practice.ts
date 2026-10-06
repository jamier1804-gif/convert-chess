import type { Course, Line, MainLineStep, Side } from './types';

export type PracticeLevelStatus = 'pending' | 'correct' | 'failed';
export type PracticeLevelStatuses = Record<string, PracticeLevelStatus>;

/** Practice recalls the taught line exactly, not every tablebase-valid move. */
export function isTaughtPracticeMove(step: MainLineStep, orig: string, dest: string, learnerSide: Side = 'white'): boolean {
  return step.mover === learnerSide && step.moveUci.slice(0, 4) === `${orig}${dest}`;
}

/**
 * The positions Course Practice tests. A chained row that marks scenes as
 * practiceEligible is tested on those (its transfer positions); any other
 * row is tested on its first scene, as before.
 */
export function practiceLines(course: Course, guidedLines: Line[]): Line[] {
  return guidedLines.flatMap((row) => {
    if (!row.sequenceId) return [row];
    const eligible = course.lines
      .filter((candidate) => candidate.sequenceId === row.sequenceId && candidate.practiceEligible)
      .sort((a, b) => (a.sequenceIndex ?? 0) - (b.sequenceIndex ?? 0));
    return eligible.length ? eligible : [row];
  });
}

export function allPracticeLevelsCorrect(
  lineIds: string[],
  statuses: PracticeLevelStatuses,
): boolean {
  return lineIds.length > 0 && lineIds.every((lineId) => statuses[lineId] === 'correct');
}
