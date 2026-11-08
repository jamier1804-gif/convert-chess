import { LEVELS, type Level, type LevelId } from '$lib/levels';
import type { PracticeThemeId } from '$lib/practice/themes';

/**
 * The Endgame Rating model, shared by the adaptive rating test and the
 * journey's running estimate.
 *
 * Every graded position has a difficulty: the middle of its tier's band
 * (a 1400-tier position covers 1200–1400, so it's 1300). The chance of
 * solving it rises with the player's rating on a logistic curve, steeper
 * than game Elo because a technique you know should be solved reliably:
 * 100 points above a position's difficulty is a ~76% solve, 200 is ~91%.
 * The rating is the value that best explains the passes and misses, pulled
 * gently toward a prior so a handful of results can't run off to extremes.
 * It is a ConvertChess curriculum scale, never a FIDE/Lichess/Chess.com
 * rating.
 *
 * One rating covers all of chess. Most rounds are endgame positions, whose
 * difficulty is their tier; the rounds in RATING_TACTIC_ROUNDS are tactics
 * puzzles, whose difficulty is the puzzle's own rating (tacticDifficulty).
 * The two were never calibrated against each other, so treat the mix as an
 * assumption to check against real results, not a measured fact.
 */

export const RATING_TEST_SIZE = 10;

/**
 * How a round is played. `play` is the original full play-out (Mastery
 * Tests, and rating tests from before the mixed format). The rating test
 * mixes quicker rounds so the whole thing takes about three minutes:
 * `puzzle` finds the one move that keeps the result, `judge` calls an
 * arrowed move safe or a blunder, `convert` plays a short win through to the
 * finish, and `hold` defends a draw for QUICK_PLAY_MOVES moves.
 */
export type RoundFormat = 'play' | 'puzzle' | 'judge' | 'convert' | 'hold';

/** The rating test's rounds, in order. A round its tier can't stock falls back to a puzzle, then a judge. */
export const RATING_ROUND_PLAN: readonly RoundFormat[] = [
  'puzzle', 'judge', 'convert', 'puzzle', 'judge', 'hold', 'puzzle', 'judge', 'convert', 'puzzle',
];

/**
 * Rounds (0-based) dealt from tactics puzzles instead of an endgame position,
 * so the one rating reflects how a player sees tactics as well as endgames.
 * Both are found-the-move rounds (a quick one-move puzzle), so they take no
 * longer than the endgame puzzles they replace.
 */
export const RATING_TACTIC_ROUNDS: readonly number[] = [3, 9];

/** The skill id a tactics round is recorded under. It is not on the endgame ladder, so the endgame estimate and recommendations skip it. */
export const TACTICS_SKILL = 'tactics';

/** Learner moves a quick hold round lasts: enough to show the defence, not just a safe first move. */
export const QUICK_PLAY_MOVES = 5;

/**
 * How much a round counts towards the rating. A safe-or-blunder call is
 * right half the time by guessing, so it counts half as much.
 */
export const roundWeight = (format: RoundFormat | undefined) => format === 'judge' ? 0.5 : 1;

const LOGISTIC_SCALE = 200;
const LN10 = Math.log(10);
/**
 * The bottom of the displayed range. It sits below the first tier's band
 * (800–1000) so the bottom of the test still separates players: at 800,
 * missing all ten basic mates, solving one, and solving two all showed 800,
 * which looked fake. Now they show 600, about 750 and 800.
 */
export const RATING_MIN = 600;
/** A rating can claim at most this much above the hardest position solved. */
const SHOWN_MARGIN = 200;
const GRID_MIN = 500;
const GRID_MAX = 2300;
const GRID_STEP = 5;

export interface RatedResult {
  /** Difficulty on the rating scale (see difficultyOf). */
  difficulty: number;
  passed: boolean;
  /** How much this result counts: a mixed rating-test position counts more than blocked practice. */
  weight: number;
}

export interface RatingPrior { mean: number; sd: number }

export interface RatingFit {
  /** Unrounded maximum-a-posteriori rating. */
  rating: number;
  /** Standard error of the rating. */
  sd: number;
}

export const difficultyOf = (tier: LevelId) => tier - 100;

/**
 * A tactics puzzle's difficulty on this scale. Its Lichess puzzle rating is
 * used as it stands, kept inside the range the endgame tiers cover, so a
 * puzzle rated 1500 counts like a 1500-difficulty position. That is an
 * assumption, not a calibration: the two scales were not fitted to each other.
 */
