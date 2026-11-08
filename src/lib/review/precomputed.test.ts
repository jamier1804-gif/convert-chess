import { describe, expect, it } from 'vitest';
import { summaryFromAnalysis } from './precomputed';
import type { RawGame } from './types';

const game = (analysis: RawGame['analysis']): RawGame => ({
  platform: 'lichess', id: 'x', url: '', speed: 'blitz', rated: true, white: 'me', black: 'them',
  winner: 'white', playedAt: null, termination: 'checkmate', pgn: '1. e4 e5 2. Qh5 Nc6', analysis,
});

describe('summaryFromAnalysis', () => {
  it('grades only the asked-for side, from the supplied scores', () => {
    // White's 2nd move gives away a lot (+0.3 -> -3.0), Black's replies are fine.
    const s = summaryFromAnalysis(game([{ eval: 20 }, { eval: 25 }, { eval: -300 }, { eval: -300 }]), 'w')!;
    expect(s.moves).toHaveLength(2);
    expect(s.moves[0][0]).not.toBe('blunder');
    expect(s.moves[1][0]).toBe('blunder');
  });

  it('declines a game with missing or truncated scores', () => {
    expect(summaryFromAnalysis(game(undefined), 'w')).toBeNull();
    expect(summaryFromAnalysis(game([{ eval: 20 }]), 'w')).toBeNull();
  });
});
