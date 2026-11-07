// Skills whose Mastery Test is a fixed, user-supplied set of positions
// (practice_positions rows seeded by scripts/drills/seed-mastery-positions.mjs).
// For these skills a test is a run of all the positions
// the player hasn't solved yet: each one solved counts as
// perfected at once, a miss (or leaving) keeps it on the list, and the skill
// is mastered once the whole set is perfected.
// The rows have no per-position rating (they are stored at one level), so
// the run stays in the authored set order. See adaptivePractice.ts.

import { beginPractice, takeNext } from '$lib/practice/adaptivePractice';

const ids = (prefix: string, count: number): readonly string[] =>
  Array.from({ length: count }, (_, i) => `mastery-${prefix}-${String(i + 1).padStart(2, '0')}`);
// Sets where some of the supplied list was dropped keep the list's numbers.
const numbered = (prefix: string, numbers: number[]): readonly string[] =>
  numbers.map((n) => `mastery-${prefix}-${String(n).padStart(2, '0')}`);

export const MASTERY_SETS: Readonly<Record<string, readonly string[]>> = {
  lucena: ids('lucena', 30),
  philidor: ids('philidor', 30),
  // Rook Activity has no hand-made set: 30 of its tablebase-checked positions, mixed across its two lessons and both results.
  'rook-activity': ["rook-activity-008za0m", "rook-activity-00jw5sv", "rook-activity-00nb8h5", "rook-activity-022dqrd", "rook-activity-030a515", "rook-activity-03wwvtf", "rook-activity-0a5ovud", "rook-activity-0d65sri", "rook-activity-0f2g0qn", "rook-activity-0gr8zpk", "rook-activity-0jswo2b", "rook-activity-0mltith", "rook-activity-0qrk5co", "rook-activity-0r8r8pb", "rook-activity-0stgkxk", "rook-activity-0tanh21", "rook-activity-0v0qle5", "rook-activity-0vgtxae", "rook-activity-0xxcfyv", "rook-activity-0yiwj2w", "rook-activity-14uawtx", "rook-activity-16mtwre", "rook-activity-1bdj2i5", "rook-activity-1bfkqeb", "rook-activity-1gb5ws6", "rook-activity-1izdavc", "rook-activity-1m3k05q", "rook-activity-1p7x7t9", "rook-activity-1u7sjvy", "rook-activity-1vzp37l"],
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

/**
 * Solved positions a Mastery Test run needs to pass: 4. The
 * level exams' EXAM_PASS_MARK (8) was applied to these runs too, so a short
 * run could never pass, even when every position was solved. Passing a run is a milestone
 * only: the skill is still mastered by perfecting its whole set.
 */
export const MASTERY_PASS_MARK = 4;

/** The pass mark for a run of `runSize`: a short run (the set's last few) passes when all are solved. */
export function masteryPassMark(runSize: number): number {
  return Math.max(1, Math.min(MASTERY_PASS_MARK, runSize));
}

/**
 * The next test's ids: every position not yet solved (passed) in `solvedIds`,
 * in the set's own order. Nothing is dropped and nothing is repeated to pad
 * the set. A player can quit at any point; what they solved stays solved and
 * the rest comes back next time, still in that order. Once every position is
 * solved, the same full set is dealt again as review (there is no difficulty
 * signal to reshuffle by).
 */
export function nextMasteryRun(set: readonly string[], solvedIds: Iterable<string>, _random: () => number = Math.random): string[] {
  const solved = new Set(solvedIds);
  const remaining = set.filter((id) => !solved.has(id));
  const source = remaining.length ? remaining : [...set];
  // Flat difficulty: the scheduler keeps the authored order. The live
  // 2-miss / 3-correct rules have no second bucket to move to.
  let run = beginPractice(source.map((id) => ({ id, difficulty: 0 })), false);
  const ids: string[] = [];
  for (;;) {
    const taken = takeNext(run);
    run = taken.run;
    if (!taken.id) break;
    ids.push(taken.id);
  }
  return ids;
}

/** How many of the set's positions are solved (passed) in `solvedIds`. */
export function perfectedCount(set: readonly string[], solvedIds: Iterable<string>): number {
  const solved = new Set(solvedIds);
  return set.filter((id) => solved.has(id)).length;
}
