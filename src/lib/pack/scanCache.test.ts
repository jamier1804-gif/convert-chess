import { describe, it, expect, beforeEach } from 'vitest';
import { accountKey, clearScanProgress, loadScanProgress, saveScanProgress, unfinishedScan } from './scanCache';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

describe('scan progress', () => {
  beforeEach(() => store.clear());
  const key = accountKey('lichess', 'Jammy', ['rapid', 'blitz']);

  it('keys by account, case and speed order aside', () => {
    expect(key).toBe(accountKey('lichess', 'jammy ', ['blitz', 'rapid']));
    expect(key).not.toBe(accountKey('chesscom', 'jammy', ['blitz', 'rapid']));
  });

  it('resumes only the same account, within a day', () => {
    const now = Date.now();
    saveScanProgress({ account: key, savedAt: now, candidates: [], scanned: { a: null } });
    expect(loadScanProgress(key, now)?.scanned).toEqual({ a: null });
    expect(loadScanProgress(accountKey('lichess', 'other', ['blitz']), now)).toBeNull();
    expect(loadScanProgress(key, now + 25 * 3_600_000)).toBeNull();
    expect(unfinishedScan(now)).toEqual({ platform: 'lichess', username: 'jammy', speeds: ['blitz', 'rapid'] });
    clearScanProgress();
    expect(unfinishedScan(now)).toBeNull();
  });
});
