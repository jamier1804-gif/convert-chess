import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writable } from 'svelte/store';
import type { MyGames } from './types';

const state = vi.hoisted(() => ({ authedFetch: vi.fn() }));

vi.mock('$lib/authedFetch', () => ({ authedFetch: state.authedFetch }));
vi.mock('$lib/stores/auth', () => ({ currentUser: writable(null) }));
vi.mock('$lib/engine/sharedStockfish', () => ({ getSharedStockfish: () => ({ client: null, ready: Promise.resolve() }) }));
vi.mock('$lib/engine/stockfishClient', () => ({ createStockfishClient: () => null }));

const { recordGameResult } = await import('./client');

function games(): MyGames {
  return { id: 'games-1', scannedAt: '2026-10-01T00:00:00Z', account: null, positions: [], results: {} };
}

describe('recordGameResult', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    state.authedFetch.mockReset();
  });

  it('retries once after a 500 and succeeds on the second call', async () => {
    state.authedFetch
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('', { status: 200 }));
    const promise = recordGameResult(games(), 'pos-1', true);
    await vi.runAllTimersAsync();
    const updated = await promise;
    expect(state.authedFetch).toHaveBeenCalledTimes(2);
    expect(updated.results['pos-1'].correct).toBe(true);
  });

  it('does not retry a 404 — one call, no throw', async () => {
    state.authedFetch.mockResolvedValueOnce(new Response('', { status: 404 }));
    const updated = await recordGameResult(games(), 'pos-1', true);
    expect(state.authedFetch).toHaveBeenCalledTimes(1);
    expect(updated.results['pos-1'].correct).toBe(true);
  });

  it('never throws even when both attempts fail', async () => {
    state.authedFetch.mockResolvedValue(new Response('', { status: 500 }));
    const promise = recordGameResult(games(), 'pos-1', true);
    await vi.runAllTimersAsync();
    await expect(promise).resolves.toMatchObject({ results: { 'pos-1': { correct: true } } });
    expect(state.authedFetch).toHaveBeenCalledTimes(2);
  });

  afterEach(() => {
    vi.useRealTimers();
  });
});
