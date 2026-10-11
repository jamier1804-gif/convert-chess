// POST /api/my-games/result { id, positionId, correct } → { results }
//
// Records a run's attempt at one position from the player's games. It can be
// played again until it's beaten, and stays beaten once it is.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { myGamesDb, MY_GAMES_TABLE } from '$lib/server/myGames';
import { mergeResult } from '$lib/myGames/build';

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const { id, positionId, correct } = body ?? {};
  if (typeof id !== 'string' || typeof positionId !== 'string' || typeof correct !== 'boolean') {
    throw error(400, 'id, positionId and correct required');
  }

  const { data: row, error: readErr } = await myGamesDb
    .from(MY_GAMES_TABLE)
    .select('drills, results')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (readErr) throw error(500, `my games read: ${readErr.message}`);
  if (!row) throw error(404, 'scan not found');
  if (!Array.isArray(row.drills) || !row.drills.some((d: any) => d?.id === positionId)) throw error(404, 'position not found');

  const results = { ...(row.results ?? {}) };
  const merged = mergeResult(results[positionId], correct);
  if (merged === results[positionId]) return json({ results });
  results[positionId] = merged;

  const { error: upErr } = await myGamesDb
    .from(MY_GAMES_TABLE)
    .update({ results })
    .eq('id', id)
    .eq('user_id', user.id);
  if (upErr) throw error(500, `my games write: ${upErr.message}`);
  return json({ results });
};
