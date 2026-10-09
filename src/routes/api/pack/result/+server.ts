// POST /api/pack/result { packId, drillId, correct } → { results }
//
// Records the first attempt at one drill in the pack. Later attempts at the
// same drill don't overwrite it.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { packsDb } from '$lib/server/packs';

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
  if (!Array.isArray(row.drills) || !row.drills.some((d: any) => d?.id === drillId)) throw error(404, 'drill not in pack');

  const results = { ...(row.results ?? {}) };
  if (results[drillId]) return json({ results });
  results[drillId] = { correct, at: new Date().toISOString() };

  const { error: upErr } = await packsDb
    .from('training_packs')
    .update({ results })
    .eq('id', packId)
    .eq('user_id', user.id);
  if (upErr) throw error(500, `pack write: ${upErr.message}`);
  return json({ results });
};
