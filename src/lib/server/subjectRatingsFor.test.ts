import { beforeEach, describe, expect, it, vi } from 'vitest';

// A stand-in for the table that records which columns were asked for, and
// refuses `subject` the way Postgres does before the migration is applied.
const state = vi.hoisted(() => ({ columns: [] as string[], hasSubjectColumn: true, rows: [] as Record<string, unknown>[] }));

vi.mock('$app/environment', () => ({ dev: true, browser: false }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => {
      let columns = '';
      const builder: any = {
        select: (c: string) => { columns = c; state.columns.push(c); return builder; },
        eq: () => builder, not: () => builder, order: () => builder, limit: () => builder,
        then: (resolve: (value: unknown) => unknown) => resolve(
          columns.includes('subject') && !state.hasSubjectColumn
            ? { data: null, error: { message: 'column level_exams.subject does not exist' } }
            : { data: state.rows.map((r) => (columns.includes('subject') ? r : { ...r, subject: undefined })), error: null },
        ),
      };
      return builder;
    },
  }),
}));

const { subjectRatingsFor } = await import('./levelExams');
const owner = { userId: 'user-1', guestHash: null };
const finished = (score: number, subject?: string) => ({ kind: 'rating', score, finished_at: '2026-11-09T10:00:00.000Z', ...(subject ? { subject } : {}) });

beforeEach(() => { state.columns = []; state.hasSubjectColumn = true; state.rows = []; });

describe('subjectRatingsFor', () => {
  it('reads the subject column and gives each subject its own level', async () => {
    state.rows = [finished(1300, 'endgames'), finished(1800, 'tactics')];
    const ratings = await subjectRatingsFor(owner);
    expect(ratings.find((r) => r.subject === 'endgames')?.rating).toBe(1300);
    expect(ratings.find((r) => r.subject === 'tactics')?.rating).toBe(1800);
  });

  it('still works before the subject migration is applied, counting every test as endgames', async () => {
    state.hasSubjectColumn = false;
    state.rows = [finished(1250)];
    const ratings = await subjectRatingsFor(owner);
    expect(state.columns).toEqual(['kind, score, finished_at, subject', 'kind, score, finished_at']);
    expect(ratings.find((r) => r.subject === 'endgames')).toMatchObject({ rating: 1250, tests: 1 });
  });

  it('returns every subject, unrated, for someone with no identity at all', async () => {
    const ratings = await subjectRatingsFor({ userId: null, guestHash: null });
    expect(ratings).toHaveLength(4);
    expect(ratings.every((r) => r.rating === null)).toBe(true);
    expect(state.columns).toEqual([]);
  });
});
