import { describe, it, expect } from 'vitest';
import { mergeProgress, mergeModeHistory, mergeCourseResume, mergeEvidence, mergeReviewSchedule } from './progressSync';

// mergeProgress is the correctness-critical piece: when a user signs in on a
// device that already has local progress, it must UNION local with the server
// blob (never lose progress from either side).
describe('mergeProgress — cross-device union', () => {
  it('unions the course games each device has solved, per game and course', () => {
    const laptop = { courseGames: { 'convert-it:opposition': ['lvl-a', 'lvl-b'], 'hold-the-draw:square': ['h-1'] } };
    const phone = { courseGames: { 'convert-it:opposition': ['lvl-b', 'lvl-c'], 'safe-or-blunder:opposition': ['9000001'] } };
    const m = mergeProgress(laptop, phone);
    expect([...m.courseGames['convert-it:opposition']].sort()).toEqual(['lvl-a', 'lvl-b', 'lvl-c']);
    expect(m.courseGames['hold-the-draw:square']).toEqual(['h-1']);
    expect(m.courseGames['safe-or-blunder:opposition']).toEqual(['9000001']);
  });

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

describe('mergeCourseResume — latest course location wins', () => {
  const older = { href: '/courses/a/one/learn', at: '2026-09-20T10:00:00.000Z' };
  const newer = { href: '/courses/b/two/learn', at: '2026-09-21T10:00:00.000Z' };

  it('uses the most recently visited lesson across devices', () => {
    expect(mergeCourseResume(newer, older)).toEqual(newer);
    expect(mergeCourseResume(older, newer)).toEqual(newer);
  });

  it('handles a device with no resume state', () => {
    expect(mergeCourseResume(null, newer)).toEqual(newer);
    expect(mergeCourseResume(older, null)).toEqual(older);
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

// mergeEvidence dedupes by `key` (the same dedupe recordLocalDiagnosticAttempt
// applies locally) rather than a Set-based union, since two attempt records
// with identical content are still logically the same attempt.
describe('mergeEvidence — spaced-repetition evidence union', () => {
  const mk = (key: string, occurredAt: string, correct = true) => ({
    key, gameKey: 'hold-the-draw' as const, category: 'rook' as const, concept: 'philidor' as const, correct, occurredAt,
  });

  it('unions both sides, deduped by key, sorted ascending by time', () => {
    const local = [mk('a', '2026-09-01T00:00:00.000Z'), mk('b', '2026-09-03T00:00:00.000Z')];
    const server = [mk('b', '2026-09-03T00:00:00.000Z'), mk('c', '2026-09-02T00:00:00.000Z')];
    const m = mergeEvidence(local, server);
    expect(m.map((e) => e.key)).toEqual(['a', 'c', 'b']);
  });

  it('re-caps to MAX_EVIDENCE after merging', () => {
    const local = Array.from({ length: 800 }, (_, i) => mk(`local-${i}`, `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`));
    const server = Array.from({ length: 800 }, (_, i) => mk(`server-${i}`, `2026-02-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`));
    const m = mergeEvidence(local, server);
    expect(m.length).toBe(1000);
  });

  it('handles missing/empty sides', () => {
    expect(mergeEvidence([], [])).toEqual([]);
    expect(mergeEvidence([mk('a', '2026-09-01T00:00:00.000Z')], [])).toHaveLength(1);
  });
});

// mergeReviewSchedule keeps whichever side reviewed a concept most recently,
// rather than merging box/dueAt independently — mixing fields from two
// devices could desync a concept's box from its dueAt.
describe('mergeReviewSchedule — per-concept "most recently reviewed wins"', () => {
  it('keeps the more recently reviewed side for a shared concept', () => {
    const local = { version: 1, concepts: { philidor: { box: 1, dueAt: '2026-09-05', lastReviewedAt: '2026-09-01T00:00:00.000Z', enrolledAt: '2026-08-01T00:00:00.000Z' } } };
    const server = { version: 1, concepts: { philidor: { box: 3, dueAt: '2026-09-20', lastReviewedAt: '2026-09-04T00:00:00.000Z', enrolledAt: '2026-08-01T00:00:00.000Z' } } };
    const m = mergeReviewSchedule(local, server);
    expect(m.concepts.philidor).toEqual(server.concepts.philidor);
  });

  it('keeps concepts that only exist on one side', () => {
    const local = { version: 1, concepts: { opposition: { box: 0, dueAt: '2026-09-05', lastReviewedAt: null, enrolledAt: '2026-09-01T00:00:00.000Z' } } };
    const server = { version: 1, concepts: { lucena: { box: 2, dueAt: '2026-09-10', lastReviewedAt: null, enrolledAt: '2026-09-01T00:00:00.000Z' } } };
    const m = mergeReviewSchedule(local, server);
    expect(Object.keys(m.concepts).sort()).toEqual(['lucena', 'opposition']);
  });

  it('handles missing/undefined sides', () => {
    expect(mergeReviewSchedule(undefined, undefined)).toEqual({ version: 1, concepts: {} });
    const server = { version: 1, concepts: { lucena: { box: 2, dueAt: '2026-09-10', lastReviewedAt: null, enrolledAt: '2026-09-01T00:00:00.000Z' } } };
    expect(mergeReviewSchedule(undefined, server)).toEqual(server);
  });
});

describe('tactics progress syncing', () => {
  it('unions the puzzles each device has solved, per lesson, so none is lost', () => {
    const local = { tactics: { 'forks/knight-forks': { solved: ['a', 'b'], firstTry: ['a'] } } };
    const server = { tactics: { 'forks/knight-forks': { solved: ['b', 'c'], firstTry: ['c'] }, 'pins-skewers/skewers': { solved: ['x'], firstTry: [] } } };
    expect(mergeProgress(local, server).tactics).toEqual({
      'forks/knight-forks': { solved: ['a', 'b', 'c'], firstTry: ['a', 'c'] },
      'pins-skewers/skewers': { solved: ['x'], firstTry: [] },
    });
  });
});
