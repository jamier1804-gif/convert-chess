import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Chess } from 'chess.js';
import { chooseDefenderMove } from '$lib/practice/defender';
import { lucenaPracticeEnabled } from '$lib/server/lucenaPractice';
import { lookupPracticeTablebase } from '$lib/server/practiceTablebase';
import { humanMoveProbabilities, requestMaiaElo } from '$lib/server/maia';

function attackerVerdict(category: string): 'win' | 'draw' | 'loss' | 'unknown' {
  if (category === 'loss') return 'win';
  if (category === 'win') return 'loss';
  if (category === 'draw' || category === 'cursed-win' || category === 'blessed-loss') return 'draw';
  return 'unknown';
}

function safeGame(fen: unknown): Chess | null {
  if (typeof fen !== 'string' || fen.length > 100) return null;
  try {
    const game = new Chess(fen);
    const pieces = game.board().flat().filter(Boolean).length;
    return pieces >= 2 && pieces <= 7 ? game : null;
  } catch {
    return null;
  }
}

export const POST: RequestHandler = async ({ request, cookies }) => {
  if (!lucenaPracticeEnabled()) return json({ error: 'not_found' }, { status: 404 });
  const body = await request.json().catch(() => null);
  const game = safeGame(body?.fen);
  if (!game) return json({ error: 'invalid_position' }, { status: 400 });

  try {
    const lookup = await lookupPracticeTablebase(game.fen());
    const candidates = lookup.moves.flatMap((move) => {
      const child = new Chess(game.fen());
      try {
        const played = child.move({
          from: move.uci.slice(0, 2),
          to: move.uci.slice(2, 4),
          promotion: move.uci[4],
        });
        if (!played) return [];
        return [{
          uci: move.uci,
          category: move.category,
          dtz: move.dtz,
          givesCheck: child.inCheck(),
          capture: !!played.captured,
        }];
      } catch {
        return [];
      }
    });
    const humanProbabilities = await humanMoveProbabilities(game.fen(), await requestMaiaElo(request, cookies)).catch(() => null);
    const choice = chooseDefenderMove(candidates, {
      consecutiveChecks: Number.isInteger(body?.consecutiveChecks)
        ? Math.max(0, Math.min(20, body.consecutiveChecks))
        : 0,
      humanProbabilities,
    });
    return json({
      attackerVerdict: attackerVerdict(lookup.category),
      move: choice?.uci ?? null,
      moveGivesCheck: choice?.givesCheck ?? false,
    }, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    console.warn('[lucena-practice] tablebase lookup failed:', error instanceof Error ? error.message : error);
    return json(
      { error: 'tablebase_unavailable', message: 'The defender could not check this position. Please try that move again.' },
      { status: 503 },
    );
  }
};
