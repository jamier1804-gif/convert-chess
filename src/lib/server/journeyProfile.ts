import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { EMPTY_JOURNEY_PROFILE, parseJourneyProfilePatch, type JourneyProfile } from '$lib/journey/profile';
import { startLevelFromLegacyBand } from '$lib/journey/startLevel';

// The journey profile lives on profiles; only server endpoints write it.

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const COLUMNS = 'rating_value, rating_source, rating_type, journey_start_level, journey_focus_level, placement, journey_onboarded_at, rating_band, onboarding_completed_at';

interface ProfileRow {
  rating_value: number | null; rating_source: string | null; rating_type: string | null;
  journey_start_level: number | null; journey_focus_level: number | null; placement: unknown;
  journey_onboarded_at: string | null; rating_band: string | null; onboarding_completed_at: string | null;
}

/** Map a stored row, filling gaps from the older onboarding answers. */
export function profileFromRow(row: ProfileRow | null): JourneyProfile {
  if (!row) return { ...EMPTY_JOURNEY_PROFILE };
  const parsed = parseJourneyProfilePatch({
    ratingValue: row.rating_value, ratingSource: row.rating_source, ratingType: row.rating_type,
    startLevel: row.journey_start_level, focusLevel: row.journey_focus_level, placement: row.placement,
    onboardedAt: row.journey_onboarded_at,
  });
  return {
    ...EMPTY_JOURNEY_PROFILE,
    ...parsed,
    // Players who answered the old rating question already told us enough.
    startLevel: parsed.startLevel ?? startLevelFromLegacyBand(row.rating_band),
    onboardedAt: parsed.onboardedAt ?? row.onboarding_completed_at ?? null,
  };
}

export async function getJourneyProfile(userId: string): Promise<JourneyProfile> {
  const result = await db.from('profiles').select(COLUMNS).eq('user_id', userId).maybeSingle<ProfileRow>();
  if (result.error) throw new Error(result.error.message);
  return profileFromRow(result.data);
}

export async function saveJourneyProfile(userId: string, patch: Partial<JourneyProfile>): Promise<JourneyProfile> {
  const row: Record<string, unknown> = { user_id: userId };
  if ('ratingValue' in patch) row.rating_value = patch.ratingValue;
  if ('ratingSource' in patch) row.rating_source = patch.ratingSource;
  if ('ratingType' in patch) row.rating_type = patch.ratingType;
  if ('startLevel' in patch) row.journey_start_level = patch.startLevel;
  if ('focusLevel' in patch) row.journey_focus_level = patch.focusLevel;
  if ('placement' in patch) row.placement = patch.placement;
  if ('onboardedAt' in patch) row.journey_onboarded_at = patch.onboardedAt;
  const saved = await db.from('profiles').upsert(row, { onConflict: 'user_id' }).select(COLUMNS).single<ProfileRow>();
  if (saved.error) throw new Error(saved.error.message);
  return profileFromRow(saved.data);
}
