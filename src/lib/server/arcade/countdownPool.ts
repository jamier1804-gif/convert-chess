// The pool the leaderboard re-scores. Same mix the Puzzle Rush page deals,
// so a tactics puzzle solved in that mode is not an unknown id.
import endgamePool from '../../../../static/endgame-rush-pool.json';
import { combineRushPools, type RushDrill } from '$lib/arcade/puzzleRush';
import type { TacticsPuzzle } from '$lib/tactics/pick';
import type { Drill } from '$lib/types';

const tacticModules = import.meta.glob('../../../../static/pools/tactics/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, { puzzles: TacticsPuzzle[] }>;

const tacticPuzzles = Object.values(tacticModules).flatMap((file) => file.puzzles ?? []);

export const combinedCountdownPool: RushDrill[] = combineRushPools(
  endgamePool as (Drill & { rating?: number; themes?: string[] })[],
  tacticPuzzles,
);
