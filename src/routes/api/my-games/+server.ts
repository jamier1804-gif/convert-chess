// GET    /api/my-games → { games: MyGames | null, canScan }   linked account + positions
// POST   /api/my-games { platform, username, speeds, positions } → { games }
// DELETE /api/my-games → { ok }   forget the account and its positions
//
// The browser scans the games (the scan needs its engine); the server checks
// the positions' shape and stores them as a new scan. Premium only: Premium
// browsers also rescan on their own every AUTO_RESCAN_DAYS.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { latestMyGames, myGamesDb, MY_GAMES_COLUMNS, MY_GAMES_TABLE, toMyGames } from '$lib/server/myGames';
import { validateGamePositions } from '$lib/myGames/validate';
import { pickWeakness, selectFreeGameSample } from '$lib/myGames/build';
import { getEffectiveTier } from '$lib/server/quotas';
import { asPackSpeeds, USERNAME_RE } from '$lib/import';

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const games = await latestMyGames(user.id);
  const premium = (await getEffectiveTier(user.id)) === 'premium';
  const { data: profile } = await myGamesDb.from('profiles').select('free_my_games_scan_used_at, free_my_games_additional_count').eq('user_id', user.id).maybeSingle();
  const canScan = premium || !profile?.free_my_games_scan_used_at;
  return json({ games: games?.account ? games : null, canScan, premium, additionalCount: profile?.free_my_games_additional_count ?? 0 });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const premium = (await getEffectiveTier(user.id)) === 'premium';
  const { data: profile } = await myGamesDb.from('profiles').select('free_my_games_scan_used_at').eq('user_id', user.id).maybeSingle();
  if (!premium && profile?.free_my_games_scan_used_at) return json({ error: 'free_sample_used' }, { status: 403 });
  if (!checkRateLimit(`my-games:${user.id}`, 10, 60 * 60 * 1000)) throw error(429, 'Too many scans — try again later.');

  const body = await request.json().catch(() => null);
  const submittedPositions = validateGamePositions(body?.positions);
  if (!submittedPositions) throw error(400, 'invalid positions');
  const platform = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  const username = typeof body?.username === 'string' && USERNAME_RE.test(body.username) ? body.username : null;
  const speeds = asPackSpeeds(body?.speeds);
  if (!platform || !username || !speeds.length) throw error(400, 'account required');

  const previous = await latestMyGames(user.id);
  const sample = premium ? null : selectFreeGameSample(submittedPositions);
  const positions = premium ? submittedPositions : sample ? [sample] : [];
  const additionalCount = premium ? 0 : Math.max(0, submittedPositions.length - positions.length);
  const now = new Date();

  // Atomically claim the one Free sample before writing it. Existing users
  // take the conditional UPDATE path; users without a profile take INSERT.
  // A concurrent request can win only one of those operations.
  let freeClaimAt: string | null = null;
  if (!premium && sample) {
    freeClaimAt = now.toISOString();
    const claim = await myGamesDb.from('profiles')
      .update({ free_my_games_scan_used_at: freeClaimAt, free_my_games_additional_count: additionalCount })
      .eq('user_id', user.id)
      .is('free_my_games_scan_used_at', null)
      .select('user_id')
      .maybeSingle();
    if (claim.error) throw error(500, `free sample entitlement: ${claim.error.message}`);
    if (!claim.data) {
      const inserted = await myGamesDb.from('profiles').insert({
        user_id: user.id,
        free_my_games_scan_used_at: freeClaimAt,
        free_my_games_additional_count: additionalCount,
      });
      if (inserted.error?.code === '23505') return json({ error: 'free_sample_used' }, { status: 403 });
      if (inserted.error) throw error(500, `free sample entitlement: ${inserted.error.message}`);
    }
  }

  // Results for positions carried over from the last scan come with them.
  const kept = new Set(positions.map((p) => p.id));
  const results = Object.fromEntries(Object.entries(previous?.results ?? {}).filter(([id]) => kept.has(id)));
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
  if (insertErr) {
    // Give the entitlement back when storage fails. The timestamp predicate
    // prevents this request from clearing a later legitimate claim.
    if (freeClaimAt) {
      await myGamesDb.from('profiles')
        .update({ free_my_games_scan_used_at: null, free_my_games_additional_count: 0 })
        .eq('user_id', user.id)
        .eq('free_my_games_scan_used_at', freeClaimAt);
    }
    throw error(500, `my games write: ${insertErr.message}`);
  }
  return json({ games: toMyGames(data), canScan: premium || !sample, premium, additionalCount });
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
