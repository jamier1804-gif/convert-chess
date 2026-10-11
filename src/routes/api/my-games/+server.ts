// GET    /api/my-games → { games: MyGames | null, canScan }   linked account + positions
// POST   /api/my-games { platform, username, speeds, positions } → { games }
// DELETE /api/my-games → { ok }   forget the account and its positions
//   (the rows stay, emptied, so a free account can't disconnect to rescan)
//
// The browser scans the games (the scan needs its engine); the server checks
// the positions' shape and stores them as a new scan.
//
// Free accounts get their first scan. Premium accounts can rescan any time.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { latestMyGames, myGamesDb, MY_GAMES_COLUMNS, MY_GAMES_TABLE, toMyGames } from '$lib/server/myGames';
import { validateGamePositions } from '$lib/myGames/validate';
import { pickWeakness } from '$lib/myGames/build';
import { getEffectiveTier } from '$lib/server/quotas';
import { asPackSpeeds, USERNAME_RE } from '$lib/import';

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const games = await latestMyGames(user.id);
  const canScan = !games || (await getEffectiveTier(user.id)) === 'premium';
  return json({ games: games?.account ? games : null, canScan });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  if (!checkRateLimit(`my-games:${user.id}`, 10, 60 * 60 * 1000)) throw error(429, 'Too many scans — try again later.');

  const body = await request.json().catch(() => null);
  const positions = validateGamePositions(body?.positions);
  if (!positions) throw error(400, 'invalid positions');
  const platform = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  const username = typeof body?.username === 'string' && USERNAME_RE.test(body.username) ? body.username : null;
  const speeds = asPackSpeeds(body?.speeds);
  if (!platform || !username || !speeds.length) throw error(400, 'account required');

  const previous = await latestMyGames(user.id);
  if (previous && (await getEffectiveTier(user.id)) !== 'premium') {
    return json({ error: 'premium_required' }, { status: 403 });
  }

  // Results for positions carried over from the last scan come with them.
  const kept = new Set(positions.map((p) => p.id));
  const results = Object.fromEntries(Object.entries(previous?.results ?? {}).filter(([id]) => kept.has(id)));
  const now = new Date();
  const { data, error: insertErr } = await myGamesDb
    .from(MY_GAMES_TABLE)
    .insert({
      user_id: user.id,
      created_at: now.toISOString(),
      // Legacy columns from the focus page; nothing reads them now.
      expires_at: now.toISOString(),
      weakness: pickWeakness(positions.map((p) => p.meta.category)),
      platform,
      username,
      speeds,
      drills: positions,
      results,
    })
    .select(MY_GAMES_COLUMNS)
    .single();
  if (insertErr) throw error(500, `my games write: ${insertErr.message}`);
  return json({ games: toMyGames(data) });
};

export const DELETE: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { error: delErr } = await myGamesDb
    .from(MY_GAMES_TABLE)
    .update({ platform: null, username: null, speeds: [], drills: [], results: {} })
    .eq('user_id', user.id);
  if (delErr) throw error(500, `my games delete: ${delErr.message}`);
  return json({ ok: true });
};
