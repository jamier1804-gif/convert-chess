import type { ExamRecord } from './journey';
import type { SkillEvidence, SkillState } from './mastery';
import { capRating, difficultyOf, fitRating, ratingPrior, tierOfSkill, RATING_MAX, RATING_MIN, type RatedResult } from './rating';

/**
 * The player's estimated endgame Elo, from every server-graded position
 * they've played, using the same model as the Endgame Rating Test
 * (see rating.ts). Rating-test positions count fully; Mastery Test and
 * placement positions count half, because you know which technique is
 * coming. Only the latest result per position counts, and only the most
 * recent RECENT_POSITIONS, so the estimate follows current form.
 *
 * Finished rating tests anchor the estimate: straight after one, the
 * estimate is exactly the tests' combined result (see combinedTestRating),
 * and only positions graded since move it from there (so the test page and
 * the journey never disagree).
 * Before any test, the self-reported onboarding rating is the starting
 * guess (the prior), and an old Final Challenge pass is a floor: the
 * estimate never drops below a tier the player passed one for.
 */

export const ESTIMATE_FLOOR = RATING_MIN;
const RECENT_POSITIONS = 60;
const WEIGHT: Record<SkillEvidence['source'], number> = { rating: 1, exam: 1, practice: 0.5 };
/**
 * How far one rating test's result typically lands from the player's true
 * level. Simulating the test with realistic solve rates gives 105 to 145
 * depending on how often players slip (two independent audits agree). An
 * average of n tests is that divided by the square root of n. It sets both
 * the shown ± and how firmly the tests hold against later practice.
 */
export const ONE_TEST_SD = 120;

/** A finished rating test: when it ended and the rating it gave. */
export interface RatingTestResult { at: string; rating: number }

/** The tests' combined rating, and how many tests went into it. */
export interface CombinedTestRating extends RatingTestResult { tests: number }

export interface EndgameEstimate {
  /** Rounded to the nearest 10. */
  elo: number;
  /** Plus or minus, rounded to the nearest 10. */
  margin: number;
  /** Distinct graded positions behind the estimate. */
  positions: number;
  /** True while the estimate leans on the self-reported rating. */
  fromRating: boolean;
  confidence: 'rough' | 'fair' | 'solid';
  /** When the player last finished a rating test position, if ever. */
  lastTestAt: string | null;
}

export interface EstimateInputs {
  evidence: readonly SkillEvidence[];
  /** Final Challenge results from before the rating test replaced them. */
  exams: ReadonlyMap<number, ExamRecord>;
  /** Self-reported rating from onboarding, if any. */
  ratingValue: number | null;
  /** Finished rating tests, any order. */
  tests?: readonly RatingTestResult[];
}

/** The most recent finished rating test, if any. */
export function latestTest(tests: readonly RatingTestResult[] = []): RatingTestResult | null {
  return tests.reduce<RatingTestResult | null>((latest, test) => !latest || test.at > latest.at ? test : latest, null);
}

const round10 = (n: number) => Math.round(n / 10) * 10;

/** Rating tests this recent (before the latest) count towards the rating. */
export const TEST_WINDOW_DAYS = 30;

/**
 * The rating the tests give: the average of every test finished in the
 * TEST_WINDOW_DAYS up to the latest one, dated at the latest. Averaging
 * means retaking until one lucky run comes up high doesn't pay; real
 * improvement still shows as new tests replace the old ones.
 */
export function combinedTestRating(tests: readonly RatingTestResult[] = []): CombinedTestRating | null {
  const last = latestTest(tests);
  if (!last) return null;
  const from = new Date(Date.parse(last.at) - TEST_WINDOW_DAYS * 86_400_000).toISOString();
  const recent = tests.filter((test) => test.at >= from && test.at <= last.at);
  return { at: last.at, rating: round10(recent.reduce((sum, test) => sum + test.rating, 0) / recent.length), tests: recent.length };
}

