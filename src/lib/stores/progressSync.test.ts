import { describe, it, expect } from 'vitest';
import { mergeProgress } from './progressSync';

// mergeProgress is the correctness-critical piece: when a user signs in on a
// device that already has local progress, it must UNION local with the server
// blob (never lose progress from either side).
describe('mergeProgress — cross-device union', () => {
  it('unions completed-drill / login-date lists (no loss, no dupes)', () => {
    const local = { completedDrills: ['a', 'b'], loginDates: ['2026-06-01'] };
    const server = { completedDrills: ['b', 'c'], loginDates: ['2026-06-02'] };
    const m = mergeProgress(local, server);
    expect(m.completedDrills.sort()).toEqual(['a', 'b', 'c']);
    expect(m.loginDates.sort()).toEqual(['2026-06-01', '2026-06-02']);
  });

  it('takes the MAX for cumulative counters and bests', () => {
    const local = { countdownBests: { 'countdown-best-mixed--120': 18, 'countdown-best-x': 5 } };
    const server = { countdownBests: { 'countdown-best-mixed--120': 12, 'countdown-best-y': 9 } };
    const m = mergeProgress(local, server);
    expect(m.countdownBests).toEqual({
      'countdown-best-mixed--120': 18, // local higher wins
      'countdown-best-x': 5,
      'countdown-best-y': 9,
    });
  });

  it('merges nested stat blobs field-by-field (max), keeping both sides keys', () => {
    const local = { stats: { 'sob-stats': { totalPlayed: 50, totalCorrect: 40, patternStats: { fork: { correct: 3, total: 5 } } } } };
    const server = { stats: { 'sob-stats': { totalPlayed: 30, totalCorrect: 25, patternStats: { pin: { correct: 2, total: 2 } } } } };
    const m = mergeProgress(local, server);
    expect(m.stats['sob-stats'].totalPlayed).toBe(50);
    expect(m.stats['sob-stats'].totalCorrect).toBe(40);
    expect(m.stats['sob-stats'].patternStats).toEqual({
      fork: { correct: 3, total: 5 },
      pin: { correct: 2, total: 2 },
    });
  });

  it('falls back cleanly when one side is missing a key', () => {
    expect(mergeProgress({ completedDrills: ['a'] }, {}).completedDrills).toEqual(['a']);
    expect(mergeProgress({}, { completedDrills: ['b'] }).completedDrills).toEqual(['b']);
    expect(mergeProgress(undefined, { x: 1 })).toEqual({ x: 1 });
    expect(mergeProgress({ x: 1 }, null)).toEqual({ x: 1 });
  });

  it('empty local + populated server = full server (fresh device, returning user)', () => {
    const server = { completedDrills: ['a', 'b', 'c'], countdownBests: { 'countdown-best-x': 20 } };
    expect(mergeProgress({ completedDrills: [], countdownBests: {} }, server)).toEqual(server);
  });
});
