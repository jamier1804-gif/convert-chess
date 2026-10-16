import { describe, expect, it } from 'vitest';
import { finalPlayerClock, isTimeScramble, parseClocks, playerRating } from './signals';
import type { RawGame } from '$lib/import/types';

const pgn = (moves: string, headers = '') => `[Event "Rated"]\n${headers}\n\n${moves}`;
const game = (overrides: Partial<RawGame>): RawGame => ({
  platform: 'lichess', id: 'x', url: 'u', speed: 'blitz', rated: true, pgn: pgn('1. e4 e5'),
  white: 'hikaru', black: 'someone', winner: null, playedAt: '2026-10-01T00:00:00Z', ...overrides,
});

describe('clocks', () => {
  const moves = '1. e4 { [%clk 0:03:00] } 1... e5 { [%clk 0:02:58] } 2. Nf3 { [%clk 0:00:12.5] } 2... Nc6 { [%clk 0:02:40] } 1/2-1/2';

  it('parses every half-move clock', () => {
    expect(parseClocks(pgn(moves))).toEqual([180, 178, 12.5, 160]);
    expect(parseClocks(pgn('1. e4 e5'))).toBeNull();
  });

  it('finds each player’s final clock', () => {
    expect(finalPlayerClock(pgn(moves), 'white')).toBe(12.5);
    expect(finalPlayerClock(pgn(moves), 'black')).toBe(160);
  });

  it('treats bullet and low-clock finishes as time scrambles', () => {
    expect(isTimeScramble({ pgn: pgn(moves), speed: 'blitz' }, 'white')).toBe(true);
    expect(isTimeScramble({ pgn: pgn(moves), speed: 'blitz' }, 'black')).toBe(false);
    expect(isTimeScramble({ pgn: pgn('1. e4 e5'), speed: 'bullet' }, 'black')).toBe(true);
    expect(isTimeScramble({ pgn: pgn('1. e4 e5'), speed: 'rapid' }, 'black')).toBe(false);
  });
});

describe('playerRating', () => {
  it('reads the player’s own Elo header, preferring slower speeds they play often', () => {
    const games = [
      ...Array.from({ length: 6 }, (_, i) => game({ speed: 'bullet', pgn: pgn('', `[WhiteElo "3300"]`), playedAt: `2026-10-0${i + 1}T00:00:00Z` })),
      ...Array.from({ length: 5 }, (_, i) => game({ speed: 'blitz', pgn: pgn('', `[WhiteElo "${3200 + i}"]`), playedAt: `2026-09-0${i + 1}T00:00:00Z` })),
    ];
    expect(playerRating(games, 'Hikaru')).toEqual({ rating: 3204, speed: 'blitz' });
  });

  it('reads the black side’s rating when the player had black', () => {
    expect(playerRating([game({ white: 'a', black: 'me', pgn: pgn('', '[WhiteElo "2000"]\n[BlackElo "1500"]') })], 'me'))
      .toEqual({ rating: 1500, speed: 'blitz' });
  });

  it('is null without ratings', () => {
    expect(playerRating([game({})], 'hikaru')).toBeNull();
  });
});
