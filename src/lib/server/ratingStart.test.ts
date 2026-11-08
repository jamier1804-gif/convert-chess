import { describe, expect, it, vi } from 'vitest';

// The rating test's start rating is the server's to decide. These tests
// drive the real POST /api/journey/rating handler and the real levelExams
// grading against an in-memory stand-in for the database, and check that a
// forged `startRating` in the request changes neither the first tier dealt
// nor the final score.

const state = vi.hoisted(() => ({ tables: {} as Record<string, Record<string, any>[]>, nextId: 1 }));

vi.mock('$app/environment', () => ({ dev: true, browser: false }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('$lib/server/auth', () => ({
  getUserFromRequest: async (request: Request) => {
    const id = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
    return id ? { id } : null;
  },
}));
vi.mock('$lib/server/quotas', () => ({ enforceQuota: async () => undefined, getEffectiveTier: async () => 'premium', periodResetAt: () => new Date().toISOString(), dayKey: () => 'd:test' }));
vi.mock('$lib/server/rateLimit', () => ({ checkRateLimit: () => true }));
vi.mock('@supabase/supabase-js', () => {
  const read = (row: Record<string, any>, column: string) => {
    const path = /^(\w+)->"([^"]+)"$/.exec(column);
    return path ? row[path[1]]?.[path[2]] : row[column];
  };
  const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical)
    : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, canonical(v)]))
    : value;
  const equals = (actual: unknown, expected: unknown) => {
    if (typeof expected === 'string' && actual !== null && typeof actual === 'object') {
      try { return JSON.stringify(canonical(actual)) === JSON.stringify(canonical(JSON.parse(expected))); } catch { return false; }
    }
    return actual === expected;
  };
  function query(table: string) {
    const rows = (state.tables[table] ??= []);
    const filters: ((row: Record<string, any>) => boolean)[] = [];
    let op: 'select' | 'insert' | 'update' = 'select';
    let payload: Record<string, any> = {};
    let limit = Infinity;
    let order: { column: string; ascending: boolean } | null = null;
    const run = () => {
      if (op === 'insert') {
        const row = { id: `00000000-0000-0000-0000-${String(state.nextId++).padStart(12, '0')}`, results: {}, lines: {}, score: null, passed: null, perfect: null, started_at: new Date().toISOString(), finished_at: null, ...payload };
        rows.push(row);
        return [structuredClone(row)];
      }
      let matched = rows.filter((row) => filters.every((f) => f(row)));
      if (op === 'update') for (const row of matched) Object.assign(row, structuredClone(payload));
      if (order) matched = [...matched].sort((a, b) => (a[order!.column] < b[order!.column] ? -1 : 1) * (order!.ascending ? 1 : -1));
      return matched.slice(0, limit).map((row) => structuredClone(row));
    };
    const builder: any = {
      select: () => builder,
      insert: (values: Record<string, any>) => { op = 'insert'; payload = values; return builder; },
      update: (values: Record<string, any>) => { op = 'update'; payload = values; return builder; },
      eq: (column: string, value: unknown) => { filters.push((row) => equals(read(row, column), value)); return builder; },
      is: (column: string, value: unknown) => { filters.push((row) => (read(row, column) ?? null) === value); return builder; },
      not: (column: string, _op: string, value: unknown) => { filters.push((row) => (read(row, column) ?? null) !== value); return builder; },
      or: (expression: string) => {
        const parts = expression.split(',').map((part) => /^(.+?)\.(eq|is)\.(.*)$/.exec(part)!);
        filters.push((row) => parts.some(([, column, op, value]) => op === 'is'
          ? (read(row, column) ?? null) === (value === 'null' ? null : value)
          : equals(read(row, column), value)));
        return builder;
      },
      gte: () => builder,
      order: (column: string, options?: { ascending?: boolean }) => { order = { column, ascending: options?.ascending ?? true }; return builder; },
      limit: (n: number) => { limit = n; return builder; },
      single: async () => ({ data: run()[0] ?? null, error: null }),
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      returns: () => builder,
      then: (resolve: (value: unknown) => void) => { const data = run(); resolve({ data, error: null, count: data.length }); },
    };
    return builder;
  }
  return { createClient: () => ({ from: (table: string) => query(table) }) };
});
vi.mock('./practiceTablebase', () => ({ lookupPracticeTablebase: async () => { throw new Error('offline'); } }));
vi.mock('./practicePositions', () => {
  const row = (theme: string, i: number) => ({ id: `${theme}-${i}`, fen: '8/8/8/8/8/8/8/K6k w - - 0 1', side_to_play: 'white', theme, expected_result: 'win' });
  return {
    approvedPositions: async (theme: string) => Array.from({ length: 40 }, (_, i) => row(theme, i)),
    approvedCount: async () => 40,
    positionsByIds: async (ids: string[]) => new Map(ids.map((id) => [id, row(id.replace(/-\d+$/, ''), Number(id.split('-').pop()))])),
  };
});

