// POST /api/import/games { platform, username, speeds } → { gamesPulled, candidates }
//
// Pulls the player's recent games and returns the endgame portions of the
// ones they didn't win. Runs server-side because Lichess's export API needs a
// User-Agent browsers can't set. The engine scan happens in the browser.
//
// Open to signed-out visitors so they can see what the scan finds before
// creating an account; they're rate-limited by IP instead of user id.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { asPackSpeeds, importEndgameCandidates, USERNAME_RE } from '$lib/import';
import type { Platform } from '$lib/import/types';

// A scan per account per few minutes is plenty; this also keeps us well
// inside Lichess's and Chess.com's own limits.
const RATE_LIMIT = 6;
const RATE_WINDOW_MS = 10 * 60 * 1000;
// A hung Lichess stream would otherwise block the process-wide Lichess queue
// for every other caller behind it.
const IMPORT_TIMEOUT_MS = 20_000;

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const user = await getUserFromRequest(request);
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const platform: Platform = body?.platform === 'chesscom' ? 'chesscom' : 'lichess';
  const speeds = asPackSpeeds(body?.speeds);

  if (!USERNAME_RE.test(username)) return json({ error: 'bad_username' }, { status: 400 });
  if (!speeds.length) return json({ error: 'no_speeds' }, { status: 400 });
  const limitKey = user ? `import:${user.id}` : `import:ip:${getClientAddress()}`;
  if (!checkRateLimit(limitKey, RATE_LIMIT, RATE_WINDOW_MS)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }

  try {
    return json(await importEndgameCandidates(username, platform, speeds, AbortSignal.timeout(IMPORT_TIMEOUT_MS)));
  } catch (e: any) {
    const message: string = e?.message ?? 'Import failed';
    if (/chesscom_timeout|AbortError|TimeoutError|aborted/i.test(message) || e?.name === 'TimeoutError' || e?.name === 'AbortError') {
      return json({ error: 'fetch_failed' }, { status: 504 });
    }
    const code = /not found/i.test(message) ? 'user_not_found'
      : /rate limit/i.test(message) ? 'rate_limited'
      : 'fetch_failed';
    const status = code === 'user_not_found' ? 404 : code === 'rate_limited' ? 429 : 502;
    return json({ error: code }, { status });
  }
};
