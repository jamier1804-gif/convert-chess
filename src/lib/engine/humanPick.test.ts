import { describe, expect, it } from 'vitest';
import { pickHumanMove } from './humanPick';

const at = (value: number) => () => value;

describe('pickHumanMove', () => {
  it('only ever returns one of the given moves', () => {
    const probs = new Map([['a1a2', 0.2], ['h1h8', 0.9]]);
    for (const r of [0, 0.3, 0.99]) expect(['a1a2', 'b1b2']).toContain(pickHumanMove(['a1a2', 'b1b2'], probs, at(r)));
  });

  it('follows the probabilities', () => {
    const probs = new Map([['a1a2', 0.75], ['b1b2', 0.25]]);
    expect(pickHumanMove(['a1a2', 'b1b2'], probs, at(0.5))).toBe('a1a2');
    expect(pickHumanMove(['a1a2', 'b1b2'], probs, at(0.9))).toBe('b1b2');
  });

  it('never samples a move far less likely than the best', () => {
    const probs = new Map([['a1a2', 0.95], ['b1b2', 0.05]]);
    expect(pickHumanMove(['a1a2', 'b1b2'], probs, at(0.999))).toBe('a1a2');
  });

  it('falls back to a uniform pick without probabilities', () => {
    expect(pickHumanMove(['a1a2', 'b1b2'], null, at(0.6))).toBe('b1b2');
    expect(pickHumanMove(['a1a2', 'b1b2'], new Map(), at(0))).toBe('a1a2');
    expect(pickHumanMove([], null)).toBeNull();
  });
});
