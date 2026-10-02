// A pause is only worth the interruption for genuinely marathon lines
// (bishop-and-knight mate runs 18-36 learner moves); every short course
// (triangulation tops out at 14) should play as one uninterrupted stage.
export const LEARN_MOVES_PER_STAGE = 16;

export interface LessonStageProgress {
  currentStage: number;
  totalStages: number;
  completedInStage: number;
  movesInStage: number;
}

/**
 * Splits a lesson into as few stages as fit under `stageSize`, sized as
 * evenly as possible — not fixed `stageSize`-long chunks with whatever is
 * left over last. Plain chunking leaves an awkward tail (e.g. 36 moves at
 * stageSize 16 would be 16/16/4 — a "stage 3" that's a single move away
 * from "stage 2"); even distribution turns that into 12/12/12.
 */
export function lessonStageBreakMoves(
  totalMoves: number,
  stageSize = LEARN_MOVES_PER_STAGE,
): number[] {
  if (totalMoves <= stageSize) return [];
  const totalStages = Math.ceil(totalMoves / stageSize);
  const base = Math.floor(totalMoves / totalStages);
  const remainder = totalMoves % totalStages;

  const breaks: number[] = [];
  let cumulative = 0;
  for (let stage = 0; stage < totalStages - 1; stage++) {
    cumulative += base + (stage < remainder ? 1 : 0);
    breaks.push(cumulative);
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
  const breaks = lessonStageBreakMoves(safeTotal, stageSize);
  const totalStages = breaks.length + 1;
  const currentStage = breaks.filter((breakAt) => breakAt <= safeCompleted).length + 1;
  const stageStart = currentStage > 1 ? breaks[currentStage - 2] : 0;
  const stageEnd = currentStage <= breaks.length ? breaks[currentStage - 1] : safeTotal;

  return {
    currentStage,
    totalStages,
    completedInStage: safeCompleted - stageStart,
    movesInStage: stageEnd - stageStart,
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
