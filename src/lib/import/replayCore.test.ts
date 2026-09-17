import { describe, it, expect } from 'vitest';
import { goalFor, playerOutcome, judgeReplay } from './replayCore';

describe('goalFor', () => {
  it('only a loss lowers the bar to a draw', () => {
    expect(goalFor('loss')).toBe('draw');
    expect(goalFor('draw')).toBe('win');
    expect(goalFor('win')).toBe('win');
  });
});

describe('playerOutcome', () => {
  it('reads a checkmate from the mated side', () => {
    // Fool's mate — White (to move) is mated.
    const mated = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    expect(playerOutcome(mated, 'white', null)).toBe('loss');
    expect(playerOutcome(mated, 'black', null)).toBe('win');
  });

  it('reads a stalemate as a draw regardless of eval', () => {
    const stale = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
    expect(playerOutcome(stale, 'black', null)).toBe('draw');
    expect(playerOutcome(stale, 'white', 900)).toBe('draw');
  });

  it('adjudicates an unfinished position on player-POV eval', () => {
    const eg = '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1'; // K+P vs K, not terminal
    expect(playerOutcome(eg, 'white', 220)).toBe('win');
    expect(playerOutcome(eg, 'black', 220)).toBe('loss'); // +2.2 for White = loss for Black
    expect(playerOutcome(eg, 'white', 40)).toBe('draw');
    expect(playerOutcome(eg, 'white', null)).toBe('draw'); // no engine → draw
  });
});

describe('judgeReplay', () => {
  it('beating a loss: draw or win is success, loss is not', () => {
    expect(judgeReplay('loss', 'win').success).toBe(true);
    expect(judgeReplay('loss', 'draw').success).toBe(true);
    expect(judgeReplay('loss', 'loss').success).toBe(false);
    expect(judgeReplay('loss', 'loss').unchanged).toBe(true);
  });

  it('beating a draw: only a win is success', () => {
    expect(judgeReplay('draw', 'win').success).toBe(true);
    expect(judgeReplay('draw', 'draw').success).toBe(false);
    expect(judgeReplay('draw', 'draw').unchanged).toBe(true);
    expect(judgeReplay('draw', 'loss').success).toBe(false);
    expect(judgeReplay('draw', 'loss').unchanged).toBe(false);
  });

  it('replaying a win: winning again is success (not a regression), anything less is not', () => {
    expect(judgeReplay('win', 'win').success).toBe(true);
    expect(judgeReplay('win', 'win').unchanged).toBe(true);
    expect(judgeReplay('win', 'draw').success).toBe(false);
    expect(judgeReplay('win', 'draw').unchanged).toBe(false);
    expect(judgeReplay('win', 'loss').success).toBe(false);
  });

  it('gives a headline for every branch', () => {
    for (const original of ['loss', 'draw', 'win'] as const) {
      for (const outcome of ['win', 'draw', 'loss'] as const) {
        expect(judgeReplay(original, outcome).headline.length).toBeGreaterThan(0);
      }
    }
  });
});
