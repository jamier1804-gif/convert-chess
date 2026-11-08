// GET /api/review/countries?platform=lichess|chesscom&names=a,b,c → { countries: { a: "CZ", b: null } }
//
// Where the opponents in a list of games are from, so their flags can appear
// once the list is on screen rather than holding it up. Chess.com has one
// country per player; Lichess only has one for players who set a flag, so
// null is common there. Public information, open to signed-out visitors and
// limited by IP.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkRateLimit } from '$lib/server/rateLimit';
import { opponentCountries } from '$lib/server/playerCountries';

const MAX_NAMES = 60;

export const GET: RequestHandler = async ({ url, getClientAddress }) => {
  const platform = url.searchParams.get('platform') === 'chesscom' ? 'chesscom' : 'lichess';
  const names = [...new Set((url.searchParams.get('names') ?? '').split(',').map((n) => n.trim().toLowerCase()).filter(Boolean))];
  if (!names.length || names.length > MAX_NAMES) return json({ error: 'bad_names' }, { status: 400 });
  if (!checkRateLimit(`review-countries:${getClientAddress()}`, 60, 10 * 60 * 1000)) return json({ error: 'rate_limited' }, { status: 429 });

  try {
    const countries = await opponentCountries(platform, names);
    return json({ countries: Object.fromEntries(countries) }, { headers: { 'cache-control': 'private, max-age=300' } });
  } catch (cause) {
    console.error('[review] countries failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'countries_unavailable' }, { status: 502 });
  }
};
