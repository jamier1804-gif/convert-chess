import { describe, expect, it, vi } from 'vitest';

// An in-memory stand-in for the level_exams table, enough for the queries
// levelExams.ts makes: insert/select/update with eq/is/order/limit filters.
const state = vi.hoisted(() => ({ rows: [] as Record<string, any>[], nextId: 1 }));

vi.mock('$app/environment', () => ({ dev: true, browser: false }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('@supabase/supabase-js', () => {
  // PostgREST-style column paths: `lines->"0"` reads key "0" of the jsonb column.
  const read = (row: Record<string, any>, column: string) => {
    const path = /^(\w+)->"([^"]+)"$/.exec(column);
    return path ? row[path[1]]?.[path[2]] : row[column];
  };
  // A JSON string compared with a jsonb value compares as JSON (key order ignored).
  const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical)
    : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, canonical(v)]))
    : value;
  const equals = (actual: unknown, expected: unknown) => {
    if (typeof expected === 'string' && actual !== null && typeof actual === 'object') {
      try { return JSON.stringify(canonical(actual)) === JSON.stringify(canonical(JSON.parse(expected))); } catch { return false; }
    }
    return actual === expected;
  };
  function query() {
    const filters: ((row: Record<string, any>) => boolean)[] = [];
    let op: 'select' | 'insert' | 'update' = 'select';
    let payload: Record<string, any> = {};
    let limit = Infinity;
    const run = () => {
      if (op === 'insert') {
        const row = { id: `00000000-0000-0000-0000-${String(state.nextId++).padStart(12, '0')}`, results: {}, lines: {}, score: null, passed: null, perfect: null, started_at: new Date().toISOString(), finished_at: null, ...payload };
        state.rows.push(row);
        return [structuredClone(row)];
      }
      const matched = state.rows.filter((row) => filters.every((f) => f(row)));
      if (op === 'update') for (const row of matched) Object.assign(row, structuredClone(payload));
      return matched.slice(0, limit).map((row) => structuredClone(row));
    };
    const builder: any = {
      select: () => builder,
      insert: (values: Record<string, any>) => { op = 'insert'; payload = values; return builder; },
      update: (values: Record<string, any>) => { op = 'update'; payload = values; return builder; },
      eq: (column: string, value: unknown) => { filters.push((row) => equals(read(row, column), value)); return builder; },
      is: (column: string, value: unknown) => { filters.push((row) => (read(row, column) ?? null) === value); return builder; },
      // Only the "a.op.value,b.op.value" form levelExams uses, with eq/is ops.
      or: (expression: string) => {
        const parts = expression.split(',').map((part) => /^(.+?)\.(eq|is)\.(.*)$/.exec(part)!);
        filters.push((row) => parts.some(([, column, op, value]) => op === 'is'
          ? (read(row, column) ?? null) === (value === 'null' ? null : value)
          : equals(read(row, column), value)));
        return builder;
      },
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
    approvedCount: async () => 12,
    positionsByIds: async (ids: string[]) => new Map(ids.map((id) => {
      const theme = id.replace(/-\d+$/, '');
      return [id, row(theme, Number(id.split('-').pop()))];
    })),
  };
});

const { startRatingTest, startRatingCorrection, gradePosition, examPositionViews, findExam, saveLine, sessionSize, withExamLock, lineOf, previousAnswer } = await import('./levelExams');
const { RATING_MAX, RATING_MIN, RATING_TEST_SIZE, RATING_TACTIC_ROUNDS, TACTICS_SKILL, tierOfSkill, fitRating, nextTestSlot, difficultyOf, TEST_PRIOR } = await import('$lib/journey/rating');

