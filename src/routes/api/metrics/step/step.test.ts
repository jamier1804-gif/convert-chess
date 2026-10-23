import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn(async (_fn: string, _args: unknown) => ({ error: null }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ rpc: (fn: string, args: unknown) => rpc(fn, args) }),
}));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('$lib/server/rateLimit', () => ({ checkRateLimit: () => true }));

const { POST } = await import('./+server');

function post(body: unknown) {
  const request = new Request('https://convertchess.com/api/metrics/step', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return POST({ request, getClientAddress: () => '127.0.0.1' } as never) as Promise<Response>;
}

beforeEach(() => {
  rpc.mockReset().mockResolvedValue({ error: null });
});

describe('POST /api/metrics/step', () => {
  it('counts journey_path_viewed with its campaign', async () => {
    const res = await post({ step: 'journey_path_viewed', campaign: 'endgame_elo_01' });
    expect(res.status).toBe(204);
    expect(rpc).toHaveBeenCalledWith('increment_funnel_step', { p_step: 'journey_path_viewed', p_campaign: 'endgame_elo_01' });
  });

  it('counts rating_test_journey_clicked with its campaign', async () => {
    const res = await post({ step: 'rating_test_journey_clicked', campaign: 'endgame_elo_01' });
    expect(res.status).toBe(204);
    expect(rpc).toHaveBeenCalledWith('increment_funnel_step', { p_step: 'rating_test_journey_clicked', p_campaign: 'endgame_elo_01' });
  });

  it('never counts an unknown step', async () => {
    const res = await post({ step: 'not_a_step', campaign: 'endgame_elo_01' });
    expect(res.status).toBe(204);
    expect(rpc).not.toHaveBeenCalled();
  });
});