/** Null when there's nothing to go on: no graded positions, no passed challenge, no rating. */
export function estimateEndgameElo(inputs: EstimateInputs): EndgameEstimate | null {
  const latest = new Map<string, SkillEvidence>();
  for (const item of inputs.evidence) {
    const seen = latest.get(item.positionId);
    if (!seen || item.at > seen.at) latest.set(item.positionId, item);
  }
  const recent = [...latest.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, RECENT_POSITIONS);
  const rated = recent.flatMap((item) => {
    const tier = tierOfSkill(item.skillId);
    if (!tier) return [];
    const result: RatedResult = { difficulty: difficultyOf(tier), passed: item.passed, weight: WEIGHT[item.source] ?? 0.5 };
    return [{ at: item.at, result }];
  });
  const results = rated.map((entry) => entry.result);
  const anchor = combinedTestRating(inputs.tests);
  const legacyFloor = anchor ? 0 : Math.max(0, ...[...inputs.exams].filter(([, record]) => record.passed).map(([level]) => level));
  if (!results.length && !legacyFloor && inputs.ratingValue == null && !anchor) return null;

  // After a test, only what was graded since moves the estimate; the test's
  // own positions are already in its result.
  const since = anchor ? rated.filter((entry) => entry.at > anchor.at).map((entry) => entry.result) : results;
  const prior = anchor ? { mean: anchor.rating, sd: ONE_TEST_SD / Math.sqrt(anchor.tests) } : ratingPrior(inputs.ratingValue);
  const fit = fitRating(since, prior);
  // The rating can't claim more than the player has shown, and a test result
  // counts as shown even once its positions age out of the recent window.
  const ceiling = Math.max(anchor?.rating ?? 0, capRating(RATING_MAX, results));
  // With nothing graded since, the prior is the whole story, so don't cap it.
  const shown = since.length ? Math.min(fit.rating, ceiling) : fit.rating;
  const elo = round10(Math.max(shown, legacyFloor, ESTIMATE_FLOOR));
  const totalWeight = results.reduce((sum, result) => sum + result.weight, 0);
  const lastTestAt = anchor?.at ?? recent.find((item) => item.source === 'rating')?.at ?? null;
  return {
    elo,
    margin: Math.max(30, round10(fit.sd)),
    positions: results.length,
    fromRating: !anchor && inputs.ratingValue != null && totalWeight < 4,
    confidence: fit.sd <= 70 ? 'solid' : fit.sd <= 130 ? 'fair' : 'rough',
    lastTestAt,
  };
}

/**
 * Where a rating test starts: the player's current estimate, else their
 * self-reported rating's prior, else the bottom-of-ladder default (900).
 * The server computes this from what it has stored; a start rating sent by
 * the browser is never used (it could be forged to deal harder or easier
 * positions). Clamped to the rated range.
 */
export function testStartRating(inputs: EstimateInputs): number {
  const start = estimateEndgameElo(inputs)?.elo ?? ratingPrior(inputs.ratingValue).mean;
  return Math.min(RATING_MAX, Math.max(RATING_MIN, start));
}

export interface EstimatePoint {
  /** UTC day, YYYY-MM-DD. */
  date: string;
  elo: number;
  margin: number;
  /** A rating test was taken that day. */
  tested: boolean;
  /** The estimate still leaned on the self-reported rating (no test, little evidence). */
  fromRating?: boolean;
}

/**
 * The estimate as it stood at the end of each day the player was graded on
 * something: the same calculation as estimateEndgameElo, replayed over the
 * evidence they had by then. Built from server-graded positions, so it's
 * the same on every device.
 */
export function estimateHistory(inputs: EstimateInputs): EstimatePoint[] {
  const days = [...new Set(inputs.evidence.map((item) => item.at.slice(0, 10)))].sort();
  return days.flatMap((date) => {
    const upTo = inputs.evidence.filter((item) => item.at.slice(0, 10) <= date);
    const tests = (inputs.tests ?? []).filter((test) => test.at.slice(0, 10) <= date);
    const estimate = estimateEndgameElo({ ...inputs, evidence: upTo, tests });
    if (!estimate) return [];
    const tested = inputs.evidence.some((item) => item.source === 'rating' && item.at.slice(0, 10) === date);
    return [{ date, elo: estimate.elo, margin: estimate.margin, tested, fromRating: estimate.fromRating }];
  });
}

/**
 * Change over the last `days` days: today's estimate against the last point
 * from before the window. Null (shown as nothing) when there's no point that
 * old: falling back to the first day made "this week" compare against a
 * practice-only day leaning on the self-reported rating, so it said ▼130
 * right after a test the result screen called ▲130. Also null when the
 * baseline leaned on the self-reported rating and today's estimate doesn't:
 * that compares a guess with a measurement.
 */
