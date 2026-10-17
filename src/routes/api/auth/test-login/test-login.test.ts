import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
  signInWithPassword: vi.fn(),
}));

vi.mock('$env/dynamic/private', () => ({ env: state.env }));
vi.mock('$env/static/public', () => ({
  PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
  PUBLIC_SUPABASE_ANON_KEY: 'anon-key',
}));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { signInWithPassword: state.signInWithPassword },
  }),
}));

const { POST } = await import('./+server');

function request(email: string, password: string): Request {
  return new Request('https://convertchess.com/api/auth/test-login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

beforeEach(() => {
  state.env.TEST_ACCOUNT_EMAILS = 'bot@example.com';
  state.signInWithPassword.mockReset();
});

describe('test account password login', () => {
  it('rejects accounts outside the allowlist before contacting Supabase', async () => {
    const response = await POST({ request: request('customer@example.com', 'secret') } as never);
    expect(response.status).toBe(401);
    expect(state.signInWithPassword).not.toHaveBeenCalled();
  });

  it('returns the same generic error for a bad password', async () => {
    state.signInWithPassword.mockResolvedValue({ data: { session: null }, error: new Error('bad password') });
    const response = await POST({ request: request('BOT@example.com', 'wrong') } as never);
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: 'Invalid test account email or password.' });
  });

  it('returns session tokens for an allowed valid account', async () => {
    state.signInWithPassword.mockResolvedValue({
      data: { session: { access_token: 'access', refresh_token: 'refresh' } },
      error: null,
    });
    const response = await POST({ request: request('bot@example.com', 'correct') } as never);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ accessToken: 'access', refreshToken: 'refresh' });
  });
});
