import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Chess } from 'chess.js';
import { checkRateLimit } from '$lib/server/rateLimit';
import { humanMoveProbabilities, requestMaiaElo } from '$lib/server/maia';

// POST /api/engine/human-move  { fen, moves: string[] }
// For the arcade modes, whose computer side runs in the browser: how likely
// a human at the player's rating is to play each of `moves` (the moves the
// mode has already judged sound). The browser then picks among them; this
// never adds a move. `probabilities` is null when Maia isn't available, and
// the mode plays as it did without it.

// More than any legal position allows; the browser may send every legal move.
const MAX_MOVES = 256;

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
  if (!checkRateLimit(`human-move:${getClientAddress()}`, 600, 10 * 60_000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const fen = body?.fen;
  const moves: unknown = body?.moves;
  if (typeof fen !== 'string' || fen.length > 100 || !Array.isArray(moves) || moves.length > MAX_MOVES
    || !moves.every((move) => typeof move === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move))) {
    return json({ error: 'invalid_request' }, { status: 400 });
  }
  try {
    new Chess(fen);
  } catch {
    return json({ error: 'invalid_position' }, { status: 400 });
  }
  const all = await humanMoveProbabilities(fen, await requestMaiaElo(request, cookies)).catch(() => null);
  // A move sent without its promotion letter reads as the queen promotion.
  const probabilities = all
    ? Object.fromEntries((moves as string[]).map((uci) => [uci, all.get(uci) ?? all.get(`${uci}q`) ?? 0]))
    : null;
  return json({ probabilities }, { headers: { 'cache-control': 'no-store' } });
};
