// GET  /api/pack → { pack: TrainingPack | null, ledger: PointsLedger }   newest pack + lifetime points
// POST /api/pack { platform?, username?, speeds, weakness, drills } → { pack }
//
// The browser builds the drills (the game scan needs its engine); the server
// checks their shape and stores them with a three-day rescan timestamp.
//
// Free accounts get their first diagnosis. Premium accounts can rebuild it
// from their latest public games every three days.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { firstPackCreatedAt, latestPack, packsDb, PACK_COLUMNS, pointsLedger, toPack } from '$lib/server/packs';
import { validatePackDiagnosis, validatePackDrills } from '$lib/pack/validate';
import { FOCUS_REFRESH_DAYS } from '$lib/pack/types';
import { getEffectiveTier } from '$lib/server/quotas';
import { asEndgameCategory } from '$lib/endgame/categories';
import { asPackSpeeds, USERNAME_RE } from '$lib/import';

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const [pack, ledger] = await Promise.all([latestPack(user.id), pointsLedger(user.id)]);
  return json({ pack, ledger });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  if (!checkRateLimit(`pack:${user.id}`, 10, 60 * 60 * 1000)) throw error(429, 'Too many focus scans — try again later.');

  const body = await request.json().catch(() => null);
  const valid = validatePackDrills(body?.drills);
  if (!valid) throw error(400, 'invalid drills');
  const drills = valid;
  const weakness = asEndgameCategory(body?.weakness);
  if (!weakness) throw error(400, 'invalid weakness');
  const diagnosis = validatePackDiagnosis(body?.diagnosis);
  if (!diagnosis || diagnosis.category !== weakness) throw error(400, 'invalid diagnosis');
  const platform = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  const username = typeof body?.username === 'string' && USERNAME_RE.test(body.username) ? body.username : null;

  const now = new Date();
  let expiresAt = new Date(now.getTime() + FOCUS_REFRESH_DAYS * 86_400_000);
  if ((await getEffectiveTier(user.id)) !== 'premium') {
    const first = await firstPackCreatedAt(user.id);
    if (first) {
      const freeRefreshEnds = new Date(first.getTime() + FOCUS_REFRESH_DAYS * 86_400_000);
      if (freeRefreshEnds <= now) return json({ error: 'premium_required' }, { status: 403 });
      expiresAt = freeRefreshEnds;
    }
  }

  const { data, error: insertErr } = await packsDb
    .from('training_packs')
    .insert({
      user_id: user.id,
      created_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      platform: username ? platform : null,
      username,
      speeds: asPackSpeeds(body?.speeds),
      weakness,
      diagnosis,
      drills,
    })
    .select(PACK_COLUMNS)
    .single();
  if (insertErr) throw error(500, `pack write: ${insertErr.message}`);
  return json({ pack: toPack(data) });
};
