import { describe, expect, it } from 'vitest';
import type { MainLineStep } from './types';
import { allPracticeLevelsCorrect, isTaughtPracticeMove } from './practice';

const step: MainLineStep = {
  ply: 1,
  mover: 'white',
  moveSan: 'Ke2',
  moveUci: 'e1e2',
  fenBefore: '5k2/8/8/8/8/8/5P2/4K3 w - - 0 1',
  fenAfter: '5k2/8/8/8/8/8/4KP2/8 b - - 1 1',
};

describe('strict course practice', () => {
  it('accepts only the exact move taught by the level', () => {
    expect(isTaughtPracticeMove(step, 'e1', 'e2')).toBe(true);
    expect(isTaughtPracticeMove(step, 'e1', 'd2')).toBe(false);
    expect(isTaughtPracticeMove(step, 'f2', 'f3')).toBe(false);
  });

  it('requires every guided level to be correct before completion', () => {
    const ids = ['level-1', 'level-2', 'level-3'];
    expect(allPracticeLevelsCorrect(ids, {
      'level-1': 'correct',
      'level-2': 'failed',
      'level-3': 'correct',
    })).toBe(false);
    expect(allPracticeLevelsCorrect(ids, {
      'level-1': 'correct',
      'level-2': 'correct',
      'level-3': 'correct',
    })).toBe(true);
  });
});
