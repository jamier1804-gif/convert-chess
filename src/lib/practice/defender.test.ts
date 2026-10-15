import { describe, expect, it } from 'vitest';
import { chooseDefenderMove, type DefenderCandidate } from './defender';

const move = (overrides: Partial<DefenderCandidate>): DefenderCandidate => ({
  uci: 'a1a2', category: 'win', dtz: 30, givesCheck: false, ...overrides,
});

describe('chooseDefenderMove', () => {
  it('takes a draw instead of accepting a loss', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', category: 'win' }),
      move({ uci: 'a1b1', category: 'draw' }),
    ], { consecutiveChecks: 0, random: () => 0 });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('keeps losing moves within ten plies of the longest DTZ', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', dtz: 40 }),
      move({ uci: 'a1b1', dtz: 31, capture: true }),
      move({ uci: 'a1c1', dtz: 29, capture: true }),
    ], { consecutiveChecks: 0, random: () => 0 });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('prefers a non-check after three consecutive checks', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a8', givesCheck: true, capture: true, dtz: 50 }),
      move({ uci: 'a1b1', givesCheck: false, dtz: 20 }),
    ], { consecutiveChecks: 3, random: () => 0 });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('uses the injected random source to vary equal choices', () => {
    const candidates = [move({ uci: 'a1a2' }), move({ uci: 'a1b1' })];
    const values = [0.1, 0.9];
    const chosen = chooseDefenderMove(candidates, {
      consecutiveChecks: 0,
      random: () => values.shift() ?? 0,
    });
    expect(chosen?.uci).toBe('a1b1');
  });
});
