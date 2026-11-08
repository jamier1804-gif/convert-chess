import { describe, expect, it } from 'vitest';
import { buildRushQueue, secondsLeft } from './rush';
import type { TacticsPuzzle } from './pick';

const puzzle = (id: string, rating: number): TacticsPuzzle => ({ id, fen: '', moves: [], rating, note: '' });

describe('buildRushQueue', () => {
  it('lists a puzzle once even when it is in several pools', () => {
    const queue = buildRushQueue([[puzzle('a', 800), puzzle('b', 900)], [puzzle('a', 800)]], () => 0.5);
    expect(queue.map((p) => p.id).sort()).toEqual(['a', 'b']);
  });

  it('climbs from easy to hard', () => {
    const pool = [puzzle('hard', 1900), puzzle('easy', 650), puzzle('mid', 1200)];
    expect(buildRushQueue([pool], () => 0.5).map((p) => p.id)).toEqual(['easy', 'mid', 'hard']);
  });

  it('varies the order a little between runs, but never puts a hard puzzle first', () => {
    const pool = Array.from({ length: 40 }, (_, i) => puzzle(`p${i}`, 600 + i * 40));
    const a = buildRushQueue([pool], () => 0.05).map((p) => p.id);
    const b = buildRushQueue([pool], () => 0.95).map((p) => p.id);
    for (const queue of [a, b]) expect(Number(queue[0].slice(1))).toBeLessThan(8);
  });
});

describe('secondsLeft', () => {
  it('counts down, rounding up, and stops at zero', () => {
    expect(secondsLeft(10_000, 0)).toBe(10);
    expect(secondsLeft(10_000, 9_100)).toBe(1);
    expect(secondsLeft(10_000, 12_000)).toBe(0);
  });
});
