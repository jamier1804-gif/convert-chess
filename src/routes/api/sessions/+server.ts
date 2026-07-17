import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { makeToken, VALID_COURSE_IDS, VALID_TIME_LIMITS } from '$lib/server/sessionToken';
import { requireUser } from '$lib/server/auth';

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { courseId, timeLimit } = await request.json();

  if (!VALID_COURSE_IDS.has(courseId) || !VALID_TIME_LIMITS.includes(timeLimit)) {
    return json({ error: 'Invalid session parameters' }, { status: 400 });
  }

  return json({ token: makeToken(courseId, timeLimit, user.id) });
}
