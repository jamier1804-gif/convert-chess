import { beforeEach, describe, expect, it, vi } from 'vitest';

// H2 ("Leaderboard scores can be forged"): the client can send any mode,
// score, log or user_id it likes. This locks in that the handler never
// trusts any of them — the authenticated session decides the user, and
// verifyRun (not the request body) decides the score.

const state = vi.hoisted(() => ({
  user: null as { id: string; email: string | null } | null,
  parseAndVerify: vi.fn(),
  redeemArcadeToken: vi.fn(),
  verifyRun: vi.fn(),
  insert: vi.fn(),
  profile: null as { leaderboard_opt_in: boolean; username: string; avatar_piece: string | null } | null,
}));

vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service-key' }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => {
      if (table === 'profiles') {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.profile }) }) }) };
      }
      if (table === 'arcade_scores') {
        return { insert: state.insert };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  }),
}));

vi.mock('$lib/server/auth', () => ({
  requireUser: async () => {
    if (!state.user) {
      const { error } = await import('@sveltejs/kit');
      throw error(401, 'Authentication required');
    }
    return state.user;
  },
}));

vi.mock('$lib/server/arcadeToken', () => ({
  VALID_ARCADE_MODES: new Set(['mate-rush', 'safe-or-blunder']),
  MODE_MAX_SCORE: { 'mate-rush': 1000 },
  parseAndVerify: state.parseAndVerify,
  redeemArcadeToken: state.redeemArcadeToken,
}));

vi.mock('$lib/server/arcade/verifyRun', () => ({ verifyRun: state.verifyRun }));
vi.mock('$lib/server/arcade/context', () => ({ verifyContext: () => ({}) }));

const { POST } = await import('./+server');

function request(body: unknown): Request {
  return new Request('https://convertchess.com/api/arcade/score', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  state.user = { id: 'user-1', email: null };
  state.parseAndVerify.mockReset().mockReturnValue({ mode: 'mate-rush', userId: 'user-1', jti: 'jti-1', iat: Date.now() });
  state.redeemArcadeToken.mockReset().mockResolvedValue(true);
  state.verifyRun.mockReset().mockResolvedValue({ ok: true, score: 100, accuracy: 90, bestCombo: 3 });
  state.insert.mockReset().mockResolvedValue({ error: null });
  state.profile = { leaderboard_opt_in: true, username: 'Player', avatar_piece: '♞' };
});

describe('POST /api/arcade/score', () => {
  it('keeps five-position and legacy Safe or Blunder scores separate', async () => {
    await POST({ request: request({ mode: 'safe-or-blunder', sessionToken: 't', log: { format: 'five', answers: [] } }) } as never);
    expect(state.insert).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'safe-or-blunder-five' }));
    await POST({ request: request({ mode: 'safe-or-blunder', sessionToken: 't', log: { answers: [] } }) } as never);
    expect(state.insert).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'safe-or-blunder' }));
  });
  it('rejects unauthenticated requests before touching the database', async () => {
    state.user = null;
    await expect(POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never)).rejects.toMatchObject({ status: 401 });
    expect(state.insert).not.toHaveBeenCalled();
  });

  it('ignores a forged user_id in the body — the insert always uses the authenticated session user', async () => {
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {}, user_id: 'someone-else' }) } as never);
    expect(res.status).toBe(200);
    expect(state.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'user-1' }));
  });

  it('rejects a session token issued for a different user with 403', async () => {
    state.parseAndVerify.mockReturnValue(null);
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never);
    expect(res.status).toBe(403);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it('ignores a forged score in the body — score always comes from verifyRun', async () => {
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {}, score: 999999 }) } as never);
    await expect(res.json()).resolves.toMatchObject({ score: 100 });
  });

  it('clamps a verifyRun score above MODE_MAX_SCORE', async () => {
    state.verifyRun.mockResolvedValue({ ok: true, score: 5000, accuracy: 100, bestCombo: 10 });
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never);
    await expect(res.json()).resolves.toMatchObject({ score: 1000 });
    expect(state.insert).toHaveBeenCalledWith(expect.objectContaining({ score: 1000 }));
  });

  it('rejects an unverifiable run with 422 and makes no insert', async () => {
    state.verifyRun.mockResolvedValue({ ok: false, reason: 'bad start position' });
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never);
    expect(res.status).toBe(422);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it('rejects an unknown mode before ever checking the token', async () => {
    const res = await POST({ request: request({ mode: 'not-a-mode', sessionToken: 't', log: {} }) } as never);
    expect(res.status).toBe(400);
    expect(state.parseAndVerify).not.toHaveBeenCalled();
  });

  it('rejects a reused (already-redeemed) session token with 403', async () => {
    state.redeemArcadeToken.mockResolvedValue(false);
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never);
    expect(res.status).toBe(403);
    expect(state.insert).not.toHaveBeenCalled();
  });

  it('publishes to the leaderboard when the player has opted in, inserting exactly one row', async () => {
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never);
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, published: true, score: 100 });
    expect(state.insert).toHaveBeenCalledTimes(1);
    expect(state.insert).toHaveBeenCalledWith({
      user_id: 'user-1',
      mode: 'mate-rush',
      username: 'Player',
      avatar_piece: '♞',
      score: 100,
      accuracy: 90,
      best_combo: 3,
    });
  });

  it('does not publish or insert when the player has not opted into the leaderboard', async () => {
    state.profile = { leaderboard_opt_in: false, username: 'Player', avatar_piece: '♞' };
    const res = await POST({ request: request({ mode: 'mate-rush', sessionToken: 't', log: {} }) } as never);
    await expect(res.json()).resolves.toEqual({ ok: true, published: false, score: 100 });
    expect(state.insert).not.toHaveBeenCalled();
  });
});
