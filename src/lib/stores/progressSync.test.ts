import { describe, it, expect } from 'vitest';
import { mergeProgress, mergeModeHistory, mergeRepairPlans } from './progressSync';

// mergeProgress is the correctness-critical piece: when a user signs in on a
// device that already has local progress, it must UNION local with the server
// blob (never lose progress from either side).
describe('mergeProgress — cross-device union', () => {
  it('unions login-date lists (no loss, no dupes)', () => {
    const local = { loginDates: ['2026-06-01', '2026-06-02'] };
    const server = { loginDates: ['2026-06-02', '2026-06-03'] };
    const m = mergeProgress(local, server);
    expect(m.loginDates.sort()).toEqual(['2026-06-01', '2026-06-02', '2026-06-03']);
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
    expect(mergeProgress({ loginDates: ['a'] }, {}).loginDates).toEqual(['a']);
    expect(mergeProgress({}, { loginDates: ['b'] }).loginDates).toEqual(['b']);
    expect(mergeProgress(undefined, { x: 1 })).toEqual({ x: 1 });
    expect(mergeProgress({ x: 1 }, null)).toEqual({ x: 1 });
  });

  it('empty local + populated server = full server (fresh device, returning user)', () => {
    const server = { loginDates: ['a', 'b', 'c'], countdownBests: { 'countdown-best-x': 20 } };
    expect(mergeProgress({ loginDates: [], countdownBests: {} }, server)).toEqual(server);
  });
});

// mergeModeHistory is handled OUTSIDE mergeProgress's generic array union
// (Set-based dedupe-by-reference doesn't work for {t,v} objects, and it
// never re-caps) — its own correctness needs separate coverage.
describe('mergeModeHistory — per-mode trend history union', () => {
  it('dedupes by timestamp and keeps both sides otherwise, sorted ascending', () => {
    const local = { 'mate-rush': [{ t: '2026-08-01T00:00:00.000Z', v: 100 }, { t: '2026-08-03T00:00:00.000Z', v: 300 }] };
    const server = { 'mate-rush': [{ t: '2026-08-02T00:00:00.000Z', v: 200 }, { t: '2026-08-03T00:00:00.000Z', v: 300 }] };
    const m = mergeModeHistory(local, server);
    expect(m['mate-rush']).toEqual([
      { t: '2026-08-01T00:00:00.000Z', v: 100 },
      { t: '2026-08-02T00:00:00.000Z', v: 200 },
      { t: '2026-08-03T00:00:00.000Z', v: 300 },
    ]);
  });

  it('keeps modes that only exist on one side', () => {
    const local = { 'coordinate-trainer': [{ t: '2026-08-01T00:00:00.000Z', v: 10 }] };
    const server = { 'guess-the-elo': [{ t: '2026-08-02T00:00:00.000Z', v: 80 }] };
    const m = mergeModeHistory(local, server);
    expect(m['coordinate-trainer']).toEqual(local['coordinate-trainer']);
    expect(m['guess-the-elo']).toEqual(server['guess-the-elo']);
  });

  it('re-caps to the most recent 60 points after merging (never grows unbounded)', () => {
    const local: Record<string, { t: string; v: number }[]> = {
      'pawn-storm': Array.from({ length: 40 }, (_, i) => ({ t: `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`, v: i })),
    };
    const server: Record<string, { t: string; v: number }[]> = {
      'pawn-storm': Array.from({ length: 40 }, (_, i) => ({ t: `2026-02-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`, v: 100 + i })),
    };
    const m = mergeModeHistory(local, server);
    expect(m['pawn-storm'].length).toBe(60);
    // kept the most RECENT 60, not the first 60
    expect(m['pawn-storm'][0].t).toBe('2026-01-21T00:00:00.000Z');
    expect(m['pawn-storm'][59].v).toBe(139);
  });

  it('handles missing/empty sides', () => {
    expect(mergeModeHistory({}, {})).toEqual({});
    expect(mergeModeHistory({ x: [{ t: '2026-01-01T00:00:00.000Z', v: 1 }] }, {})).toEqual({ x: [{ t: '2026-01-01T00:00:00.000Z', v: 1 }] });
  });
});

describe('mergeRepairPlans — preserve coaching progress', () => {
  const base = {
    diagnosisAt: '2026-09-18T10:00:00.000Z', username: 'player', category: 'rook' as const,
    startedAt: '2026-09-18T10:01:00.000Z', sessions: {},
  };

  it('keeps completed sessions when the other device has an older partial copy', () => {
    const local = {
      ...base,
      sessions: { '1': { attempts: 5, correct: 4, startedAt: '2026-09-18T10:02:00.000Z', completedAt: '2026-09-18T10:10:00.000Z' } },
    };
    const server = {
      ...base,
      sessions: { '1': { attempts: 3, correct: 3, startedAt: '2026-09-18T10:02:00.000Z', completedAt: null } },
    };
    expect(mergeRepairPlans(local, server)?.sessions['1']).toMatchObject({ attempts: 5, correct: 4, completedAt: '2026-09-18T10:10:00.000Z' });
  });

  it('does not combine plans from different diagnoses', () => {
    const oldPlan = { ...base };
    const newPlan = { ...base, diagnosisAt: '2026-09-19T10:00:00.000Z', category: 'pawn' as const };
    expect(mergeRepairPlans(oldPlan, newPlan)?.category).toBe('pawn');
  });
});
