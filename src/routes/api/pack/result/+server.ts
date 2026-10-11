// POST /api/pack/result { packId, drillId, correct } → { results }
//
// Records an attempt at one drill in the pack. A rematch (a position from
// the player's own game) can be replayed until it is won back; every other
// drill keeps its first result. See mergeResult.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { packsDb } from '$lib/server/packs';
import { isRematch, mergeResult } from '$lib/pack/build';

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const { packId, drillId, correct } = body ?? {};
  if (typeof packId !== 'string' || typeof drillId !== 'string' || typeof correct !== 'boolean') {
    throw error(400, 'packId, drillId and correct required');
  }

  const { data: row, error: readErr } = await packsDb
    .from('training_packs')
    .select('drills, results')
    .eq('id', packId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (readErr) throw error(500, `pack read: ${readErr.message}`);
  if (!row) throw error(404, 'pack not found');
  const drill = Array.isArray(row.drills) ? row.drills.find((d: any) => d?.id === drillId) : null;
  if (!drill?.meta) throw error(404, 'drill not in pack');

  const results = { ...(row.results ?? {}) };
  const merged = mergeResult(results[drillId], correct, isRematch(drill));
  if (merged === results[drillId]) return json({ results });
  results[drillId] = merged;

  const { error: upErr } = await packsDb
    .from('training_packs')
    .update({ results })
    .eq('id', packId)
    .eq('user_id', user.id);
  if (upErr) throw error(500, `pack write: ${upErr.message}`);
  return json({ results });
};
