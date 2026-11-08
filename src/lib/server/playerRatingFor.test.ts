import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ columns: [] as string[], rows: [] as Record<string, unknown>[] }));

vi.mock('$app/environment', () => ({ dev: true, browser: false }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => {
      const builder: any = {
        select: (c: string) => { state.columns.push(c); return builder; },
        eq: () => builder, not: () => builder, order: () => builder, limit: () => builder,
        then: (resolve: (value: unknown) => unknown) => resolve({ data: state.rows, error: null }),
      };
      return builder;
    },
  }),
}));

const { playerRatingFor } = await import('./levelExams');
const owner = { userId: 'user-1', guestHash: null };
const finished = (score: number, over: Record<string, unknown> = {}) => ({ kind: 'rating', score, finished_at: '2026-11-09T10:00:00.000Z', ...over });

beforeEach(() => { state.columns = []; state.rows = []; });

describe('playerRatingFor', () => {
  it('averages every finished test into one level, whatever each drew from', async () => {
    state.rows = [finished(1200), finished(1400, { subject: 'tactics' })];
    expect(await playerRatingFor(owner)).toMatchObject({ rating: 1300, tests: 2 });
  });

  it('never asks for a subject column, so it works with or without that migration', async () => {
    state.rows = [finished(1250)];
    await playerRatingFor(owner);
    expect(state.columns).toEqual(['kind, score, finished_at']);
  });

  it('is unrated, without a query, for someone with no identity at all', async () => {
    expect(await playerRatingFor({ userId: null, guestHash: null })).toMatchObject({ rating: null, tests: 0, history: [] });
    expect(state.columns).toEqual([]);
  });
});
