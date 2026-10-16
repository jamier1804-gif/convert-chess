import { describe, expect, it, vi } from 'vitest';
import { AbortedError, backoffDelay, fetchWithReconnect, isRetryableStatus } from './retry';

const response = (status: number) => new Response('{}', { status });
const noSleep = vi.fn(async () => {});

describe('backoffDelay', () => {
  it('doubles from 1s and caps at 15s', () => {
    const none = () => 0;
    expect([0, 1, 2, 3, 4, 5, 10].map((attempt) => backoffDelay(attempt, none)))
      .toEqual([1000, 2000, 4000, 8000, 15000, 15000, 15000]);
  });

  it('adds at most 20% jitter', () => {
    expect(backoffDelay(0, () => 1)).toBe(1200);
  });
});

describe('isRetryableStatus', () => {
  it('retries rate limits and server errors only', () => {
    expect([429, 500, 502, 503, 504].every(isRetryableStatus)).toBe(true);
    expect([200, 400, 403, 404].some(isRetryableStatus)).toBe(false);
  });
});

describe('fetchWithReconnect', () => {
  it('returns the first good response without waiting', async () => {
    const request = vi.fn(async () => response(200));
    const onRetry = vi.fn();
    expect((await fetchWithReconnect(request, { onRetry, sleep: noSleep })).status).toBe(200);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('retries network errors and 503s, then reports recovery', async () => {
    const queue: Array<() => Promise<Response>> = [
      async () => { throw new TypeError('offline'); },
      async () => response(503),
      async () => response(200),
    ];
    const request = vi.fn(() => queue.shift()!());
    const onRetry = vi.fn();
    const onRecovered = vi.fn();
    const result = await fetchWithReconnect(request, { onRetry, onRecovered, sleep: noSleep, random: () => 0 });
    expect(result.status).toBe(200);
    expect(onRetry.mock.calls).toEqual([[1, 1000], [2, 2000]]);
    expect(onRecovered).toHaveBeenCalledOnce();
  });

  it('hands back client errors instead of retrying', async () => {
    const request = vi.fn(async () => response(400));
    expect((await fetchWithReconnect(request, { sleep: noSleep })).status).toBe(400);
    expect(request).toHaveBeenCalledOnce();
  });

  it('stops when aborted', async () => {
    const controller = new AbortController();
    const request = vi.fn(async () => { controller.abort(); return response(503); });
    await expect(fetchWithReconnect(request, { signal: controller.signal })).rejects.toBeInstanceOf(AbortedError);
  });
});
