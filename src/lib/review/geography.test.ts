import { describe, expect, it } from 'vitest';
import { buildGeography, opponentOf, shadeFor } from './geography';
import type { GameSummary } from './insights';
import type { RawGame } from './types';

const game = (id: string, opponent: string, over: Partial<RawGame> = {}): RawGame => ({
  platform: 'chesscom', id, url: '', speed: 'rapid', rated: true, pgn: '', white: 'me', black: opponent,
  winner: null, playedAt: '2026-11-01T00:00:00Z', termination: 'checkmate', ...over,
});
const key = (name: string) => `chesscom:${name}`;
const noSummaries = new Map<string, GameSummary>();

describe('opponentOf', () => {
  it('is whichever side the player is not', () => {
    expect(opponentOf(game('1', 'anna'), 'me')).toBe('anna');
    expect(opponentOf(game('1', 'anna', { white: 'anna', black: 'me' }), 'me')).toBe('anna');
  });
});

describe('buildGeography', () => {
  it('counts games and results per country, most games first', () => {
    const games = [
      game('1', 'anna', { winner: 'white' }),
      game('2', 'anna', { winner: 'black' }),
      game('3', 'bob', { winner: null }),
      game('4', 'anna', { winner: null }),
    ];
    const countries = new Map([[key('anna'), 'CZ'], [key('bob'), 'NO']]);
    const { rows, located } = buildGeography(games, 'me', countries, noSummaries);
    expect(located).toBe(4);
    expect(rows[0]).toMatchObject({ code: 'CZ', games: 3, wins: 1, draws: 1, losses: 1 });
    expect(rows[1]).toMatchObject({ code: 'NO', games: 1, draws: 1 });
  });

  it('merges different opponents from the same country', () => {
    const countries = new Map([[key('anna'), 'CZ'], [key('petr'), 'CZ']]);
    const { rows } = buildGeography([game('1', 'anna'), game('2', 'petr')], 'me', countries, noSummaries);
    expect(rows).toHaveLength(1);
    expect(rows[0].games).toBe(2);
  });

  it('keeps "no country" apart from "not looked up yet"', () => {
    const countries = new Map<string, string | null>([[key('anna'), 'CZ'], [key('nobody'), null]]);
    const g = buildGeography([game('1', 'anna'), game('2', 'nobody'), game('3', 'later')], 'me', countries, noSummaries);
    expect(g).toMatchObject({ located: 1, unknown: 1, pending: 1 });
  });

  it('averages accuracy over only the games that have been analysed', () => {
    const perfect: GameSummary = { moves: [['best', 0, 'opening'], ['best', 0, 'middlegame']] };
    const countries = new Map([[key('anna'), 'CZ']]);
    const analysed = new Map([['chesscom:1', perfect]]);
    const { rows } = buildGeography([game('1', 'anna'), game('2', 'anna')], 'me', countries, analysed);
    expect(rows[0].accuracy).toBeGreaterThan(90);
  });

  it('has no accuracy until a game is analysed, rather than 0', () => {
    const { rows } = buildGeography([game('1', 'anna')], 'me', new Map([[key('anna'), 'CZ']]), noSummaries);
    expect(rows[0].accuracy).toBeNull();
  });

  it('is empty, not broken, with no games', () => {
    expect(buildGeography([], 'me', new Map(), noSummaries)).toEqual({ rows: [], located: 0, unknown: 0, pending: 0 });
  });

  it('keeps the platforms apart: a Lichess player is not a Chess.com player of the same name', () => {
    const lichessGame = game('1', 'anna', { platform: 'lichess' });
    const { pending } = buildGeography([lichessGame], 'me', new Map([[key('anna'), 'CZ']]), noSummaries);
    expect(pending).toBe(1);
  });
});

describe('shadeFor', () => {
  it('is 0 with no games and at most `levels`', () => {
    expect(shadeFor(0, 10)).toBe(0);
    expect(shadeFor(10, 10)).toBe(4);
    expect(shadeFor(50, 10)).toBe(4);
  });

  it('gives any country with a game a visible shade', () => {
    expect(shadeFor(1, 1000)).toBe(1);
  });

  it('rises with the number of games', () => {
    const shades = [1, 3, 6, 10].map((n) => shadeFor(n, 10));
    expect([...shades].sort((a, b) => a - b)).toEqual(shades);
  });
});
