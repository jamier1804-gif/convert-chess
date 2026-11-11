// How hard each Tactics, Openings and Strategy course is, as the Elo a player is comfortable at when they start it, so the
// catalogue can list them easiest first. The puzzles' own Lichess ratings cannot do this: every pool is sampled across the
// whole range, so every pool's median sits near 1300. These are set by hand from the idea each course teaches (how much a
// player has to see, calculate or already know), and they are approximate. Endgames take theirs from their stage (levels.ts).
//
// A new course has to be given one here; difficulty.test.ts fails until it is.

export const COURSE_ELO: Record<string, number> = {
  // Tactics
  'hanging-pieces': 600,
  forks: 1000,
  'back-rank': 1100,
  'pins-skewers': 1200,
  'remove-defender': 1300,
  'overloaded-pieces': 1450,
  'mate-in-two-three': 1350,
  discovered: 1400,
  'mate-patterns': 1500,
  'clever-moves': 1550,
  'king-attack': 1700,
  // Openings
  'opening-traps': 700,
  'opening-principles': 800,
  'opening-tactics': 1100,
  'italian-game': 1000,
  'queens-gambit': 1100,
  'london-system': 1100,
  'french-defence': 1200,
  'caro-kann': 1200,
  'ruy-lopez': 1300,
  'more-openings': 1300,
  'sicilian-defence': 1400,
  'kings-indian': 1400,
  // Strategy
  'space-and-centre': 1000,
  'pawn-structure': 1100,
  'piece-activity': 1300,
  'minor-pieces': 1350,
  'king-safety': 1450,
  'pawn-breaks': 1400,
  'quiet-moves': 1500,
  'making-a-plan': 1700,
  'converting-advantage': 1750,
};

/** A course's approximate Elo, or null if it has not been rated. */
export const courseElo = (courseId: string): number | null => COURSE_ELO[courseId] ?? null;

/** Courses easiest first. Unrated ones keep their order, after the rated ones. */
export function byDifficulty<T extends { id: string }>(courses: readonly T[]): T[] {
  return [...courses].sort((a, b) => (courseElo(a.id) ?? Infinity) - (courseElo(b.id) ?? Infinity));
}

/** "1000 to 1500", for a subject's range. */
export function eloRange(courses: readonly { id: string }[]): string | null {
  const rated = courses.map((c) => courseElo(c.id)).filter((n): n is number => n !== null);
  if (!rated.length) return null;
  const [low, high] = [Math.min(...rated), Math.max(...rated)];
  return low === high ? `${low}` : `${low} to ${high}`;
}
