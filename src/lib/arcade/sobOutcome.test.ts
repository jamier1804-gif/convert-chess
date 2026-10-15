import { describe, expect, it } from 'vitest';
import { correctSobCall, sobOutcomeReward, sobRunSummary, solvedSobPosition } from './sobOutcome';

describe('Safe or Blunder result accounting', () => {
  it('counts a correct blunder verdict with a missed refutation as a correct CALL but not a solved position', () => {
    const report = sobRunSummary(['wrong', 'refutation-missed']);
    expect(report).toEqual({ total: 2, callsRight: 1, solved: 0, callAccuracy: 50, solveRate: 0 });
    expect(correctSobCall('refutation-missed')).toBe(true);
    expect(solvedSobPosition('refutation-missed')).toBe(false);
  });

  it('a missed refutation never earns points or extends a streak, even in the five-position check-up', () => {
    const failed = sobOutcomeReward('refutation-missed', 3, 15, 1600, true);
    expect(failed).toEqual({ nextStreak: 0, callPoints: 0, refutationBonus: 0, totalPoints: 0 });
    const recovered = sobOutcomeReward('correct', failed.nextStreak, 15, 1600, false);
    expect(recovered.nextStreak).toBe(1);
    expect(recovered.totalPoints).toBeGreaterThan(0);
  });

  it('a completed refutation earns both points and a bonus, a safe verdict only call points', () => {
    const safe = sobOutcomeReward('correct', 0, 15, 1600, false);
    const blunder = sobOutcomeReward('correct', 0, 15, 1600, true);
    expect(safe.refutationBonus).toBe(0);
    expect(blunder.callPoints).toBe(safe.callPoints);
    expect(blunder.refutationBonus).toBeGreaterThan(0);
    expect(blunder.totalPoints).toBe(blunder.callPoints + blunder.refutationBonus);
  });

  it('wrong guesses and timeouts never increase a run score', () => {
    expect(sobOutcomeReward('wrong', 2, 10, 1300, false).totalPoints).toBe(0);
    expect(sobOutcomeReward('timeout', 2, 0, 1300, true).totalPoints).toBe(0);
  });

  it('reports completed solutions and correctly judged calls without double counting', () => {
    const report = sobRunSummary(['correct', 'refutation-missed', 'correct', 'timeout']);
    expect(report).toEqual({ total: 4, callsRight: 3, solved: 2, callAccuracy: 75, solveRate: 50 });
  });
});
