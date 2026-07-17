import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { verifyToken, VALID_COURSE_IDS, VALID_TIME_LIMITS } from '$lib/server/sessionToken';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Hard ceiling — impossible to reach legitimately even at 1 second per puzzle
const MAX_SCORE = 300;

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { username, avatarPiece, courseId, timeLimit, score, accuracy, avgTimeSecs, sessionToken } = await request.json();

  if (!username || !courseId || !timeLimit || typeof score !== 'number') {
    return json({ error: 'Invalid payload' }, { status: 400 });
  }

  if (!VALID_COURSE_IDS.has(courseId)) {
    return json({ error: 'Invalid courseId' }, { status: 400 });
  }

  if (!VALID_TIME_LIMITS.includes(timeLimit)) {
    return json({ error: 'Invalid timeLimit' }, { status: 400 });
  }

  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
    return json({ error: 'Score out of range' }, { status: 400 });
  }

  if (!sessionToken || !verifyToken(sessionToken, courseId, timeLimit, user.id)) {
    return json({ error: 'Invalid or expired session' }, { status: 403 });
  }

  const { error } = await supabase.from('countdown_scores').insert({
    user_id: user.id,
    username: username.slice(0, 32),
    avatar_piece: avatarPiece ?? '♟',
    course_id: courseId,
    time_limit: timeLimit,
    score,
    accuracy: typeof accuracy === 'number' ? accuracy : null,
    avg_time_secs: typeof avgTimeSecs === 'number' ? avgTimeSecs : null,
  });

  if (error) {
    console.error('Score insert error:', error);
    return json({ error: error.message }, { status: 500 });
  }

  return json({ ok: true });
}
