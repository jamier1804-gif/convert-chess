import { describe, it, expect, beforeEach } from 'vitest';
import { cachePack, cachedPack, cacheResults, clearCachedPack } from './cache';
import type { TrainingPack } from './types';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const pack = {
  id: 'p1', createdAt: '', expiresAt: '', platform: null, username: null,
  speeds: [], weakness: 'rook', drills: [], results: {},
} as unknown as TrainingPack;

describe('cached pack', () => {
  beforeEach(() => store.clear());

  it('only hands a user their own pack', () => {
    cachePack('u1', pack);
    expect(cachedPack('u1')?.pack?.id).toBe('p1');
    expect(cachedPack('u2')).toBeNull();
    expect(cachedPack()?.userId).toBe('u1');
  });

  it('remembers that a user has no pack yet', () => {
    cachePack('u1', null);
    expect(cachedPack('u1')).toEqual({ userId: 'u1', pack: null });
  });

  it('follows recorded results for the same pack only', () => {
    cachePack('u1', pack);
    const results = { d1: { correct: true, at: 'now' } };
    cacheResults('other', results);
    expect(cachedPack('u1')?.pack?.results).toEqual({});
    cacheResults('p1', results);
    expect(cachedPack('u1')?.pack?.results).toEqual(results);
  });

  it('is gone after sign-out', () => {
    cachePack('u1', pack);
    clearCachedPack();
    expect(cachedPack()).toBeNull();
  });
});
