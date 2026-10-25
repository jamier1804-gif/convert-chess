// GET    /api/my-games → { games: MyGames | null, canScan }   linked account + positions
// POST   /api/my-games { platform, username, speeds, positions } → { games }
// DELETE /api/my-games → { ok }   forget the account and its positions
//
// The browser scans the games (the scan needs its engine); the server checks
// the positions' shape and stores them as a new report. Free accounts can
// refresh weekly; Premium browsers also rescan every AUTO_RESCAN_DAYS.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { latestMyGames, myGamesDb, MY_GAMES_COLUMNS, MY_GAMES_TABLE, toMyGames, withTrainingAccess } from '$lib/server/myGames';
import { validateGamePositions } from '$lib/myGames/validate';
import { pickWeakness } from '$lib/myGames/build';
import { dayKey, getEffectiveTier } from '$lib/server/quotas';
import { asPackSpeeds, USERNAME_RE } from '$lib/import';
import { FREE_RESCAN_DAYS } from '$lib/myGames/types';

const FREE_RESCAN_MS = FREE_RESCAN_DAYS * 86_400_000;

async function freeTrainingUsed(userId: string, premium: boolean): Promise<number> {
  if (premium) return 0;
  const { data, error: quotaError } = await myGamesDb.rpc('read_quota', {
    p_user_id: userId,
    p_period: dayKey(),
    p_endpoint: 'my_games_training',
  });
  if (quotaError) {
    console.warn('[my-games] quota read failed, showing full daily allowance:', quotaError.message);
    return 0;
  }
  return typeof data === 'number' ? Math.max(0, data) : 0;
}

function freeCanScan(scannedAt: string | undefined, now = Date.now()): boolean {
  return !scannedAt || now - Date.parse(scannedAt) >= FREE_RESCAN_MS;
}

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const stored = await latestMyGames(user.id);
  const premium = (await getEffectiveTier(user.id)) === 'premium';
  const games = stored ? withTrainingAccess(stored, premium, await freeTrainingUsed(user.id, premium)) : null;
  const canScan = premium || freeCanScan(stored?.scannedAt);
  const additionalCount = games ? Math.max(0, games.reportPositions.length - games.positions.length) : 0;
  return json({ games: games?.account ? games : null, canScan, premium, additionalCount });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const premium = (await getEffectiveTier(user.id)) === 'premium';
  const previous = await latestMyGames(user.id);
  if (!premium && !freeCanScan(previous?.scannedAt)) return json({ error: 'free_rescan_not_due' }, { status: 403 });
  if (!checkRateLimit(`my-games:${user.id}`, 10, 60 * 60 * 1000)) throw error(429, 'Too many scans — try again later.');

  const body = await request.json().catch(() => null);
  const submittedPositions = validateGamePositions(body?.positions);
  if (!submittedPositions) throw error(400, 'invalid positions');
  const platform = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  const username = typeof body?.username === 'string' && USERNAME_RE.test(body.username) ? body.username : null;
  const speeds = asPackSpeeds(body?.speeds);
  if (!platform || !username || !speeds.length) throw error(400, 'account required');

  const positions = submittedPositions;
  const now = new Date();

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
      report: positions,
      // `report` is always complete. `drills` is retained only for old code
      // and mirrors the immediately trainable Premium set.
      drills: premium ? positions : [],
      results,
    })
    .select(MY_GAMES_COLUMNS)
    .single();
  if (insertErr) {
    throw error(500, `my games write: ${insertErr.message}`);
  }
  const games = withTrainingAccess(toMyGames(data), premium, await freeTrainingUsed(user.id, premium), now);
  const additionalCount = Math.max(0, games.reportPositions.length - games.positions.length);
  return json({ games, canScan: premium, premium, additionalCount });
};

export const DELETE: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { error: delErr } = await myGamesDb
    .from(MY_GAMES_TABLE)
    .update({ platform: null, username: null, speeds: [], report: [], drills: [], results: {} })
    .eq('user_id', user.id);
  if (delErr) throw error(500, `my games delete: ${delErr.message}`);
  return json({ ok: true });
};
