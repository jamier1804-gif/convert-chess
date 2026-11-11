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

describe('analysedSummary and fillMissed', () => {
  it('hands back the position before each costly move, and fills in what it missed', async () => {
    const { analysedSummary, fillMissed } = await import('./precomputed');
    // White's second move drops from +25 to -300: a blunder from the position after 1...e5.
    const a = analysedSummary(game([{ eval: 20 }, { eval: 25 }, { eval: -300 }, { eval: -300 }]), 'w')!;
    expect(a.costly).toHaveLength(1);
    expect(a.costly[0].at).toBe(1);
    expect(a.costly[0].fen).toMatch(/ w /);
    const asked: string[] = [];
    const filled = await fillMissed(a.summary, a.costly, async (fen) => { asked.push(fen); return null; });
    expect(asked).toEqual([a.costly[0].fen]);
    // No better move found, but it came in the opening, so that is what it points at; the original summary was not touched.
    expect(filled.moves[1][3]).toBe('opening-principles');
    expect(a.summary.moves[1]).toHaveLength(3);
  });
});
