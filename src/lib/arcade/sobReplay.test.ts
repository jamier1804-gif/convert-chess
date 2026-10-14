import { describe, expect, it } from 'vitest';
import { buildReplaySequence, hasPromotionReadyPawn, promotionEpilogue } from './sobReplay';

describe('Safe or Blunder replay', () => {
  it('builds the saved line and keeps one FEN per move', () => {
    const replay = buildReplaySequence({
      fen: '8/8/8/8/7K/8/p7/6k1 w - - 0 1',
      proposed_move_uci: 'h4h3',
      proposed_move_san: 'Kh3',
      continuation_moves_uci: '["a2a1q"]',
    });

    expect(replay.moves.map((move) => move.uci)).toEqual(['h4h3', 'a2a1q']);
    expect(replay.fens).toHaveLength(replay.moves.length + 1);
    expect(replay.moves[1].san).toContain('=Q');
  });

  it('recognises a pawn waiting on the seventh rank', () => {
    expect(hasPromotionReadyPawn('8/8/8/8/7K/8/p7/6k1 w - - 0 1')).toBe(true);
    expect(hasPromotionReadyPawn('8/8/8/8/7K/p7/8/6k1 w - - 0 1')).toBe(false);
  });

  it('adds engine moves only when the short line reaches promotion', () => {
    const fen = '8/8/8/8/7K/8/p7/6k1 w - - 0 1';
    const epilogue = promotionEpilogue(fen, ['h4h3', 'a2a1q', 'h3g4']);
    expect(epilogue.moves.map((move) => move.uci)).toEqual(['h4h3', 'a2a1q']);
    expect(epilogue.fens).toHaveLength(3);
    expect(promotionEpilogue(fen, ['h4g4', 'g1f1']).moves).toEqual([]);
  });
});
