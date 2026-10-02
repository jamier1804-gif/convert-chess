import { describe, expect, it } from 'vitest';
import { LEARN_MOVES_PER_STAGE, lessonStageBreakMoves, lessonStageProgress, shouldPauseForStage } from './lessonStages';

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

  // The algorithm below is exercised at an explicit stageSize (8) rather
  // than the real default so these cases stay readable — the default
  // itself is covered by the "real course lengths" block further down.
  it('splits a lesson into evenly sized stages, not stageSize chunks plus a leftover tail', () => {
    // Plain chunking would give 8/8/8/8/4 — a "stage 5" that's a single
    // move. Even distribution gives 8/7/7/7/7 instead, so no stage is
    // oddly short relative to the others.
    expect(lessonStageBreakMoves(36, 8)).toEqual([8, 15, 22, 29]);
    expect(shouldPauseForStage(8, 36, 0, 8)).toBe(true);
    expect(shouldPauseForStage(15, 36, 8, 8)).toBe(true);
    expect(shouldPauseForStage(8, 36, 8, 8)).toBe(false);
    expect(shouldPauseForStage(36, 36, 29, 8)).toBe(false);
  });

  it('never produces a stage longer than stageSize, even when a naive tail would be tiny', () => {
    // 9 moves at stageSize 8 can't fit in one stage (9 > 8), so it still
    // has to split — just evenly (5/4) instead of leaving a 1-move stage.
    expect(lessonStageBreakMoves(9, 8)).toEqual([5]);
    expect(lessonStageProgress(9, 9, 8)).toEqual({
      currentStage: 2,
      totalStages: 2,
      completedInStage: 4,
      movesInStage: 4,
    });
  });

  it('balances a tail that would otherwise be exactly half a stage', () => {
    expect(lessonStageBreakMoves(12, 8)).toEqual([6]);
    expect(lessonStageProgress(12, 12, 8)).toEqual({
      currentStage: 2,
      totalStages: 2,
      completedInStage: 6,
      movesInStage: 6,
    });
  });

  it('reports the stage and its local progress', () => {
    expect(lessonStageProgress(8, 36, 8)).toEqual({
      currentStage: 2,
      totalStages: 5,
      completedInStage: 0,
      movesInStage: 7,
    });
    expect(lessonStageProgress(33, 36, 8)).toEqual({
      currentStage: 5,
      totalStages: 5,
      completedInStage: 4,
      movesInStage: 7,
    });
  });

  describe('at the real default against actual course lengths', () => {
    it('never splits a short course (triangulation tops out at 14 moves)', () => {
      expect(lessonStageBreakMoves(14)).toEqual([]);
      expect(lessonStageProgress(10, 14).totalStages).toBe(1);
    });

    it('still paces a marathon line (bishop-and-knight mate runs up to 36) without exceeding the cap', () => {
      expect(LEARN_MOVES_PER_STAGE).toBe(16);
      expect(lessonStageBreakMoves(36)).toEqual([12, 24]);
      const progress = lessonStageProgress(36, 36);
      expect(progress.totalStages).toBe(3);
      expect(progress.movesInStage).toBeLessThanOrEqual(LEARN_MOVES_PER_STAGE);
    });
  });
});
