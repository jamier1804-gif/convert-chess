import { beforeEach, describe, expect, it, vi } from 'vitest';

// An in-memory stand-in for the level_exams table: just the query calls the
// daily code makes (select/insert, eq/gte/lt/not filters, order, limit).
const store: Record<string, any>[] = [];
let counter = 0;

class Query {
  private filters: ((row: any) => boolean)[] = [];
  private sortBy: { column: string; ascending: boolean } | null = null;
  private max = Infinity;
  private inserted: any = null;
  eq(column: string, value: unknown) { this.filters.push((row) => row[column] === value); return this; }
  gte(column: string, value: string) { this.filters.push((row) => row[column] >= value); return this; }
  lt(column: string, value: string) { this.filters.push((row) => row[column] < value); return this; }
  not(column: string, _is: string, value: unknown) { this.filters.push((row) => row[column] !== value); return this; }
  select() { return this; }
  insert(value: Record<string, any>) {
    this.inserted = { id: `00000000-0000-0000-0000-${String(++counter).padStart(12, '0')}`, results: {}, lines: {}, finished_at: null, started_at: new Date().toISOString(), ...value };
    store.push(this.inserted);
    return this;
  }
  order(column: string, options: { ascending: boolean }) { this.sortBy = { column, ascending: options.ascending }; return this; }
  limit(count: number) { this.max = count; return this; }
  private run() {
    if (this.inserted) return [this.inserted];
    let rows = store.filter((row) => this.filters.every((filter) => filter(row)));
    if (this.sortBy) rows = [...rows].sort((a, b) => (a[this.sortBy!.column] < b[this.sortBy!.column] ? -1 : 1) * (this.sortBy!.ascending ? 1 : -1));
    return rows.slice(0, this.max);
  }
  single() { return Promise.resolve({ data: this.run()[0] ?? null, error: null }); }
  maybeSingle() { return this.single(); }
  then<T>(resolve: (value: { data: any[]; error: null }) => T) { return Promise.resolve({ data: this.run(), error: null }).then(resolve); }
}

vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: () => new Query() }) }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('./practicePositions', () => ({
  positionsByIds: async (ids: string[]) => new Map(ids.map((id) => [id, { id, fen: '8/8/8/8/8/8/8/K6k w - - 0 1', theme: 'lucena', level: 1600, side_to_play: 'white', expected_result: 'win' }])),
}));
vi.mock('./levelExams', () => ({
  examPositionViews: async (exam: any) => exam.positions.map((position: any, index: number) => ({ index, id: position.id, fen: '8/8/8/8/8/8/8/K6k w - - 0 1', sideToPlay: 'white', goal: 'win', theme: 'lucena', skillId: position.skillId, setup: null, format: 'convert', candidate: null, keepMoves: null })),
  lineOf: (exam: any, index: number) => exam.lines?.[String(index)] ?? [],
}));

const { clearDailyCaches, dailyPick, dailyState, dailyStreakStats, startDailyExam } = await import('./dailyEndgame');
const { dailyNumber, dayKey } = await import('$lib/dailyEndgame');
const convert = (await import('./ratingConvert.json')).default as Record<string, { moves: number }>;

const today = dayKey();
const player = (id: string) => ({ userId: id, guestHash: null });
const guest = (hash: string) => ({ userId: null, guestHash: hash });

/** Finish a player's attempt as if the board had graded it. */
const finish = (exam: any, won: boolean, moves: number, startedAt = exam.started_at) => {
  exam.results = { '0': { passed: won, reason: won ? 'checkmate' : 'result_changed', userMoves: moves } };
  exam.finished_at = new Date().toISOString();
  exam.started_at = startedAt;
};

beforeEach(() => { store.length = 0; clearDailyCaches(); });

describe('the position a day deals', () => {
  it('is the same for everyone and stable, with a real best-play length', () => {
    const pick = dailyPick('2026-11-10');
    expect(dailyPick('2026-11-10')).toEqual(pick);
    expect(pick.id in convert).toBe(true);
    expect(pick.best).toBe(convert[pick.id].moves);
    expect(pick.best).toBeGreaterThanOrEqual(4);
  });
  it('never repeats within the pool, and changes every day', () => {
    const ids = new Set<string>();
    for (let n = 0; n < 60; n++) ids.add(dailyPick(new Date(Date.parse('2026-11-02') + n * 86_400_000).toISOString().slice(0, 10)).id);
    expect(ids.size).toBe(60);
  });
});

