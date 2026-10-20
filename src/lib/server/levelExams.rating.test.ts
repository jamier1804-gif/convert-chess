import { describe, expect, it, vi } from 'vitest';

// An in-memory stand-in for the level_exams table, enough for the queries
// levelExams.ts makes: insert/select/update with eq/is/order/limit filters.
const state = vi.hoisted(() => ({ rows: [] as Record<string, any>[], nextId: 1 }));

vi.mock('$app/environment', () => ({ dev: true, browser: false }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('@supabase/supabase-js', () => {
  function query() {
    const filters: ((row: Record<string, any>) => boolean)[] = [];
    let op: 'select' | 'insert' | 'update' = 'select';
    let payload: Record<string, any> = {};
    let limit = Infinity;
    const run = () => {
      if (op === 'insert') {
        const row = { id: `00000000-0000-0000-0000-${String(state.nextId++).padStart(12, '0')}`, results: {}, score: null, passed: null, perfect: null, started_at: new Date().toISOString(), finished_at: null, ...payload };
        state.rows.push(row);
        return [row];
      }
      const matched = state.rows.filter((row) => filters.every((f) => f(row)));
      if (op === 'update') for (const row of matched) Object.assign(row, structuredClone(payload));
      return matched.slice(0, limit).map((row) => structuredClone(row));
    };
    const builder: any = {
      select: () => builder,
      insert: (values: Record<string, any>) => { op = 'insert'; payload = values; return builder; },
      update: (values: Record<string, any>) => { op = 'update'; payload = values; return builder; },
      eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return builder; },
      is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return builder; },
      gte: () => builder,
      order: () => builder,
      limit: (n: number) => { limit = n; return builder; },
      single: async () => ({ data: run()[0] ?? null, error: null }),
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => void) => resolve({ data: run(), error: null }),
    };
    return builder;
  }
  return { createClient: () => ({ from: () => query() }) };
});
vi.mock('./practiceTablebase', () => ({ lookupPracticeTablebase: async () => { throw new Error('offline'); } }));
vi.mock('./practicePositions', () => {
  const row = (theme: string, i: number) => ({ id: `${theme}-${i}`, fen: '8/8/8/8/8/8/8/K6k w - - 0 1', side_to_play: 'white', theme, expected_result: 'win' });
  return {
    approvedPositions: async (theme: string) => Array.from({ length: 12 }, (_, i) => row(theme, i)),
    positionsByIds: async (ids: string[]) => new Map(ids.map((id) => {
      const theme = id.replace(/-\d+$/, '');
      return [id, row(theme, Number(id.split('-').pop()))];
    })),
  };
});

const { startRatingTest, gradePosition, examPositionViews, findExam, sessionSize } = await import('./levelExams');
const { RATING_MAX, RATING_TEST_SIZE, tierOfSkill } = await import('$lib/journey/rating');

describe('adaptive rating test', () => {
  it('starts with one position, grows as each is graded, and finishes with a rating', async () => {
    const owner = { userId: null, guestHash: 'a'.repeat(64) };
    const { exam, positions } = await startRatingTest(owner, 1300);
    expect(exam.kind).toBe('rating');
    expect(positions).toHaveLength(1);
    expect(sessionSize(exam)).toBe(RATING_TEST_SIZE);
    expect(tierOfSkill(positions[0].skillId)).toBe(1400); // nearest tier to 1300

    // Solve everything below 1600, miss everything from 1600 up.
    let current = exam;
    for (let index = 0; index < RATING_TEST_SIZE; index++) {
      const skillId = current.positions[index].skillId;
      const passed = (tierOfSkill(skillId) ?? 0) < 1600;
      const saved = await gradePosition(current, index, passed ? { passed: true, reason: 'checkmate', userMoves: 5 } : { passed: false, reason: 'move_cap', userMoves: 5 });
      expect(saved).not.toBeNull();
      current = saved!;
      if (index < RATING_TEST_SIZE - 1) {
        expect(current.positions).toHaveLength(index + 2);
        const views = await examPositionViews(current);
        expect(views.at(-1)!.index).toBe(index + 1);
        expect(current.finished_at).toBeNull();
      }
    }
    expect(current.positions).toHaveLength(RATING_TEST_SIZE);
    expect(new Set(current.positions.map((p) => p.id)).size).toBe(RATING_TEST_SIZE); // never the same position twice
    expect(current.finished_at).not.toBeNull();
    expect(current.score).toBeGreaterThanOrEqual(1300);
    expect(current.score).toBeLessThanOrEqual(1600);

    const stored = await findExam(current.id);
    expect(stored?.score).toBe(current.score);
    // A finished test can't be graded again.
    expect(await gradePosition(current, 0, { passed: true, reason: 'checkmate', userMoves: 1 })).toBeNull();
  });
});

describe('rating test prior', () => {
  it('scores the same results the same, whatever tier the test started at', async () => {
    const { ratingOf } = await import('./levelExams');
    const positions = [{ id: 'a', skillId: 'lucena' }, { id: 'b', skillId: 'philidor' }];
    const results = {
      '0': { passed: true, reason: 'promoted', userMoves: 5 },
      '1': { passed: false, reason: 'move_cap', userMoves: 5 },
    } as Parameters<typeof ratingOf>[0]['results'];
    const low = ratingOf({ level: 1000, positions, results } as Parameters<typeof ratingOf>[0]);
    const high = ratingOf({ level: 1800, positions, results } as Parameters<typeof ratingOf>[0]);
    expect(low).toBe(high);
  });

  it('lets a perfect test reach the top of the scale from the bottom of the ladder', async () => {
    const owner = { userId: null, guestHash: 'b'.repeat(64) };
    let { exam: current } = await startRatingTest(owner, 900);
    for (let index = 0; index < RATING_TEST_SIZE; index++) {
      current = (await gradePosition(current, index, { passed: true, reason: 'checkmate', userMoves: 5 }))!;
    }
    expect(current.score).toBe(RATING_MAX);
  });
});
