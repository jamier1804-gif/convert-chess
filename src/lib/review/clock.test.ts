import { describe, expect, it } from 'vitest';
import { clockWords, longestThinks, thinksIn } from './clock';
import type { RawGame } from './types';

// A 3+2 game. White (me) spends 2s, then 92s (3:00 → 1:30 after the +2), then 20s.
const PGN = `[TimeControl "180+2"]

1. e4 { [%clk 0:03:00] } 1... e5 { [%clk 0:03:01] } 2. Nf3 { [%clk 0:01:30] } 2... Nc6 { [%clk 0:02:55] } 3. Bb5 { [%clk 0:01:12] } *`;
const game = (pgn: string, id = 'g1'): RawGame =>
  ({ platform: 'chesscom', id, url: '', speed: 'blitz', rated: true, pgn, white: 'me', black: 'them', winner: null, playedAt: null, termination: 'resignation' }) as RawGame;

describe('where the clock goes', () => {
  it('works out how long each of the player\'s moves took, increment included', () => {
    const t = thinksIn(game(PGN), 'me');
    expect(t.map((m) => [m.san, m.seconds])).toEqual([['e4', 2], ['Nf3', 92], ['Bb5', 20]]);
    expect(t[1]).toMatchObject({ ply: 3, left: 90, base: 180 });
  });

  it('picks the longest think from each game, longest first', () => {
    const other = PGN.replace('0:01:30', '0:02:50').replace('0:01:12', '0:00:40');
    const top = longestThinks([game(PGN, 'a'), game(other, 'b')], 'me');
    expect(top.map((m) => [m.game, m.san, m.seconds])).toEqual([['b', 'Bb5', 132], ['a', 'Nf3', 92]]);
  });

  it('has nothing to say about a game without clock times, or a daily game', () => {
    expect(thinksIn(game('1. e4 e5 *'), 'me')).toEqual([]);
    expect(thinksIn(game(PGN.replace('180+2', '1/259200')), 'me')).toEqual([]);
  });

  it('writes times the way a clock shows them', () => {
    expect(clockWords(100)).toBe('1:40');
    expect(clockWords(45)).toBe('45s');
  });
});
