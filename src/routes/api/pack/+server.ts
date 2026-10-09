// GET  /api/pack → { pack: TrainingPack | null }   the signed-in user's newest pack
// POST /api/pack { platform?, username?, speeds, weakness, drills } → { pack }
//
// The browser builds the drills (the game scan needs its engine); the server
// checks their shape, trims a free account's pack to FREE_PACK_SIZE, and
// stores them with a one-week expiry.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { latestPack, packsDb, PACK_COLUMNS, toPack } from '$lib/server/packs';
import { validatePackDrills } from '$lib/pack/validate';
import { FREE_PACK_SIZE, PACK_DAYS } from '$lib/pack/types';
import { getEffectiveTier } from '$lib/server/quotas';
import { asEndgameCategory } from '$lib/endgame/categories';
import { asPackSpeeds, USERNAME_RE } from '$lib/import';

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  return json({ pack: await latestPack(user.id) });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  if (!checkRateLimit(`pack:${user.id}`, 10, 60 * 60 * 1000)) throw error(429, 'Too many new packs — try again later.');

  const body = await request.json().catch(() => null);
  const valid = validatePackDrills(body?.drills);
  if (!valid) throw error(400, 'invalid drills');
  // The client builds a free-sized pack already; this keeps a stale or
  // modified client from storing a full one.
  const drills = (await getEffectiveTier(user.id)) === 'premium' ? valid : valid.slice(0, FREE_PACK_SIZE);
  const weakness = asEndgameCategory(body?.weakness);
  if (!weakness) throw error(400, 'invalid weakness');
  const platform = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  const username = typeof body?.username === 'string' && USERNAME_RE.test(body.username) ? body.username : null;

  const now = new Date();
  const { data, error: insertErr } = await packsDb
    .from('training_packs')
    .insert({
      user_id: user.id,
      created_at: now.toISOString(),
      expires_at: new Date(now.getTime() + PACK_DAYS * 86_400_000).toISOString(),
      platform: username ? platform : null,
      username,
      speeds: asPackSpeeds(body?.speeds),
      weakness,
      drills,
    })
    .select(PACK_COLUMNS)
    .single();
  if (insertErr) throw error(500, `pack write: ${insertErr.message}`);
  return json({ pack: toPack(data) });
};
