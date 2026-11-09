import { describe, expect, it, vi } from 'vitest';
import { FREE_GAME_REVIEWS_PER_DAY } from '$lib/limits';

const getUser = vi.fn();
const enforce = vi.fn();
vi.mock('$lib/server/auth', () => ({ getUserFromRequest: (...a: unknown[]) => getUser(...a) }));
vi.mock('$lib/server/quotas', async () => {
  // The real tier table, without the database client behind it.
  const limits = await import('$lib/limits');
  return {
    enforceQuota: (...a: unknown[]) => enforce(...a),
    LIMITS: {
      free: { game_review: { kind: 'daily', limit: limits.FREE_GAME_REVIEWS_PER_DAY } },
      premium: { game_review: { kind: 'unlimited', limit: 0 } },
    },
  };
});
const { POST } = await import('../../routes/api/review/start/+server');
const call = () => (POST as unknown as (event: unknown) => Promise<Response>)({ request: new Request('http://x', { method: 'POST' }) });

describe('game review allowance', () => {
  it('gives a free account one full review a day', () => {
    expect(FREE_GAME_REVIEWS_PER_DAY).toBe(1);
  });

  it('lets a guest through, because the browser keeps their one review', async () => {
    getUser.mockResolvedValue(null);
    const body = await (await call()).json();
    expect(body).toEqual({ ok: true, guest: true });
    expect(enforce).not.toHaveBeenCalled();
  });

  it('counts a signed-in account against the review quota', async () => {
    getUser.mockResolvedValue({ id: 'u1' });
    enforce.mockResolvedValue({ allowed: true, tier: 'free', used: 1, limit: 1 });
    const body = await (await call()).json();
    expect(enforce).toHaveBeenCalledWith({ userId: 'u1', endpoint: 'game_review' });
    expect(body).toMatchObject({ ok: true, tier: 'free', used: 1, limit: 1 });
  });

  it("passes the refusal on when today's free review is spent", async () => {
    getUser.mockResolvedValue({ id: 'u1' });
    enforce.mockRejectedValue(Object.assign(new Error('quota'), { status: 429 }));
    await expect(call()).rejects.toMatchObject({ status: 429 });
  });
});
