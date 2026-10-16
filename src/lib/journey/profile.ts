import { LEVELS, type LevelId } from '$lib/levels';
import type { RatingSource, RatingType } from './startLevel';

/**
 * Where a player starts and what they're working on. The rating is only a
 * hint for the starting point; nothing here is a level or an achievement.
 */
export interface PlacementSummary {
  levels: { level: LevelId; passed: number; total: number }[];
  recommended: LevelId;
  at: string;
}

export interface JourneyProfile {
  ratingValue: number | null;
  ratingSource: RatingSource | null;
  ratingType: RatingType | null;
  startLevel: LevelId | null;
  focusLevel: LevelId | null;
  placement: PlacementSummary | null;
  onboardedAt: string | null;
}

export const EMPTY_JOURNEY_PROFILE: JourneyProfile = {
  ratingValue: null, ratingSource: null, ratingType: null,
  startLevel: null, focusLevel: null, placement: null, onboardedAt: null,
};

const SOURCES = new Set<RatingSource>(['chesscom', 'lichess', 'fide', 'unknown']);
const TYPES = new Set<RatingType>(['rapid', 'blitz', 'classical', 'bullet', 'unknown']);
const isLevel = (value: unknown): value is LevelId => LEVELS.some((level) => level.id === value);
const isIso = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value)) && value.length <= 40;

function parsePlacement(value: unknown): PlacementSummary | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (!isLevel(raw.recommended) || !isIso(raw.at) || !Array.isArray(raw.levels)) return null;
  const levels = raw.levels.slice(0, 6).flatMap((entry) => {
    const item = entry as Record<string, unknown>;
    const ok = isLevel(item?.level) && Number.isInteger(item.passed) && Number.isInteger(item.total)
      && (item.total as number) >= 0 && (item.total as number) <= 10 && (item.passed as number) >= 0 && (item.passed as number) <= (item.total as number);
    return ok ? [{ level: item.level as LevelId, passed: item.passed as number, total: item.total as number }] : [];
  });
  return { levels, recommended: raw.recommended, at: raw.at };
}

/**
 * Validate an untrusted partial profile (from the browser or storage).
 * Unknown or malformed fields are dropped; `null` clears a field.
 */
export function parseJourneyProfilePatch(value: unknown): Partial<JourneyProfile> {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const patch: Partial<JourneyProfile> = {};
  if ('ratingValue' in raw) {
    const n = raw.ratingValue;
    patch.ratingValue = typeof n === 'number' && Number.isInteger(n) && n >= 100 && n <= 3500 ? n : null;
  }
  if ('ratingSource' in raw) patch.ratingSource = SOURCES.has(raw.ratingSource as RatingSource) ? raw.ratingSource as RatingSource : null;
  if ('ratingType' in raw) patch.ratingType = TYPES.has(raw.ratingType as RatingType) ? raw.ratingType as RatingType : null;
  if ('startLevel' in raw) patch.startLevel = isLevel(raw.startLevel) ? raw.startLevel : null;
  if ('focusLevel' in raw) patch.focusLevel = isLevel(raw.focusLevel) ? raw.focusLevel : null;
  if ('placement' in raw) patch.placement = parsePlacement(raw.placement);
  if ('onboardedAt' in raw) patch.onboardedAt = isIso(raw.onboardedAt) ? raw.onboardedAt : null;
  return patch;
}

/**
 * Show first-time onboarding only to someone we know nothing about: never
 * onboarded, no starting level, and no lessons or exams to go on.
 */
export function needsOnboarding(profile: JourneyProfile, hasProgress: boolean): boolean {
  return !profile.onboardedAt && !profile.startLevel && !profile.focusLevel && !hasProgress;
}
