/**
 * How everyone else did on a subject's rating test. The server turns every
 * player's first finished test in that subject into this small shape; the homepage, result
 * card and pricing page only ever read it, so they can't disagree.
 */

export const COMMUNITY_BUCKET = 50;
/** Below this many tests an "average" would be noise, so nothing is shown. */
export const COMMUNITY_MIN_TESTS = 50;

export interface CommunityStats {
  /** Players whose first rating test is counted. */
  tests: number;
  /** Mean rating of those tests, rounded. */
  average: number;
  /** Count of tests per COMMUNITY_BUCKET-wide rating band, keyed by the band's lower edge. */
  histogram: Record<string, number>;
}

/** Builds the stats from raw ratings; null when there aren't enough to mean anything. */
export function buildCommunityStats(ratings: readonly number[]): CommunityStats | null {
  const valid = ratings.filter((rating) => Number.isFinite(rating) && rating > 0);
  if (valid.length < COMMUNITY_MIN_TESTS) return null;
  const histogram: Record<string, number> = {};
  for (const rating of valid) {
    const band = String(Math.floor(rating / COMMUNITY_BUCKET) * COMMUNITY_BUCKET);
    histogram[band] = (histogram[band] ?? 0) + 1;
  }
  return {
    tests: valid.length,
    average: Math.round(valid.reduce((sum, rating) => sum + rating, 0) / valid.length),
    histogram,
  };
}

/**
 * The share of players this rating beats, 1–99. Players in the same band
 * count half, so a rating isn't credited for everyone it merely ties.
 */
export function percentileBeaten(rating: number, stats: CommunityStats): number {
  const band = Math.floor(rating / COMMUNITY_BUCKET) * COMMUNITY_BUCKET;
  let below = 0;
  let same = 0;
  for (const [key, count] of Object.entries(stats.histogram)) {
    const lower = Number(key);
    if (lower < band) below += count;
    else if (lower === band) same += count;
  }
  const share = Math.round(((below + same / 2) / stats.tests) * 100);
  return Math.min(99, Math.max(1, share));
}

/** "Average level: 1340 · can you beat it?" style comparison for a result. */
export function versusAverage(rating: number, stats: CommunityStats): { diff: number; beats: boolean } {
  const diff = rating - stats.average;
  return { diff, beats: diff > 0 };
}
