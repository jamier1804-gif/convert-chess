import { beforeEach, describe, expect, it, vi } from 'vitest';

// H2 ("Leaderboard scores can be forged") also covers practice_attempts: the
// client can send any user_id/failedAtPly it likes. This locks in that the
// handler never trusts the body for identity, and that failedAtPly is
// strictly validated before it ever reaches the insert.

const state = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
  user: null as { id: string; email: string | null } | null,
  position: { data: null as { id: string } | null, error: null as { message: string } | null },
  insert: vi.fn(),
}));

vi.mock('$env/dynamic/private', () => ({ env: state.env }));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service-key' }));

const positionsTable: Record<string, (...args: never[]) => unknown> = {};
positionsTable.select = () => positionsTable;
positionsTable.eq = () => positionsTable;
positionsTable.maybeSingle = async () => state.position;

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => {
      if (table === 'practice_positions') return positionsTable;
      if (table === 'practice_attempts') return { insert: state.insert };
      throw new Error(`unexpected table: ${table}`);
    },
  }),
}));

vi.mock('$lib/server/auth', () => ({
  getUserFromRequest: async () => state.user,
}));

const { POST } = await import('./+server');

function request(body: unknown): Request {
  return new Request('https://convertchess.com/api/practice/lucena/attempt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  state.env.LUCENA_PRACTICE_ENABLED = '1';
  state.user = { id: 'user-1', email: null };
  state.position = { data: { id: 'pos-1' }, error: null };
  state.insert.mockReset().mockResolvedValue({ error: null });
});

describe('POST /api/practice/lucena/attempt', () => {
  it('reports unsaved for an unauthenticated request, without inserting', async () => {
    state.user = null;
    const res = await POST({ request: request({ positionId: 'pos-1', success: true }) } as never);
    await expect(res.json()).resolves.toEqual({ saved: false });
    expect(state.insert).not.toHaveBeenCalled();
  });

  it('ignores a forged user_id in the body — the insert always uses the session user', async () => {
    const res = await POST({ request: request({ positionId: 'pos-1', success: true, user_id: 'someone-else' }) } as never);
    expect(res.status).toBe(200);
    expect(state.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'user-1' }));
  });

  it('rejects malformed positionId/success types with 400', async () => {
    expect((await POST({ request: request({ positionId: 123, success: true }) } as never)).status).toBe(400);
    expect((await POST({ request: request({ positionId: 'pos-1', success: 'yes' }) } as never)).status).toBe(400);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it.each([0, 81, 1.5, '3'])('stores an out-of-range failedAtPly (%p) as null', async (failedAtPly) => {
    await POST({ request: request({ positionId: 'pos-1', success: false, failedAtPly }) } as never);
    expect(state.insert).toHaveBeenCalledWith(expect.objectContaining({ failed_at_ply: null }));
  });

  it('forces failed_at_ply to null when success is true, even if the body supplies one', async () => {
    await POST({ request: request({ positionId: 'pos-1', success: true, failedAtPly: 40 }) } as never);
    expect(state.insert).toHaveBeenCalledWith(expect.objectContaining({ failed_at_ply: null }));
  });

  it('returns 404 and makes no insert for an unknown or unapproved position', async () => {
    state.position = { data: null, error: null };
    const res = await POST({ request: request({ positionId: 'nope', success: true }) } as never);
    expect(res.status).toBe(404);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it('saves a valid attempt', async () => {
    const res = await POST({ request: request({ positionId: 'pos-1', success: false, failedAtPly: 12 }) } as never);
    await expect(res.json()).resolves.toEqual({ saved: true });
    expect(state.insert).toHaveBeenCalledWith({
      user_id: 'user-1',
      position_id: 'pos-1',
      success: false,
      failed_at_ply: 12,
    });
  });
});
