import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { safePublicProfileName, validateProfileName } from '$lib/profile/namePolicy';

// Service role: RLS is bypassed, so we MUST scope every query by the
// authenticated user's id (from the verified JWT), never from the body.
const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);

  const { data, error } = await supabase
    .from('profiles')
    .select('username, avatar_piece, custom_avatar_url, member_since, player_rating, leaderboard_opt_in')
    .eq('user_id', user.id)
    .single();

  // PGRST116 = row not found — that's fine for a first visit
  if (error && error.code !== 'PGRST116') {
    return json({ error: error.message }, { status: 500 });
  }

  return json(data ? { ...data, username: safePublicProfileName(data.username) } : null);
}

export const PUT: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { username, avatarPiece, customAvatarUrl, memberSince, playerRating, leaderboardOptIn } =
    await request.json();
  const checkedName = validateProfileName(username ?? 'Chess Player');
  if (!checkedName.ok) return json({ error: checkedName.error }, { status: 400 });

  const { error } = await supabase.from('profiles').upsert(
    {
      user_id: user.id,
      username: checkedName.value,
      avatar_piece: avatarPiece ?? '♚',
      custom_avatar_url: customAvatarUrl ?? null,
      member_since: memberSince ?? null,
      player_rating: playerRating ?? 800,
      leaderboard_opt_in: leaderboardOptIn === true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    console.error('Profile upsert error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  return json({ ok: true });
}
