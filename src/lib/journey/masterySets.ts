// Skills whose Mastery Test is a fixed, user-supplied set of positions
// (practice_positions rows seeded by scripts/drills/seed-mastery-positions.mjs).
// For these skills a test is a short run (MASTERY_RUN_SIZE) of the positions
// the player hasn't solved yet, in set order: each one solved counts as
// perfected at once, a miss (or leaving) keeps it on the list, and the skill
// is mastered once the whole set is perfected.

const ids = (prefix: string, count: number): readonly string[] =>
  Array.from({ length: count }, (_, i) => `mastery-${prefix}-${String(i + 1).padStart(2, '0')}`);
// Sets where some of the supplied list was dropped keep the list's numbers.
const numbered = (prefix: string, numbers: number[]): readonly string[] =>
  numbers.map((n) => `mastery-${prefix}-${String(n).padStart(2, '0')}`);

export const MASTERY_SETS: Readonly<Record<string, readonly string[]>> = {
  lucena: ids('lucena', 30),
  philidor: ids('philidor', 30),
  square: ids('square', 12),
  // From scripts/drills/mastery-positions.json (label-mastery-sets.mjs).
  opposition: ids('opposition', 30),
  'queen-mate': ids('queen-mate', 8),
  'rook-mate': ids('rook-mate', 8),
  'ladder-mates': ids('ladder-mates', 8),
  'kp-draws': numbered('kp-draws', Array.from({ length: 17 }, (_, i) => i + 1)),
  'sixth-rank': numbered('kp-draws', Array.from({ length: 13 }, (_, i) => i + 18)),
  'king-manoeuvres': numbered('king-manoeuvres', [...Array.from({ length: 10 }, (_, i) => i + 1), ...Array.from({ length: 10 }, (_, i) => i + 21)]),
  'shouldering-triangulation': [
    ...numbered('king-manoeuvres', Array.from({ length: 10 }, (_, i) => i + 11)),
    ...ids('triangulation', 4),
  ],
  'pawn-play': numbered('pawn-play', Array.from({ length: 7 }, (_, i) => i + 1)),
  'connected-passers': numbered('pawn-play', Array.from({ length: 8 }, (_, i) => i + 8)),
  'outside-passers-reti': numbered('pawn-play', Array.from({ length: 15 }, (_, i) => i + 16)),
  'queen-vs-pawn': ids('queen-vs-pawn', 30),
  'corresponding-squares': ids('corresponding-squares', 30),
  'queen-vs-pawn-draws': numbered('queen-vs-pawn-draws', [1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]),
  'bn-mate': ids('bn-mate', 10),
  'queen-vs-rook': ids('queen-vs-rook', 10),
  'passed-pawns': ids('passed-pawns', 30),
  'pawn-race': ids('pawn-race', 30),
  // Vančura (a-pawn, Seirawan's line) then short-side defence (Tarrasch 1906, Emms).
  vancura: [
    ...numbered('vancura-v', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
    ...numbered('vancura-s', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15]),
  ],
};

/** Credit older attempts to the split course containing the solved position. */
export function masteryEvidenceMatches(skillId: string, item: { skillId: string; positionId: string }): boolean {
  const set = MASTERY_SETS[skillId];
  const legacy: Record<string, string> = {
    'sixth-rank': 'kp-draws', 'shouldering-triangulation': 'king-manoeuvres',
    'connected-passers': 'pawn-play', 'outside-passers-reti': 'pawn-play',
  };
  return (item.skillId === skillId || item.skillId === legacy[skillId]) && (!set || set.includes(item.positionId));
}

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Positions in one Mastery Test. A whole set at once (30 for most skills)
 * was a wall: a trial user lost 25 of the Opposition set in a row, mostly on
 * positions from a lesson they hadn't reached, and cancelled. Five is a test
 * you can finish, and the set's progress carries on to the next one.
 */
export const MASTERY_RUN_SIZE = 5;

/**
 * Solved positions a Mastery Test run needs to pass: 4 of a run of 5. The
 * level exams' EXAM_PASS_MARK (8) was applied to these runs too, so no run
 * of 5 or fewer could ever pass, even 5/5. Passing a run is a milestone
 * only: the skill is still mastered by perfecting its whole set.
 */
export const MASTERY_PASS_MARK = 4;

/** The pass mark for a run of `runSize`: a short run (the set's last few) passes when all are solved. */
export function masteryPassMark(runSize: number): number {
  return Math.max(1, Math.min(MASTERY_PASS_MARK, runSize));
}

/**
 * The next test's ids: the first MASTERY_RUN_SIZE positions not yet solved
 * (passed) in `solvedIds`, in the set's own order, so a test starts where
 * the set does (the earlier lesson's positions) and a miss comes straight
 * back. Once every position is solved, a random run of the set as review.
 */
export function nextMasteryRun(set: readonly string[], solvedIds: Iterable<string>, random: () => number = Math.random): string[] {
  const solved = new Set(solvedIds);
  const remaining = set.filter((id) => !solved.has(id));
  return (remaining.length ? remaining : shuffled(set, random)).slice(0, MASTERY_RUN_SIZE);
}

/** How many of the set's positions are solved (passed) in `solvedIds`. */
export function perfectedCount(set: readonly string[], solvedIds: Iterable<string>): number {
  const solved = new Set(solvedIds);
  return set.filter((id) => solved.has(id)).length;
}