export function tacticDifficulty(puzzleRating: number, levels: readonly Level[] = LEVELS): number {
  const tiers = testableTiers(levels);
  return Math.max(difficultyOf(tiers[0].id), Math.min(difficultyOf(tiers.at(-1)!.id), puzzleRating));
}

/** The difficulty a graded round counts at: its own, when it was dealt with one (a tactics round), else its endgame tier's. */
export function roundDifficulty(entry: { skillId: string; difficulty?: number }): number | null {
  if (entry.difficulty !== undefined) return entry.difficulty;
  const tier = tierOfSkill(entry.skillId);
  return tier ? difficultyOf(tier) : null;
}

/** Tiers that can be tested: those with at least one skill that has a graded pool. */
export function testableTiers(levels: readonly Level[] = LEVELS): Level[] {
  return levels.filter((level) => level.skills.some((skill) => skill.examTheme));
}

/**
 * The top of the displayed range: the most anyone can show, solving the
 * hardest tier the test has (2000+ today, so 2100). It rises by itself when
 * a harder tier gets graded positions.
 */
export const RATING_MAX = difficultyOf(testableTiers().at(-1)!.id) + SHOWN_MARGIN;

/**
 * Ratings from here up are shown as "2000+". With 2000+ as the hardest tier,
 * the test can't tell a 2050 from a 2300 (a true 2300 averages about 2060),
 * so a number up there would claim more than the test measured.
 */
export const RATING_TOP_LABEL = 2000;

/** A rating as players see it: the number, or "2000+" at the top. `format` styles the number (e.g. thousands separators). */
export function ratingLabel(rating: number, format: (n: number) => string = String): string {
  return rating >= RATING_TOP_LABEL ? `${format(RATING_TOP_LABEL)}+` : format(rating);
}

/** The chance a player of `rating` solves a position of `difficulty`, on the same logistic curve `fitRating` scores against. */
export const solveChance = (rating: number, difficulty: number) => 1 / (1 + 10 ** ((difficulty - rating) / LOGISTIC_SCALE));

/**
 * The prior every rating test is scored against: the middle of the ladder,
 * wide enough that ten results decide it. It's the same for everyone, so
 * where a test starts only changes which positions come up, never how far
 * the result can go (a perfect run reaches RATING_MAX from any start).
 */
export const TEST_PRIOR: RatingPrior = { mean: 1400, sd: 350 };

/** The prior for a player: their self-reported rating if any, else the bottom of the ladder. */
export function ratingPrior(ratingValue: number | null | undefined): RatingPrior {
  const mean = ratingValue == null ? 900 : Math.min(RATING_MAX, Math.max(RATING_MIN, ratingValue));
  return { mean, sd: 250 };
}

export function fitRating(results: readonly RatedResult[], prior: RatingPrior): RatingFit {
  let best = prior.mean;
  let bestScore = -Infinity;
  for (let r = GRID_MIN; r <= GRID_MAX; r += GRID_STEP) {
    let score = -((r - prior.mean) ** 2) / (2 * prior.sd ** 2);
    for (const result of results) {
      const p = Math.min(1 - 1e-9, Math.max(1e-9, solveChance(r, result.difficulty)));
      score += result.weight * (result.passed ? Math.log(p) : Math.log(1 - p));
    }
    if (score > bestScore) { bestScore = score; best = r; }
  }
  const slope = LN10 / LOGISTIC_SCALE;
  const information = results.reduce((sum, result) => {
    const p = solveChance(best, result.difficulty);
    return sum + result.weight * p * (1 - p) * slope ** 2;
  }, 0);
  return { rating: best, sd: 1 / Math.sqrt(information + 1 / prior.sd ** 2) };
}

/**
 * A rating can't claim more than the player has shown: at most 200 above
 * the hardest position they've solved (so passing only 1000-tier positions
 * tops out at 1100), and the bottom of the ladder with nothing solved.
 */
export function capRating(rating: number, results: readonly RatedResult[]): number {
  const hardestSolved = Math.max(-Infinity, ...results.filter((result) => result.passed).map((result) => result.difficulty));
  const cap = Number.isFinite(hardestSolved) ? hardestSolved + SHOWN_MARGIN : RATING_MIN;
  return Math.min(RATING_MAX, Math.max(RATING_MIN, Math.min(rating, cap)));
}

