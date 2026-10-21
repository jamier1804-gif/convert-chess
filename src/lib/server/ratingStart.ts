import type { ExamRecord } from '$lib/journey/journey';
import { testStartRating } from '$lib/journey/estimate';
import { ratingPrior } from '$lib/journey/rating';
import { journeyEvidenceFor, progressFor, type ExamOwner } from './levelExams';
import { getJourneyProfile } from './journeyProfile';

/**
 * The rating a new Endgame Rating Test starts at, derived on the server from
 * stored data only: the player's server-graded evidence and finished tests,
 * their old Final Challenge results, and (signed in) the self-reported
 * rating on their profile. Guests have no stored profile, so with no graded
 * evidence they start at the default. The same calculation the journey shows
 * (estimateEndgameElo), so the test starts where Home says the player is.
 *
 * If something can't be read, the test starts at the default rather than
 * failing: a lower start only changes which positions come first.
 */
export async function serverStartRating(owner: ExamOwner): Promise<number> {
  const [graded, levels, profile] = await Promise.all([
    journeyEvidenceFor(owner).catch(() => null),
    progressFor(owner).catch(() => []),
    owner.userId ? getJourneyProfile(owner.userId).catch(() => null) : Promise.resolve(null),
  ]);
  const ratingValue = profile?.ratingValue ?? null;
  if (!graded) return ratingPrior(ratingValue).mean;
  const exams = new Map<number, ExamRecord>(levels.map((row) => [row.level, { passed: row.passed, perfect: row.perfect, best: row.best, attempts: row.attempts }]));
  return testStartRating({ evidence: graded.evidence, tests: graded.tests, exams, ratingValue });
}