const { POST } = await import('../../routes/api/journey/rating/+server');
const { findExam, gradePosition } = await import('./levelExams');
const { RATING_TEST_SIZE, tierOfSkill } = await import('$lib/journey/rating');

const cookies = () => {
  const jar = new Map<string, string>();
  return { get: (name: string) => jar.get(name), set: (name: string, value: string) => { jar.set(name, value); } };
};

/** Start a test through the real endpoint, as `userId`, sending `body`. */
async function startVia(userId: string, body: unknown) {
  const request = new Request('http://localhost/api/journey/rating', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${userId}` },
    body: JSON.stringify(body),
  });
  const response = await (POST as any)({ request, cookies: cookies(), getClientAddress: () => '127.0.0.1' });
  expect(response.status).toBe(200);
  return response.json() as Promise<{ sessionId: string; startRating: number; positions: { skillId: string }[] }>;
}

/** Play the whole test: solve everything up to `solvesUpTo`, miss everything above. */
async function play(sessionId: string, solvesUpTo: number) {
  let exam = (await findExam(sessionId))!;
  const tiers: number[] = [];
  for (let index = 0; index < RATING_TEST_SIZE; index++) {
    const tier = tierOfSkill(exam.positions[index].skillId)!;
    tiers.push(tier);
    exam = (await gradePosition(exam, index, tier <= solvesUpTo
      ? { passed: true, reason: 'checkmate', userMoves: 5 }
      : { passed: false, reason: 'move_cap', userMoves: 5 }))!;
  }
  return { tiers, score: exam.score };
}

/** A finished rating test on record for `userId`, rated `score`. */
function storedTest(userId: string, score: number) {
  (state.tables.level_exams ??= []).push({
    id: `00000000-0000-0000-0000-${String(state.nextId++).padStart(12, '0')}`, user_id: userId, guest_token_hash: null,
    level: 2000, kind: 'rating', positions: [], results: {}, lines: {}, score, passed: null, perfect: null,
    started_at: new Date(Date.now() - 86_400_000).toISOString(), finished_at: new Date(Date.now() - 86_400_000).toISOString(),
  });
}

describe('the rating test start rating comes from the server, never the request', () => {
  it('a new player starts at the default, whatever start rating they send', async () => {
    const honest = await startVia('new-honest', {});
    const forged = await startVia('new-forged', { startRating: 2000 });
    const legacy = await startVia('new-legacy', { startRating: 900 }); // old clients still work
    expect(honest.startRating).toBe(900);
    expect(forged.startRating).toBe(900);
    expect(legacy.startRating).toBe(900);
    const first = (start: { positions: { skillId: string }[] }) => tierOfSkill(start.positions[0].skillId);
    expect(first(honest)).toBe(1000);
    expect(first(forged)).toBe(1000);
    // Same answers, same tiers dealt, same score: the forged 2000 bought nothing.
    // The tactics rounds pick at random among the nearest puzzles; fix the dice so only the start rating could differ.
    const dice = vi.spyOn(Math, 'random').mockReturnValue(0);
    const a = await play(honest.sessionId, 1400);
    const b = await play(forged.sessionId, 1400);
    dice.mockRestore();
    expect(b.tiers).toEqual(a.tiers);
    expect(b.score).toBe(a.score);
  });

  it('a strong player starts from their stored result, even if they send 800', async () => {
    storedTest('strong-honest', 1900);
    storedTest('strong-forged', 1900);
    const honest = await startVia('strong-honest', {});
    const forged = await startVia('strong-forged', { startRating: 800 });
    expect(honest.startRating).toBe(1900);
    expect(forged.startRating).toBe(1900);
    expect(tierOfSkill(forged.positions[0].skillId)).toBe(1800); // warm-up: one tier below the nearest tier to 1900 (2000)
    expect(tierOfSkill(honest.positions[0].skillId)).toBe(1800);
    const a = await play(honest.sessionId, 1800);
    const b = await play(forged.sessionId, 1800);
    expect(b.tiers).toEqual(a.tiers);
    expect(b.score).toBe(a.score);
  });

  it('uses the self-reported rating stored on the profile, not one in the request', async () => {
    (state.tables.profiles ??= []).push({ user_id: 'self-1600', rating_value: 1600 });
    const forged = await startVia('self-1600', { startRating: 2100 });
    expect(forged.startRating).toBe(1600);
    const garbage = await startVia('self-1600-b', { startRating: 'lots' });
    expect(garbage.startRating).toBe(900);
  });

  it('still lets a perfect run reach the top from a server-derived start', async () => {
    const perfect = await startVia('perfect', { startRating: 800 });
    expect((await play(perfect.sessionId, 2000)).score).toBe(2100);
  });
});
