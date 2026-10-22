import { describe, expect, it } from 'vitest';
import { isSoftDefence, softDefenceUcis } from './softDefence';

const listing = [
  { uci: 'a8b8', category: 'win', dtz: 20 },
  { uci: 'a8a7', category: 'win', dtz: 12 },
  { uci: 'a8b7', category: 'win', dtz: 10 },
  { uci: 'h8h1', category: 'win', dtz: 1 }, // hangs the rook
];

describe('softDefenceUcis', () => {
  it('keeps moves holding out at least half as long as the best, never a collapse', () => {
    expect(softDefenceUcis(listing)).toEqual(['a8b8', 'a8a7', 'a8b7']);
  });

  it('falls back to the best move alone when distances are unknown', () => {
    expect(softDefenceUcis([{ uci: 'a8b8', category: 'win', dtz: null }, { uci: 'a8a7', category: 'win', dtz: null }])).toEqual(['a8b8']);
  });

  it('never mixes in a move of a different result', () => {
    expect(softDefenceUcis([{ uci: 'a8b8', category: 'draw', dtz: 0 }, { uci: 'a8a7', category: 'win', dtz: 9 }])).toEqual(['a8b8']);
  });

  it('is empty without a listing', () => {
    expect(softDefenceUcis([])).toEqual([]);
  });
});

describe('isSoftDefence', () => {
  it('accepts an allowed move, with or without a promotion letter', () => {
    expect(isSoftDefence(listing, 'a8a7')).toBe(true);
    expect(isSoftDefence([{ uci: 'b2b1q', category: 'win', dtz: 5 }], 'b2b1')).toBe(true);
  });

  it('rejects a collapse', () => {
    expect(isSoftDefence(listing, 'h8h1')).toBe(false);
  });
});
