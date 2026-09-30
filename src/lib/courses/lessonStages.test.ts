import { describe, expect, it } from 'vitest';
import { lessonStageBreakMoves, lessonStageProgress, shouldPauseForStage } from './lessonStages';

describe('lesson stages', () => {
  it('keeps short lessons in one uninterrupted stage', () => {
    expect(lessonStageProgress(4, 7)).toEqual({
      currentStage: 1,
      totalStages: 1,
      completedInStage: 4,
      movesInStage: 7,
    });
    expect(shouldPauseForStage(7, 7, 0)).toBe(false);
  });

  it('pauses long lessons after each block of eight learner moves', () => {
    expect(lessonStageBreakMoves(36)).toEqual([8, 16, 24, 32]);
    expect(shouldPauseForStage(8, 36, 0)).toBe(true);
    expect(shouldPauseForStage(16, 36, 8)).toBe(true);
    expect(shouldPauseForStage(8, 36, 8)).toBe(false);
    expect(shouldPauseForStage(36, 36, 32)).toBe(false);
  });

  it('reports the stage and its local progress', () => {
    expect(lessonStageProgress(8, 36)).toEqual({
      currentStage: 2,
      totalStages: 5,
      completedInStage: 0,
      movesInStage: 8,
    });
    expect(lessonStageProgress(33, 36)).toEqual({
      currentStage: 5,
      totalStages: 5,
      completedInStage: 1,
      movesInStage: 4,
    });
  });
});