export interface TestSlot { tier: LevelId; skillId: string; theme: PracticeThemeId }

/** The last graded position of a test: the tier it came from and whether it was solved. */
export interface PreviousAnswer { tier: LevelId; passed: boolean }

/**
 * The next position for the adaptive test: the tier whose difficulty is
 * nearest the current rating (so every position is informative), then a
 * skill from that tier the player hasn't had yet in this test, so the test
 * covers as many techniques as it can. `random` breaks ties.
 *
 * With `previous`, the tier also follows a staircase: after a pass the next
 * position is at least one tier harder, after a miss at least one tier
 * easier (within the tested tiers). Without it, an early miss pulls the
 * rating down and the test keeps dealing easy positions whose passes barely
 * move it, so the score depended on where a miss fell (a miss at item 1 of
 * 10 scored 1350, the same miss at item 10 scored 2010). With it, one miss
 * costs about the same wherever it falls, and a strong run always reaches
 * the hardest tier.
 *
 * `available` says which themes have enough approved positions to deal
 * from. Skills without enough are skipped, and tiers left with none drop
 * out, so an unstocked tier can't break a test partway through. If nothing
 * passes (say the counts couldn't be read), every testable tier is kept.
 */
/** The tested tiers and their dealable skills, given which themes are stocked. */
function tierPool(
  levels: readonly Level[],
  available: (theme: PracticeThemeId) => boolean,
): { tiers: Level[]; dealable: (skill: Level['skills'][number]) => boolean } {
  const usable = (skill: Level['skills'][number]) => !skill.excludeFromRatingTest && !!skill.examTheme && available(skill.examTheme);
  const stocked = testableTiers(levels).filter((level) => level.skills.some(usable));
  const tiers = stocked.length ? stocked : testableTiers(levels);
  const dealable = stocked.length ? usable : (skill: Level['skills'][number]) => !skill.excludeFromRatingTest && !!skill.examTheme;
  return { tiers, dealable };
}

/** The index of the tier whose difficulty is nearest `rating` (earliest on a tie). */
function nearestTierIndex(rating: number, tiers: readonly Level[]): number {
  return tiers.reduce(
    (best, tier, i) => (Math.abs(difficultyOf(tier.id) - rating) < Math.abs(difficultyOf(tiers[best].id) - rating) ? i : best),
    0,
  );
}

/** A skill from `tier` the player has had fewest times in this test, breaking ties with `random`. */
function fewestUsedSkill(
  tier: Level,
  dealable: (skill: Level['skills'][number]) => boolean,
  usedSkills: readonly string[],
  random: () => number,
): Level['skills'][number] {
  const skills = tier.skills.filter(dealable);
  const uses = (id: string) => usedSkills.filter((used) => used === id).length;
  const fewest = Math.min(...skills.map((skill) => uses(skill.id)));
  const candidates = skills.filter((skill) => uses(skill.id) === fewest);
  return candidates[Math.floor(random() * candidates.length)] ?? candidates[0];
}

export function nextTestSlot(
  currentRating: number,
  usedSkills: readonly string[],
  random: () => number = Math.random,
  levels: readonly Level[] = LEVELS,
  previous?: PreviousAnswer | null,
  available: (theme: PracticeThemeId) => boolean = () => true,
): TestSlot {
  const { tiers, dealable } = tierPool(levels, available);
  let index = nearestTierIndex(currentRating, tiers);
  const last = previous ? tiers.findIndex((level) => level.id === previous.tier) : -1;
  if (previous && last >= 0) {
    index = previous.passed
      ? Math.max(index, Math.min(tiers.length - 1, last + 1))
      : Math.min(index, Math.max(0, last - 1));
  }
  const tier = tiers[index];
  const skill = fewestUsedSkill(tier, dealable, usedSkills, random);
  return { tier: tier.id, skillId: skill.id, theme: skill.examTheme! };
}

/**
 * How many positions open a rating test before the adaptive staircase takes
 * over. A guest who passed item 1 (the ladder mate) used to jump straight to
 * the fit of TEST_PRIOR after one pass, about 1400, so item 2 of a first-ever
 * test could be a 1400-tier position. Two gentle positions first mean
 * everyone starts with wins, win or lose the staircase proper.
 */
export const WARMUP_ITEMS = 2;