export function historyChange(history: readonly EstimatePoint[], now = new Date(), days = 7): number | null {
  if (history.length < 2) return null;
  const cutoff = new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);
  const baseline = [...history].reverse().find((point) => point.date < cutoff);
  const latest = history.at(-1)!;
  if (!baseline || baseline === latest) return null;
  if (baseline.fromRating && !latest.fromRating) return null;
  const change = latest.elo - baseline.elo;
  return change === 0 ? null : change;
}

export interface EloGain { skillId: string; gain: number }

/**
 * How much the estimate would rise if the player mastered each skill: the
 * estimate recomputed as if they'd passed its Mastery Test (three fresh
 * positions). Skills that wouldn't move it are left out; biggest first.
 */
export function eloGains(inputs: EstimateInputs, skillIds: readonly string[], now = new Date()): EloGain[] {
  const base = estimateEndgameElo(inputs)?.elo ?? ESTIMATE_FLOOR;
  return skillIds.flatMap((skillId) => {
    const after = estimateEndgameElo(withMastered(inputs, skillId, now))?.elo ?? base;
    return after > base ? [{ skillId, gain: after - base }] : [];
  }).sort((a, b) => b.gain - a.gain);
}

/** The inputs as if the player had just passed this technique's Mastery Test. */
export function withMastered(inputs: EstimateInputs, skillId: string, now = new Date()): EstimateInputs {
  const at = now.toISOString();
  const proof = [1, 2, 3].map((n): SkillEvidence => ({ skillId, positionId: `what-if:${skillId}:${n}`, passed: true, at, source: 'practice' }));
  return { ...inputs, evidence: [...inputs.evidence, ...proof] };
}

export interface SkillRecord { skillId: string; solved: number; attempted: number }

/** Per skill: distinct positions solved out of those attempted (latest result per position). */
export function skillRecords(evidence: readonly SkillEvidence[]): Map<string, SkillRecord> {
  const latest = new Map<string, SkillEvidence>();
  for (const item of evidence) {
    const seen = latest.get(item.positionId);
    if (!seen || item.at > seen.at) latest.set(item.positionId, item);
  }
  const out = new Map<string, SkillRecord>();
  for (const item of latest.values()) {
    const record = out.get(item.skillId) ?? { skillId: item.skillId, solved: 0, attempted: 0 };
    record.attempted += 1;
    if (item.passed) record.solved += 1;
    out.set(item.skillId, record);
  }
  return out;
}

export interface RevisitSkill {
  skillId: string;
  /** The skill's recent accuracy dropped after mastering it. */
  needsReview: boolean;
  /** Distinct rating-test (and old Final Challenge) positions solved / tried. */
  testSolved: number;
  testAttempted: number;
}

/** Fewest rating-test positions on a mastered skill before its record counts. */
export const REVISIT_MIN_TEST_POSITIONS = 2;

/**
 * Skills the player already finished but that aren't holding up: marked
 * Needs review, or mastered yet solved in at most half of their rating-test
 * positions. Practice results are left out of the test record on purpose, so
 * a clean Mastery Test can't hide repeated misses in the tests.
 */
export function revisitSkills(
  skills: readonly { id: string; state: SkillState }[],
  evidence: readonly SkillEvidence[],
): RevisitSkill[] {
  const tests = skillRecords(evidence.filter((e) => e.source !== 'practice'));
  const out: RevisitSkill[] = [];
  for (const skill of skills) {
    const record = tests.get(skill.id);
    const testSolved = record?.solved ?? 0;
    const testAttempted = record?.attempted ?? 0;
    const failingTests = testAttempted >= REVISIT_MIN_TEST_POSITIONS && testSolved / testAttempted <= 0.5;
    const needsReview = skill.state === 'needs_review';
    if (needsReview || (skill.state === 'mastered' && failingTests)) {
      out.push({ skillId: skill.id, needsReview, testSolved, testAttempted });
    }
  }
  const testRate = (r: RevisitSkill) => (r.testAttempted ? r.testSolved / r.testAttempted : 1);
  return out.sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || testRate(a) - testRate(b));
}
