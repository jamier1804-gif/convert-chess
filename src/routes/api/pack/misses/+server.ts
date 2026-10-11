// GET /api/pack/misses → { misses: SiteMiss[] }
//
// Drills the user got wrong in the modes over the last 30 days, newest first,
// leaving out any they've since got right. Only modes whose positions can be
// rebuilt from their content id (see loadDrillsByContent).

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { packsDb } from '$lib/server/packs';
import { asEndgameCategory } from '$lib/endgame/categories';
import type { SiteMiss } from '$lib/pack/types';

const GAME_KEYS = ['safe-or-blunder', 'countdown', 'convert-it', 'hold-the-draw'];
const LOOKBACK_DAYS = 30;
const MAX_MISSES = 20;

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const since = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000).toISOString();
  const { data, error: readErr } = await packsDb
    .from('skill_attempts')
    .select('game_key, content_id, correct, category, occurred_at')
    .eq('user_id', user.id)
    .in('game_key', GAME_KEYS)
    .gte('occurred_at', since)
    .order('occurred_at', { ascending: false })
    .limit(500);
  if (readErr) throw error(500, `attempts read: ${readErr.message}`);

  // Newest attempt per position decides: only still-missed ones count.
  const seen = new Set<string>();
  const misses: SiteMiss[] = [];
  for (const row of data ?? []) {
    const key = `${row.game_key}:${row.content_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (row.correct) continue;
    misses.push({
      gameKey: row.game_key,
      contentId: String(row.content_id),
      category: asEndgameCategory(row.category),
      missedAt: typeof row.occurred_at === 'string' ? row.occurred_at : null,
    });
    if (misses.length >= MAX_MISSES) break;
  }
  return json({ misses });
};