describe('one attempt a day', () => {
  it('starts a fresh attempt once, then hands the same one back', async () => {
    const first = await startDailyExam(player('u1'), today);
    const second = await startDailyExam(player('u1'), today);
    expect(second.id).toBe(first.id);
    expect(store.filter((row) => row.kind === 'daily')).toHaveLength(1);
    expect(first.positions[0].id).toBe(dailyPick(today).id);
  });
  it('treats a double tap as one attempt', async () => {
    const [a, b] = await Promise.all([startDailyExam(player('u1'), today), startDailyExam(player('u1'), today)]);
    expect(a.id).toBe(b.id);
    expect(store).toHaveLength(1);
  });
  it('gives each player their own, guests included', async () => {
    await startDailyExam(player('u1'), today);
    await startDailyExam(player('u2'), today);
    await startDailyExam(guest('g1'), today);
    expect(store).toHaveLength(3);
    expect(store.find((row) => row.guest_token_hash === 'g1')?.user_id).toBeNull();
  });
});

describe('the page state', () => {
  it('is ready before a start, playing after one (resuming the moves made), done when graded', async () => {
    expect((await dailyState(player('u1'), today)).status).toBe('ready');

    const exam = await startDailyExam(player('u1'), today);
    exam.lines = { '0': ['e1e2', 'e8e7'] };
    const playing = await dailyState(player('u1'), today);
    expect(playing.status).toBe('playing');
    expect(playing.sessionId).toBe(exam.id);
    expect(playing.positions?.[0].line).toEqual(['e1e2', 'e8e7']);

    finish(exam, true, 6);
    const done = await dailyState(player('u1'), today);
    expect(done.status).toBe('done');
    expect(done.result?.outcome).toMatchObject({ won: true, moves: 6, best: dailyPick(today).best });
    expect(done.result?.share).toContain(`ConvertChess Daily #${dailyNumber(today)}`);
    // Too few players to rank yet.
    expect(done.result?.beat).toBeNull();
    expect(done.result?.players).toBe(1);
  });

  it('ranks against the day\'s other players once enough have played', async () => {
    const results: [string, boolean, number][] = [['a', true, 4], ['b', true, 6], ['c', true, 9], ['d', false, 3], ['me', true, 6]];
    for (const [id, won, moves] of results) finish(await startDailyExam(player(id), today), won, moves);
    const state = await dailyState(player('me'), today);
    // Worse than 6 moves won: the 9-move win and the loss = 2 of 5 players.
    expect(state.result).toMatchObject({ beat: 40, players: 5 });
  });

  it('counts consecutive days played into an account\'s streak, but gives a guest none', async () => {
    const day = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString();
    for (const offset of [2, 1]) {
      const exam = await startDailyExam(player('u1'), dayKeyOf(day(offset)));
      finish(exam, false, 2, day(offset));
    }
    const exam = await startDailyExam(player('u1'), today);
    finish(exam, true, 5);
    expect((await dailyState(player('u1'), today)).result?.streak).toBe(3);

    const g = await startDailyExam(guest('g1'), today);
    finish(g, true, 5);
    expect((await dailyState(guest('g1'), today)).result?.streak).toBeNull();
  });
});

describe('profile Daily streak stats', () => {
  it('counts only finished Daily attempts and reports current, best and recent days', async () => {
    const ymd = (offset: number) => new Date(Date.parse(`${today}T12:00:00Z`) - offset * 86_400_000).toISOString().slice(0, 10);
    for (const offset of [6, 5, 4, 0]) {
      const exam = await startDailyExam(player('u1'), ymd(offset));
      finish(exam, true, 5, `${ymd(offset)}T12:00:00Z`);
    }
    // A started-but-unfinished Daily must not light the calendar or extend a streak.
    await startDailyExam(player('u1'), ymd(2));

    expect(await dailyStreakStats('u1', today)).toEqual({
      current: 1,
      longest: 3,
      activeToday: true,
      recentDays: [ymd(0), ymd(4), ymd(5), ymd(6)],
    });
  });
});

function dayKeyOf(iso: string) { return iso.slice(0, 10); }
