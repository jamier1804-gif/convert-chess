import type { TacticsPuzzle } from './pick';

export const RUSH_SECONDS = 180;
export const RUSH_STRIKES = 3;

/**
 * The puzzles for one rush, easiest first and climbing. A puzzle can sit in
 * more than one pool, so each appears once. Ratings are nudged a little at
 * random so two rushes are not the same run, without letting a hard puzzle
 * jump the queue.
 */
export function buildRushQueue(pools: readonly (readonly TacticsPuzzle[])[], random: () => number = Math.random): TacticsPuzzle[] {
  const seen = new Set<string>();
  const unique: TacticsPuzzle[] = [];
  for (const puzzle of pools.flat()) {
    if (seen.has(puzzle.id)) continue;
    seen.add(puzzle.id);
    unique.push(puzzle);
  }
  const JITTER = 150;
  return unique
    .map((puzzle) => ({ puzzle, key: puzzle.rating + (random() - 0.5) * 2 * JITTER }))
    .sort((a, b) => a.key - b.key)
    .map(({ puzzle }) => puzzle);
}

/** Seconds left on a rush that ends at `endsAt`, never below zero. */
export const secondsLeft = (endsAt: number, now: number): number => Math.max(0, Math.ceil((endsAt - now) / 1000));