/**
 * The tier warm-up positions are dealt from: one tier below where
 * `nextTestSlot` would otherwise start, floored at the lowest testable tier.
 * A guest (900) is already at the floor; a returning player resuming higher
 * still gets two positions a notch below their estimate.
 */
export function warmupTier(
  startRating: number,
  levels: readonly Level[] = LEVELS,
  available: (theme: PracticeThemeId) => boolean = () => true,
): LevelId {
  const { tiers } = tierPool(levels, available);
  const index = nearestTierIndex(startRating, tiers);
  return tiers[Math.max(0, index - 1)].id;
}

/**
 * A warm-up position: a skill at the fixed `tier`, chosen by the same
 * fewest-used logic as `nextTestSlot` but without the staircase, so both
 * warm-up items stay on the same easy tier.
 */
export function warmupSlot(
  tier: LevelId,
  usedSkills: readonly string[],
  random: () => number = Math.random,
  levels: readonly Level[] = LEVELS,
  available: (theme: PracticeThemeId) => boolean = () => true,
): TestSlot {
  const { dealable } = tierPool(levels, available);
  const level = levels.find((candidate) => candidate.id === tier)!;
  const skill = fewestUsedSkill(level, dealable, usedSkills, random);
  return { tier: level.id, skillId: skill.id, theme: skill.examTheme! };
}

/**
 * A test that opens at the bottom tier (a new player) opens with this skill:
 * the two-rook ladder mate is the quickest, most forgiving of the essential
 * mates, so a first-time player's first position is one they can win. It's
 * the same tier as the others, so the score is unaffected.
 */
export const OPENING_SKILL = 'ladder-mates';

/** The first slot of a test: `slot`, swapped for OPENING_SKILL when it opens at the bottom tier. */
export function openingSlot(
  slot: TestSlot,
  levels: readonly Level[] = LEVELS,
  available: (theme: PracticeThemeId) => boolean = () => true,
): TestSlot {
  if (slot.tier !== testableTiers(levels)[0]?.id) return slot;
  const opening = levels.find((level) => level.id === slot.tier)?.skills.find((skill) => skill.id === OPENING_SKILL);
  return opening?.examTheme && available(opening.examTheme) ? { tier: slot.tier, skillId: opening.id, theme: opening.examTheme } : slot;
}

/** The tier a skill belongs to, if it's on the ladder. */
export function tierOfSkill(skillId: string, levels: readonly Level[] = LEVELS): LevelId | null {
  return levels.find((level) => level.skills.some((skill) => skill.id === skillId))?.id ?? null;
}

/**
 * Misses in a row on the lowest tier that end a rating test early. Players
 * who can't yet win the easiest positions (basic mates) lost every one they
 * were dealt and quit around the fourth, or ground through all ten for a
 * 600. Three misses already places them below the ladder, and what helps
 * them next is a lesson, not more of the same.
 */
export const BEGINNER_STOP_MISSES = 3;

/** True when the last BEGINNER_STOP_MISSES graded positions were all missed on the lowest tier. */
export function stopsEarly(
  graded: readonly { skillId: string; passed: boolean }[],
  levels: readonly Level[] = LEVELS,
): boolean {
  const lowest = testableTiers(levels)[0]?.id;
  const last = graded.slice(-BEGINNER_STOP_MISSES);
  return lowest !== undefined && last.length === BEGINNER_STOP_MISSES
    && last.every((item) => !item.passed && tierOfSkill(item.skillId, levels) === lowest);
}

/** Score a finished (or partial) rating test from its graded positions. */
export function rateTest(
  graded: readonly { skillId: string; passed: boolean; format?: RoundFormat; difficulty?: number }[],
  prior: RatingPrior,
): { rating: number; sd: number } {
  const results: RatedResult[] = graded.flatMap((item) => {
    const difficulty = roundDifficulty(item);
    return difficulty === null ? [] : [{ difficulty, passed: item.passed, weight: roundWeight(item.format) }];
  });
  const fit = fitRating(results, prior);
  return { rating: Math.round(capRating(fit.rating, results) / 10) * 10, sd: fit.sd };
}

/** The tier to work on at a given rating, e.g. 1230 -> 1400 (its band is 1200–1400). */
export function tierForElo(elo: number, levels: readonly Level[] = LEVELS): LevelId {
  const tiers = testableTiers(levels);
  return (tiers.find((tier) => elo < tier.id) ?? tiers.at(-1)!).id;
}
