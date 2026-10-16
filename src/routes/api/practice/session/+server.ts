import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota } from '$lib/server/quotas';
import { approvedPositions } from '$lib/server/practicePositions';
import { isPracticeThemeId, PRACTICE_SESSION_SIZE } from '$lib/practice/themes';

function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  if (!isPracticeThemeId(body?.theme)) return json({ error: 'invalid_theme' }, { status: 400 });
  const user = await getUserFromRequest(request);

  let rows;
  try {
    rows = await approvedPositions(body.theme);
  } catch (cause) {
    console.error('[practice] position load failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'positions_unavailable' }, { status: 503 });
  }
  if (rows.length < PRACTICE_SESSION_SIZE) return json({ error: 'not_enough_approved_positions' }, { status: 503 });
  // Only spend the daily run once a playable approved set exists.
  if (user) await enforceQuota({ userId: user.id, endpoint: 'practice_run', subKey: body.theme });

  return json({
    positions: shuffle(rows).slice(0, PRACTICE_SESSION_SIZE).map((row) => ({
      id: row.id,
      fen: row.fen,
      theme: row.theme,
      sideToPlay: row.side_to_play,
    })),
  }, { headers: { 'cache-control': 'no-store' } });
};
