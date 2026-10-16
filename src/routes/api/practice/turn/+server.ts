import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkRateLimit } from '$lib/server/rateLimit';
import { approvedPosition } from '$lib/server/practicePositions';
import { lookupPracticeTablebase, prefetchPracticeTablebase } from '$lib/server/practiceTablebase';
import { playTurn, TurnError } from '$lib/practice/turn';

// One step of a practice play-out: judge the learner's latest move against
// the tablebase and choose the computer's reply. The tablebase answers stay
// on the server, so the browser never sees which moves keep the result.
// A request with the learner to move just prefetches that position.

const LOOKAHEAD_CANDIDATES = 3;

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  if (!checkRateLimit(`practice-turn:${getClientAddress()}`, 400, 10 * 60_000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const moves: unknown = body?.moves;
  if (typeof body?.positionId !== 'string' || !Array.isArray(moves) || !moves.every((move) => typeof move === 'string')) {
    return json({ error: 'invalid_request' }, { status: 400 });
  }

  let position;
  try {
    position = await approvedPosition(body.positionId);
  } catch {
    return json({ error: 'positions_unavailable' }, { status: 503 });
  }
  if (!position) return json({ error: 'position_not_found' }, { status: 404 });

  try {
    const result = await playTurn({
      position: { fen: position.fen, sideToPlay: position.side_to_play, goal: position.expected_result },
      moves: moves as string[],
      lookup: lookupPracticeTablebase,
      prefetch: prefetchPracticeTablebase,
      lookaheadCandidates: LOOKAHEAD_CANDIDATES,
    });
    return json(result, { headers: { 'cache-control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof TurnError && cause.code === 'invalid_moves') {
      return json({ error: 'invalid_moves' }, { status: 400 });
    }
    console.warn('[practice] turn failed:', cause instanceof Error ? cause.message : cause);
    return json({ error: 'tablebase_unavailable' }, { status: 503 });
  }
};
