// GET /api/review/games?platform=lichess|chesscom&username=… → { games }
//
// The player's most recent games, newest first, with the PGN so the browser
// can grade them itself. Server-side because Lichess' export endpoint needs a
// User-Agent browsers can't set. Open to signed-out visitors, limited by IP.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkRateLimit } from '$lib/server/rateLimit';
import { fetchLichessGames } from '$lib/review/lichess';
import { fetchChesscomGames } from '$lib/review/chesscom';
import type { Speed } from '$lib/review/types';

const USERNAME_RE = /^[A-Za-z0-9_-]{2,30}$/;
const ALL_SPEEDS: Speed[] = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence'];
const DEFAULT_COUNT = 20;
const MAX_COUNT = 60;

export const GET: RequestHandler = async ({ url, getClientAddress }) => {
  const username = (url.searchParams.get('username') ?? '').trim();
  const platform = url.searchParams.get('platform') === 'chesscom' ? 'chesscom' : 'lichess';
  if (!USERNAME_RE.test(username)) return json({ error: 'bad_username' }, { status: 400 });
  const asked = Number(url.searchParams.get('count'));
  const count = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_COUNT) : DEFAULT_COUNT;
  if (!checkRateLimit(`review-games:${getClientAddress()}`, 12, 10 * 60 * 1000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }

  try {
    const opts = { max: count, speeds: ALL_SPEEDS, ratedOnly: false };
    const games = platform === 'chesscom'
      ? await fetchChesscomGames(username, { ...opts, maxArchives: 6 })
      : await fetchLichessGames(username, opts);
    return json({ games: games.slice(0, count) });
  } catch (e: any) {
    const message: string = e?.message ?? '';
    const code = /not found/i.test(message) ? 'user_not_found'
      : /rate limit/i.test(message) ? 'rate_limited'
      : 'fetch_failed';
    const status = code === 'user_not_found' ? 404 : code === 'rate_limited' ? 429 : 502;
    return json({ error: code }, { status });
  }
};
