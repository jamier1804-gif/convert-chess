export const LEARN_MOVES_PER_STAGE = 8;

export interface LessonStageProgress {
  currentStage: number;
  totalStages: number;
  completedInStage: number;
  movesInStage: number;
}

export function lessonStageBreakMoves(
  totalMoves: number,
  stageSize = LEARN_MOVES_PER_STAGE,
): number[] {
  const breaks: number[] = [];
  for (let completed = stageSize; completed < totalMoves; completed += stageSize) {
    breaks.push(completed);
  }
  return breaks;
}

/**
 * Long forced endgames can take 20-35 accurate learner moves. Keep the
 * verified line intact, but present it in short rehearsal-sized stages so a
 * learner gets a natural pause instead of one uninterrupted sequence.
 */
export function lessonStageProgress(
  completedMoves: number,
  totalMoves: number,
  stageSize = LEARN_MOVES_PER_STAGE,
): LessonStageProgress {
  const safeTotal = Math.max(0, totalMoves);
  const safeCompleted = Math.min(Math.max(0, completedMoves), safeTotal);
  const totalStages = Math.max(1, Math.ceil(safeTotal / stageSize));
  const currentStage = Math.min(totalStages, Math.floor(safeCompleted / stageSize) + 1);
  const stageStart = (currentStage - 1) * stageSize;
  const movesInStage = Math.min(stageSize, Math.max(0, safeTotal - stageStart));

  return {
    currentStage,
    totalStages,
    completedInStage: safeCompleted - stageStart,
    movesInStage,
  };
}

export function shouldPauseForStage(
  completedMoves: number,
  totalMoves: number,
  lastPauseAt: number,
  stageSize = LEARN_MOVES_PER_STAGE,
): boolean {
  return completedMoves !== lastPauseAt
    && lessonStageBreakMoves(totalMoves, stageSize).includes(completedMoves);
}
