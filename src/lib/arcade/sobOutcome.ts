// One unambiguous interpretation of each Safe or Blunder position.
// A correct verdict can coexist with a missed refutation, but a position
// only counts as SOLVED (and earns score/streak) when the challenge is complete.
import { refutationPoints, solvePoints } from './sobScoring';

export type SobOutcome = 'correct' | 'wrong' | 'timeout' | 'refutation-missed';

export function correctSobCall(outcome: SobOutcome): boolean {
  return outcome === 'correct' || outcome === 'refutation-missed';
}

export function solvedSobPosition(outcome: SobOutcome): boolean {
  return outcome === 'correct';
}

export function sobRunSummary(outcomes: readonly SobOutcome[]) {
  const callsRight = outcomes.filter(correctSobCall).length;
  const solved = outcomes.filter(solvedSobPosition).length;
  return {
    total: outcomes.length,
    callsRight,
    solved,
    callAccuracy: outcomes.length ? Math.round(100 * callsRight / outcomes.length) : 0,
    solveRate: outcomes.length ? Math.round(100 * solved / outcomes.length) : 0,
  };
}

export function sobOutcomeReward(
  outcome: SobOutcome,
  previousStreak: number,
  timeLeft: number,
  difficulty: number,
  refutationRequired: boolean,
) {
  if (!solvedSobPosition(outcome)) {
    return { nextStreak: 0, callPoints: 0, refutationBonus: 0, totalPoints: 0 };
  }
  const nextStreak = previousStreak + 1;
  const callPoints = solvePoints(nextStreak, timeLeft, difficulty);
  const refutationBonus = refutationRequired ? refutationPoints(nextStreak, difficulty) : 0;
  return { nextStreak, callPoints, refutationBonus, totalPoints: callPoints + refutationBonus };
}
