import { createClient } from '@supabase/supabase-js';
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const RATINGS = new Set(['under_1000', '1000_1399', '1400_1799', '1800_2199', '2200_plus', 'unknown']);
const FOCUSES = new Set(['pawn', 'rook', 'minor', 'queen', 'converting', 'holding', 'unknown']);

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { data, error: readError } = await db.from('profiles')
    .select('rating_band, training_focus, onboarding_completed_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (readError) throw error(500, `onboarding read: ${readError.message}`);
  return json(data ?? null);
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const ratingBand = RATINGS.has(body?.ratingBand) ? body.ratingBand : null;
  const focuses = Array.isArray(body?.focuses)
    ? [...new Set(body.focuses.filter((value: unknown) => FOCUSES.has(value as string)))].slice(0, 7)
    : [];
  if (!ratingBand || focuses.length === 0) throw error(400, 'rating and training focus required');

  const { error: upsertError } = await db.from('profiles').upsert({
    user_id: user.id,
    rating_band: ratingBand,
    training_focus: focuses,
    onboarding_completed_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (upsertError) throw error(500, `onboarding save: ${upsertError.message}`);
  return json({ ok: true });
};
