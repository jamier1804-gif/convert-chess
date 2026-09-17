import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { verifyArcadeToken, VALID_ARCADE_MODES, MODE_MAX_SCORE } from '$lib/server/arcadeToken';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { mode, username, avatarPiece, score, accuracy, bestCombo, sessionToken } = await request.json();

  if (!VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }
  if (!username || typeof score !== 'number') {
    return json({ error: 'Invalid payload' }, { status: 400 });
  }

  const max = MODE_MAX_SCORE[mode] ?? 100000;
  if (!Number.isInteger(score) || score < 0 || score > max) {
    return json({ error: 'Score out of range' }, { status: 400 });
  }

  if (!sessionToken || !verifyArcadeToken(sessionToken, mode, user.id)) {
    return json({ error: 'Invalid or expired session' }, { status: 403 });
  }

  const { error } = await supabase.from('arcade_scores').insert({
    user_id: user.id,
    mode,
    username: String(username).slice(0, 32),
    avatar_piece: avatarPiece ?? '♟',
    score,
    accuracy: typeof accuracy === 'number' ? Math.max(0, Math.min(100, Math.round(accuracy))) : null,
    best_combo: typeof bestCombo === 'number' ? Math.max(0, Math.round(bestCombo)) : null,
  });

  if (error) {
    console.error('Arcade score insert error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  return json({ ok: true });
};
