// GET /api/review/games?platform=lichess|chesscom&username=… → { games, truncated }
//
// Either the newest `count` games, or with `range=3m|6m|1y` every game back to
// then (capped, see MAX_RANGE_GAMES). A range can be hundreds of games, and
// only the newest few get graded in the browser, so only those are sent with
// their moves; the rest carry results and dates alone, which is all the
// overview, months and geography need.
//
// The player's most recent games, newest first, with the PGN so the browser
// can grade them itself. Server-side because Lichess' export endpoint needs a
// User-Agent browsers can't set. Open to signed-out visitors, limited by IP.
//
// `speeds=bullet,blitz,rapid` keeps only those speeds (rapid takes classical
// with it); absent, every speed is included.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkRateLimit } from '$lib/server/rateLimit';
import { fetchLichessGames } from '$lib/review/lichess';
import { fetchChesscomGames } from '$lib/review/chesscom';
import type { RawGame, Speed } from '$lib/review/types';
import { GRADED_PER_RANGE, MAX_GRADED, MAX_RANGE_GAMES, isTimeRange, rangeById, rangeStart } from '$lib/review/range';

const USERNAME_RE = /^[A-Za-z0-9_-]{2,30}$/;
const ALL_SPEEDS: Speed[] = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence'];
const DEFAULT_COUNT = 20;
const MAX_COUNT = 60;
const SPEED_CHOICES: Record<string, Speed[]> = { bullet: ['bullet'], blitz: ['blitz'], rapid: ['rapid', 'classical'] };

/** The speeds asked for, or every speed when none (or none recognised) are. */
function speedsOf(param: string | null): Speed[] {
  const picked = (param ?? '').split(',').flatMap((s) => SPEED_CHOICES[s.trim()] ?? []);
  return picked.length ? picked : ALL_SPEEDS;
}

export const GET: RequestHandler = async ({ url, getClientAddress }) => {
  const username = (url.searchParams.get('username') ?? '').trim();
  const platform = url.searchParams.get('platform') === 'chesscom' ? 'chesscom' : 'lichess';
  if (!USERNAME_RE.test(username)) return json({ error: 'bad_username' }, { status: 400 });
  const asked = Number(url.searchParams.get('count'));
  const count = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_COUNT) : DEFAULT_COUNT;
  const speeds = speedsOf(url.searchParams.get('speeds'));
  const rangeAsked = url.searchParams.get('range');
  const range = rangeAsked === null ? null : rangeById(rangeAsked);
  if (rangeAsked !== null && !(range && isTimeRange(range))) return json({ error: 'bad_range' }, { status: 400 });
  // A range pulls far more than a count, so it has its own, smaller allowance.
  const allowed = range
    ? checkRateLimit(`review-games-range:${getClientAddress()}`, 6, 10 * 60 * 1000)
    : checkRateLimit(`review-games:${getClientAddress()}`, 30, 10 * 60 * 1000);
  if (!allowed) return json({ error: 'rate_limited' }, { status: 429 });

  try {
    if (range) {
      const cap = MAX_RANGE_GAMES[platform];
      const opts = { max: cap, since: rangeStart(range), speeds, ratedOnly: false };
      const games = platform === 'chesscom'
        ? await fetchChesscomGames(username, { ...opts, maxArchives: 14 })
        : await fetchLichessGames(username, opts);
      // Absent means the default; Number(null) would read as 0 and send nothing to grade.
      const askedGraded = url.searchParams.has('graded') ? Number(url.searchParams.get('graded')) : NaN;
      const graded = Number.isInteger(askedGraded) && askedGraded >= 0 ? Math.min(askedGraded, MAX_GRADED) : GRADED_PER_RANGE;
      return json({ games: games.map((g, i) => (i < graded ? g : withoutMoves(g))), truncated: games.length >= cap });
    }

    const opts = { max: count, speeds, ratedOnly: false };
    const games = platform === 'chesscom'
      ? await fetchChesscomGames(username, { ...opts, maxArchives: 6 })
      : await fetchLichessGames(username, opts);
    return json({ games: games.slice(0, count), truncated: false });
  } catch (e: any) {
    const message: string = e?.message ?? '';
    const code = /not found/i.test(message) ? 'user_not_found'
      : /rate limit/i.test(message) ? 'rate_limited'
      : 'fetch_failed';
    const status = code === 'user_not_found' ? 404 : code === 'rate_limited' ? 429 : 502;
    return json({ error: code }, { status });
  }
};

/** A game kept for its result and date only: the moves, and Lichess' engine scores, are what make a game heavy. */
function withoutMoves(game: RawGame): RawGame {
  return { ...game, pgn: '', analysis: undefined, bookPlies: undefined };
}