describe('adaptive rating test', () => {
  it('starts with one position, grows as each is graded, and finishes with a rating', async () => {
    const owner = { userId: null, guestHash: 'a'.repeat(64) };
    const { exam, positions } = await startRatingTest(owner, 1300);
    expect(exam.kind).toBe('rating');
    expect(positions).toHaveLength(1);
    expect(sessionSize(exam)).toBe(RATING_TEST_SIZE);
    expect(tierOfSkill(positions[0].skillId)).toBe(1200); // warm-up: one tier below the nearest tier to 1300 (1400)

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

  it('finishes early, with a rating, once a beginner misses three in a row at the bottom', async () => {
    const owner = { userId: null, guestHash: 'b'.repeat(64) };
    const { exam } = await startRatingTest(owner, 1000);
    let current = exam;
    const miss = { passed: false, reason: 'move_cap', userMoves: 40 } as const;
    for (let index = 0; !current.finished_at; index++) {
      expect(index).toBeLessThan(RATING_TEST_SIZE);
      current = (await gradePosition(current, index, miss))!;
    }
    const graded = current.positions.filter((_, i) => current.results[String(i)]);
    expect(graded.length).toBeLessThan(RATING_TEST_SIZE);
    expect(graded.slice(-3).every((p) => tierOfSkill(p.skillId) === 1000)).toBe(true);
    expect(current.score).not.toBeNull();
    expect(current.score!).toBeLessThan(1000);
  });
});

describe('warm-up items', () => {
  it('deals item 2 from the same easy tier as item 1, with a different skill', async () => {
    const owner = { userId: null, guestHash: 'w'.repeat(64) };
    const { exam } = await startRatingTest(owner, 1300); // nextTestSlot(1300) picks 1400; warm-up tier is 1200
    expect(tierOfSkill(exam.positions[0].skillId)).toBe(1200);
    const current = (await gradePosition(exam, 0, { passed: true, reason: 'checkmate', userMoves: 3 }))!;
    expect(tierOfSkill(current.positions[1].skillId)).toBe(1200);
    expect(current.positions[1].skillId).not.toBe(current.positions[0].skillId);
  });

  it('does not let the staircase anchor on a warm-up answer: item 3 goes to the tier nearest the fit', async () => {
    const owner = { userId: null, guestHash: 'x'.repeat(64) };
    const { exam } = await startRatingTest(owner, 1300);
    let current = (await gradePosition(exam, 0, { passed: true, reason: 'checkmate', userMoves: 3 }))!;
    current = (await gradePosition(current, 1, { passed: true, reason: 'checkmate', userMoves: 3 }))!;
    expect(current.positions).toHaveLength(3);
    // Expected: nextTestSlot from the fit of two passed 1200-tier results, with
    // no `previous` (the staircase ignores warm-up indices), not "one tier
    // harder than 1200" (what anchoring on item 2 would have produced).
    const graded = current.positions.slice(0, 2).map((position) => ({ difficulty: difficultyOf(tierOfSkill(position.skillId)!), passed: true, weight: 1 }));
    const fit = fitRating(graded, TEST_PRIOR).rating;
    const expected = nextTestSlot(fit, current.positions.map((p) => p.skillId), () => 0).tier;
    expect(tierOfSkill(current.positions[2].skillId)).toBe(expected);
  });

  it('previousAnswer ignores warm-up indices', () => {
    const exam = { positions: [{ id: 'a', skillId: 'ladder-mates' }, { id: 'b', skillId: 'queen-mate' }, { id: 'c', skillId: 'rook-mate' }] };
    const resultsWithOnlyWarmupGraded = { '0': { passed: true, reason: 'checkmate', userMoves: 3 }, '1': { passed: true, reason: 'checkmate', userMoves: 3 } };
    expect(previousAnswer(exam, resultsWithOnlyWarmupGraded as any)).toBeNull();
    const resultsWithItem3Graded = { ...resultsWithOnlyWarmupGraded, '2': { passed: false, reason: 'move_cap', userMoves: 10 } };
    expect(previousAnswer(exam, resultsWithItem3Graded as any)).toEqual({ tier: tierOfSkill('rook-mate'), passed: false });
  });

  it('still reaches RATING_MAX on a perfect run and RATING_MIN on an all-miss run', async () => {
    const perfectOwner = { userId: null, guestHash: 'p'.repeat(64) };
    let perfect = (await startRatingTest(perfectOwner, 900)).exam;
    for (let index = 0; !perfect.finished_at; index++) {
      perfect = (await gradePosition(perfect, index, { passed: true, reason: 'checkmate', userMoves: 3 }))!;
    }
    expect(perfect.score).toBe(RATING_MAX);

    const missOwner = { userId: null, guestHash: 'q'.repeat(64) };
    let missed = (await startRatingTest(missOwner, 900)).exam;
    for (let index = 0; !missed.finished_at; index++) {
      missed = (await gradePosition(missed, index, { passed: false, reason: 'move_cap', userMoves: 40 }))!;
    }
    expect(missed.score).toBe(RATING_MIN);
  });
});

describe('repeats across rating tests', () => {
  it("avoids positions from the month's earlier rating tests, not just the last 3 sessions", async () => {
    const owner = { userId: null, guestHash: 'r'.repeat(64) };
    const themes = ['queen-mate', 'rook-mate', 'ladder-mate'];
    const base = { user_id: null, guest_token_hash: owner.guestHash, level: 1000, results: {}, lines: {}, started_at: new Date().toISOString(), finished_at: new Date().toISOString() };
    // Three newer workouts fill the "last 3 sessions" window...
    for (let n = 0; n < 3; n++) state.rows.push({ ...base, id: `workout-${n}`, kind: 'workout', positions: [{ id: `other-${n}`, skillId: 'x' }] });
    // ...so only the rating-test rule keeps out the earlier test's positions: all but one of each 1000-tier pool.
    const earlier = themes.flatMap((theme) => Array.from({ length: 11 }, (_, i) => ({ id: `${theme}-${i}`, skillId: theme })));
    state.rows.push({ ...base, id: 'earlier-test', kind: 'rating', positions: earlier });

    const { positions } = await startRatingTest(owner, 900);
    expect(tierOfSkill(positions[0].skillId)).toBe(1000);
    expect(positions[0].id).toMatch(/-11$/);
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

describe('rating correction evidence', () => {
  it('copies an exact miss into a fresh one-position correction session', async () => {
    const now = '2026-10-25T09:00:00.000Z';
    const source = {
      id: '00000000-0000-0000-0000-000000000999', user_id: null, guest_token_hash: 'f'.repeat(64),
      level: 1600, kind: 'rating', positions: [{ id: 'lucena-2', skillId: 'lucena' }],
      results: { '0': { passed: false, reason: 'move_cap', userMoves: 12 } }, lines: {}, score: 1500,
      passed: null, perfect: null, started_at: now, finished_at: now,
    } as Parameters<typeof startRatingCorrection>[0];
    const correction = await startRatingCorrection(source, 0);
    expect(correction.exam.kind).toBe('correction');
    expect(correction.exam.positions).toEqual(source.positions);
    expect(correction.positions).toHaveLength(1);
    expect(correction.exam.guest_token_hash).toBe(source.guest_token_hash);
  });

  it('does not let an immediate correction change Elo or mastery evidence', async () => {
    const { examEvidence } = await import('./levelExams');
    const now = '2026-10-25T09:00:00.000Z';
    expect(examEvidence([{
      kind: 'correction', positions: [{ id: 'same-position', skillId: 'lucena' }],
      results: { '0': { passed: true, reason: 'promoted', userMoves: 3 } },
      started_at: now, finished_at: now,
    }])).toEqual([]);
  });
});

describe('concurrent submits (first write wins)', () => {
  const fail = { passed: false, reason: 'result_changed', userMoves: 3 } as const;
  const pass = { passed: true, reason: 'checkmate', userMoves: 3 } as const;

  it('grades a position once when two requests judged from the same snapshot race', async () => {
    const { exam } = await startRatingTest({ userId: null, guestHash: 'c'.repeat(64) }, 1300);
    // Both requests read the same exam (stored line empty) and judged different moves.
    const [first, second] = await Promise.all([
      gradePosition(exam, 0, fail, ['a1a2']),
      gradePosition(exam, 0, pass, ['a1b1']),
    ]);
    expect([first, second].filter(Boolean)).toHaveLength(1);
    const stored = await findExam(exam.id);
    expect(stored!.results['0']).toEqual(first ? fail : pass);
    // The loser can't overwrite it later either, even with the stale snapshot.
    expect(await gradePosition(exam, 0, pass, ['a1b1'])).toBeNull();
    expect((await findExam(exam.id))!.results['0']).toEqual(stored!.results['0']);
    expect((await findExam(exam.id))!.positions).toHaveLength(2); // one next position dealt, not two
  });

  it('refuses a grade judged from a line that has moved on since', async () => {
    const { exam } = await startRatingTest({ userId: null, guestHash: 'd'.repeat(64) }, 1300);
    // Request A continued the position; request B (same snapshot) then tries to grade it.
    const continued = await saveLine(exam, 0, ['a1a2', 'h1h2']);
    expect(continued).not.toBeNull();
    expect(await gradePosition(exam, 0, pass, ['a1b1'])).toBeNull();
    // Judged from the new line, it's accepted.
    const graded = await gradePosition(continued!, 0, fail, ['a1a2', 'h1h2', 'a2a3']);
    expect(graded?.results['0']).toEqual(fail);
  });

  it('keeps only the first of two line saves from the same snapshot', async () => {
    const { exam } = await startRatingTest({ userId: null, guestHash: 'e'.repeat(64) }, 1300);
    const [first, second] = await Promise.all([saveLine(exam, 0, ['a1a2', 'h1h2']), saveLine(exam, 0, ['a1b1', 'h1g1'])]);
    expect([first, second].filter(Boolean)).toHaveLength(1);
    expect(lineOf((await findExam(exam.id))!, 0)).toEqual(first ? ['a1a2', 'h1h2'] : ['a1b1', 'h1g1']);
  });

  it('runs turns for one exam one at a time, in arrival order', async () => {
    const events: string[] = [];
    const slow = (name: string, ms: number) => withExamLock('exam-1', async () => {
      events.push(`${name} start`);
      await new Promise((resolve) => setTimeout(resolve, ms));
      events.push(`${name} end`);
      return name;
    });
    const failing = withExamLock('exam-1', async () => { throw new Error('boom'); });
    const results = await Promise.allSettled([slow('a', 20), failing, slow('b', 1), withExamLock('exam-2', async () => 'other')]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected', 'fulfilled', 'fulfilled']);
    expect(events).toEqual(['a start', 'a end', 'b start', 'b end']);
  });
});

describe('tactics rounds', () => {
  const play = async (guest: string, passTactics: boolean) => {
    let current = (await startRatingTest({ userId: null, guestHash: guest.repeat(64).slice(0, 64) }, 1300)).exam;
    for (let index = 0; !current.finished_at; index++) {
      const tactic = current.positions[index].skillId === TACTICS_SKILL;
      const passed = tactic ? passTactics : (tierOfSkill(current.positions[index].skillId) ?? 0) < 1600;
      current = (await gradePosition(current, index, passed ? { passed: true, reason: 'found', userMoves: 1 } : { passed: false, reason: 'missed', userMoves: 1 }))!;
    }
    return current;
  };

  it('deals the planned rounds from tactics puzzles, as one-move rounds with a difficulty and a stored tier', async () => {
    const exam = await play('t', true);
    exam.positions.forEach((position, index) => {
      if (RATING_TACTIC_ROUNDS.includes(index)) {
        expect(position.skillId).toBe(TACTICS_SKILL);
        expect(position.id.startsWith('tactic:')).toBe(true);
        expect(position.format).toBe('puzzle');
        expect(position.difficulty).toBeGreaterThanOrEqual(900);
        expect(position.difficulty).toBeLessThanOrEqual(1900);
        expect(tierOfSkill(position.skillId)).toBeNull();
        expect(position.tier).toBeDefined();
      } else {
        expect(position.skillId).not.toBe(TACTICS_SKILL);
      }
    });
    expect(new Set(exam.positions.map((p) => p.id)).size).toBe(RATING_TEST_SIZE);
  });

  it('shows a tactics round as a puzzle with its setup move and no answer', async () => {
    const exam = await play('u', true);
    const views = await examPositionViews(exam);
    const view = views.find((v) => v.index === RATING_TACTIC_ROUNDS[0])!;
    expect(view).toMatchObject({ format: 'puzzle', theme: TACTICS_SKILL, skillId: TACTICS_SKILL });
    expect(view.setup).toMatchObject({ uci: expect.any(String), fen: expect.any(String) });
    expect(JSON.stringify(view)).not.toContain('answers');
  });

  it('counts toward the rating: missing the tactics rounds scores lower than solving them', async () => {
    const solved = await play('v', true);
    const missed = await play('w', false);
    expect(missed.score!).toBeLessThan(solved.score!);
  });

  it('steps the staircase from a tactics round using the tier it was dealt in', () => {
    const exam = { positions: [{ id: 'a', skillId: 'queen-mate' }, { id: 'b', skillId: 'queen-mate' }, { id: 'c', skillId: 'rook-mate' }, { id: 'tactic:x', skillId: 'tactics', tier: 1400 as const, difficulty: 1300 }] };
    const results = { '2': { passed: true, reason: 'checkmate', userMoves: 3 }, '3': { passed: false, reason: 'missed', userMoves: 1 } };
    expect(previousAnswer(exam as any, results as any)).toEqual({ tier: 1400, passed: false });
  });
});
