import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_DAY_GAME_REVIEWS, FREE_GAME_REVIEWS_PER_DAY, gameReviewsAllowed } from '$lib/limits';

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
beforeEach(() => { enforce.mockReset(); getUser.mockReset(); });
const call = () => (POST as unknown as (event: unknown) => Promise<Response>)({ request: new Request('http://x', { method: 'POST' }) });

describe('the day-one extra review', () => {
  const now = new Date('2026-11-09T12:00:00Z');
  it('gives two in the first 24 hours and one after', () => {
    expect(gameReviewsAllowed('2026-11-09T09:00:00Z', now)).toBe(FIRST_DAY_GAME_REVIEWS);
    expect(gameReviewsAllowed('2026-11-08T12:30:00Z', now)).toBe(FIRST_DAY_GAME_REVIEWS);
    expect(gameReviewsAllowed('2026-11-08T11:59:00Z', now)).toBe(FREE_GAME_REVIEWS_PER_DAY);
    expect(gameReviewsAllowed('2026-10-01T00:00:00Z', now)).toBe(FREE_GAME_REVIEWS_PER_DAY);
  });
  it('treats an unknown or future start as an ordinary day', () => {
    expect(gameReviewsAllowed(null, now)).toBe(FREE_GAME_REVIEWS_PER_DAY);
    expect(gameReviewsAllowed('nonsense', now)).toBe(FREE_GAME_REVIEWS_PER_DAY);
    expect(gameReviewsAllowed('2027-01-01T00:00:00Z', now)).toBe(FREE_GAME_REVIEWS_PER_DAY);
  });
  it('asks the server for two on a new account', async () => {
    getUser.mockResolvedValue({ id: 'new', createdAt: new Date(Date.now() - 3600_000).toISOString() });
    enforce.mockResolvedValue({ allowed: true, tier: 'free', used: 1, limit: 2 });
    await call();
    expect(enforce).toHaveBeenLastCalledWith({ userId: 'new', endpoint: 'game_review', limitOverride: FIRST_DAY_GAME_REVIEWS });
  });
});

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
    getUser.mockResolvedValue({ id: 'u1', createdAt: '2020-01-01T00:00:00Z' });
    enforce.mockResolvedValue({ allowed: true, tier: 'free', used: 1, limit: 1 });
    const body = await (await call()).json();
    expect(enforce).toHaveBeenCalledWith({ userId: 'u1', endpoint: 'game_review', limitOverride: FREE_GAME_REVIEWS_PER_DAY });
    expect(body).toMatchObject({ ok: true, tier: 'free', used: 1, limit: 1 });
  });

  it("passes the refusal on when today's free review is spent", async () => {
    getUser.mockResolvedValue({ id: 'u1' });
    enforce.mockRejectedValue(Object.assign(new Error('quota'), { status: 429 }));
    await expect(call()).rejects.toMatchObject({ status: 429 });
  });
});
