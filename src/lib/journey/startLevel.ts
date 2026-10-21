import { LEVELS, topContentLevel, type LevelId } from '$lib/levels';

/**
 * Where a player should start the Endgame Journey, from the rating they
 * tell us. A rough heuristic, not an assessment: ratings from different
 * sites and time controls are not interchangeable, and nothing here grants
 * a level.
 */

export type RatingSource = 'chesscom' | 'lichess' | 'fide' | 'unknown';
export type RatingType = 'rapid' | 'blitz' | 'classical' | 'bullet' | 'unknown';

export const RATING_SOURCES: { id: RatingSource; label: string }[] = [
  { id: 'chesscom', label: 'Chess.com' },
  { id: 'lichess', label: 'Lichess' },
  { id: 'fide', label: 'FIDE / OTB' },
  { id: 'unknown', label: 'Not sure' },
];

/** Approximate bands offered in onboarding; `value` is what we store. */
export const RATING_BANDS: { label: string; value: number }[] = [
  { label: 'Under 1000', value: 900 },
  { label: '1000–1199', value: 1100 },
  { label: '1200–1399', value: 1300 },
  { label: '1400–1599', value: 1500 },
  { label: '1600–1799', value: 1700 },
  { label: '1800–1999', value: 1900 },
  { label: '2000+', value: 2100 },
];

/** Lowest rating that maps to each starting level. Ordered high to low. */
const START_THRESHOLDS: { from: number; level: LevelId }[] = [
  { from: 2000, level: 2000 },
  { from: 1800, level: 1800 },
  { from: 1600, level: 1600 },
  { from: 1400, level: 1400 },
  { from: 1200, level: 1200 },
  // 1000–1199 straddles two chapters; the upper half starts at 1200.
  { from: 1100, level: 1200 },
];

export function recommendedStartLevel(rating: number | null | undefined): LevelId {
  const top = topContentLevel().id;
  if (rating == null || !Number.isFinite(rating)) return LEVELS[0].id;
  const match = START_THRESHOLDS.find((threshold) => rating >= threshold.from);
  const level = match?.level ?? LEVELS[0].id;
  // Never start someone on a chapter that has no lessons yet.
  return level > top ? top : level;
}

/** Old onboarding stored a coarse band; map it to a start level. */
export function startLevelFromLegacyBand(band: string | null | undefined): LevelId | null {
  switch (band) {
    case 'under_1000': return recommendedStartLevel(900);
    case '1000_1399': return recommendedStartLevel(1200);
    case '1400_1799': return recommendedStartLevel(1400);
    case '1800_2199': return recommendedStartLevel(1800);
    case '2200_plus': return recommendedStartLevel(2200);
    default: return null;
  }
}
