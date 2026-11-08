export interface TacticsPuzzle {
  id: string;
  fen: string;
  /** UCI: the opponent's setup move first, then the solution, alternating. */
  moves: string[];
  rating: number;
  /** What happens in the solution, written from the position. */
  note: string;
}

/**
 * The lesson's puzzles: `count` evenly spaced through the easier part of a
 * pool that is sorted by rating, so a lesson climbs from easy to moderate and
 * the same learner always sees the same set.
 */
export function pickLesson(pool: readonly TacticsPuzzle[], count: number): TacticsPuzzle[] {
  const sorted = [...pool].sort((a, b) => a.rating - b.rating);
  if (sorted.length <= count) return sorted;
  // The hardest quarter is left for practice later.
  const usable = Math.max(count, Math.floor(sorted.length * 0.75));
  const step = (usable - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => sorted[Math.round(i * step)]);
}
