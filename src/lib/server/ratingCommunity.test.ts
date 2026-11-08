import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], reads: 0 }));

vi.mock('$app/environment', () => ({ dev: true, browser: false }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => {
      const builder: any = {
        select: () => builder, eq: () => builder, not: () => builder, order: () => builder,
        range: () => builder,
        then: (resolve: (value: unknown) => unknown) => { state.reads++; return resolve({ data: state.rows, error: null }); },
      };
      return builder;
    },
  }),
}));

let stats: typeof import('./ratingCommunity');
// 50 distinct first-time players is the least that counts as a real average.
const players = (n: number, score: number, prefix = 'u') =>
  Array.from({ length: n }, (_, i) => ({ user_id: `${prefix}-${i}`, guest_token_hash: null, score }));

beforeEach(async () => {
  vi.resetModules();
  state.rows = []; state.reads = 0;
  stats = await import('./ratingCommunity');
});

describe('ratingCommunityStats', () => {
  it('averages everyone\'s first test', async () => {
    state.rows = players(50, 1300);
    expect((await stats.ratingCommunityStats())?.average).toBe(1300);
  });

  it('shows nothing rather than a noisy average when there are too few tests', async () => {
    state.rows = players(10, 1500);
    expect(await stats.ratingCommunityStats()).toBeNull();
  });

  it('counts only each player\'s first test', async () => {
    state.rows = [...players(50, 1000), ...players(50, 2000)];
    expect((await stats.ratingCommunityStats())?.average).toBe(1000);
  });

  it('is cached, so a second look does not query again', async () => {
    state.rows = players(50, 1200);
    await stats.ratingCommunityStats();
    const reads = state.reads;
    await stats.ratingCommunityStats();
    expect(state.reads).toBe(reads);
  });
});
