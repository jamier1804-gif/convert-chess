// POST /api/pack/rematches { packId, drills } → { pack, added }
//
// Adds rematches found in games played since the focus was built, so a slip
// from today's game is ready to win back without waiting for the next full
// rescan. The browser finds them (the scan needs its engine); the server
// checks their shape and appends the ones the focus doesn't already hold.
//
// Premium, like the full rescan it shortcuts.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { getEffectiveTier } from '$lib/server/quotas';
import { packsDb, PACK_COLUMNS, toPack } from '$lib/server/packs';
import { isRematch } from '$lib/pack/build';
import { validatePackDrills } from '$lib/pack/validate';
import { REMATCH_SLOTS } from '$lib/pack/types';

/** Most drills one focus may grow to by topping up between rescans. */
const MAX_FOCUS_DRILLS = 30;

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  if (!checkRateLimit(`rematches:${user.id}`, 12, 60 * 60 * 1000)) throw error(429, 'Too many checks — try again later.');
  if ((await getEffectiveTier(user.id)) !== 'premium') return json({ error: 'premium_required' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const packId = body?.packId;
  if (typeof packId !== 'string') throw error(400, 'packId required');
  const incoming = validatePackDrills(body?.drills, REMATCH_SLOTS);
  if (!incoming || !incoming.every(isRematch)) throw error(400, 'invalid drills');

  const { data: row, error: readErr } = await packsDb
    .from('training_packs')
    .select('drills')
    .eq('id', packId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (readErr) throw error(500, `pack read: ${readErr.message}`);
  if (!row) throw error(404, 'pack not found');

  const existing = Array.isArray(row.drills) ? row.drills : [];
  const have = new Set(existing.map((d: any) => d?.id));
  const room = Math.max(0, MAX_FOCUS_DRILLS - existing.length);
  const added = incoming.filter((d) => !have.has(d.id)).slice(0, room);
  if (!added.length) return json({ pack: null, added: [] });

  // Newest slips go first: they're the ones the player still remembers.
  const { data, error: upErr } = await packsDb
    .from('training_packs')
    .update({ drills: [...added, ...existing] })
    .eq('id', packId)
    .eq('user_id', user.id)
    .select(PACK_COLUMNS)
    .single();
  if (upErr) throw error(500, `pack write: ${upErr.message}`);
  return json({ pack: toPack(data), added });
};
