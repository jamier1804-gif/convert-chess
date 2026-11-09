import { beforeEach, describe, expect, it, vi } from 'vitest';

let persist = true;
vi.mock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => persist }));
vi.mock('$lib/stores/progressSync', () => ({ pushProgress: vi.fn() }));
const { mergeReviewAccounts, readReviewAccounts, saveReviewAccount } = await import('./accounts');

const fakeStorage = (): Storage => {
  const data = new Map<string, string>();
  return { get length() { return data.size; }, clear: () => data.clear(), getItem: (k) => data.get(k) ?? null, key: (i) => [...data.keys()][i] ?? null, removeItem: (k) => { data.delete(k); }, setItem: (k, v) => { data.set(k, String(v)); } };
};
beforeEach(() => { persist = true; vi.stubGlobal('localStorage', fakeStorage()); vi.stubGlobal('sessionStorage', fakeStorage()); });

describe('saved review usernames', () => {
  it('remembers one name per site, and the site used last', () => {
    saveReviewAccount('lichess', ' magnus ');
    saveReviewAccount('chesscom', 'hikaru');
    const saved = readReviewAccounts();
    expect(saved).toMatchObject({ lichess: 'magnus', chesscom: 'hikaru', last: 'chesscom' });
  });
  it('changing a name replaces it, and an empty one forgets it', () => {
    saveReviewAccount('lichess', 'old_name');
    saveReviewAccount('lichess', 'new_name');
    expect(readReviewAccounts().lichess).toBe('new_name');
    saveReviewAccount('lichess', '   ');
    expect(readReviewAccounts().lichess).toBeUndefined();
  });
  it('keeps a signed-in player\'s names across visits, and a guest\'s only for the tab', () => {
    saveReviewAccount('lichess', 'kept');
    expect(localStorage.getItem('cc-review-accounts')).toContain('kept');
    persist = false;
    saveReviewAccount('chesscom', 'tabonly');
    expect(localStorage.getItem('cc-review-accounts')).not.toContain('tabonly');
    expect(sessionStorage.getItem('cc-review-accounts')).toContain('tabonly');
    expect(readReviewAccounts()).toMatchObject({ lichess: 'kept', chesscom: 'tabonly' });
  });
  it('carries over the single name the page used to keep', () => {
    localStorage.setItem('cc-review-account', JSON.stringify({ username: 'oldtimer', platform: 'chesscom' }));
    expect(readReviewAccounts()).toMatchObject({ chesscom: 'oldtimer', last: 'chesscom' });
  });
  it('trims silly input and survives broken storage', () => {
    saveReviewAccount('lichess', 'x'.repeat(100));
    expect(readReviewAccounts().lichess).toHaveLength(40);
    localStorage.setItem('cc-review-accounts', '{broken');
    sessionStorage.clear();
    expect(readReviewAccounts()).toEqual({});
  });
});

describe('two devices', () => {
  it('keeps the copy changed last, and fills in what the other lacks', () => {
    const phone = { lichess: 'a', at: '2026-11-01T10:00:00Z' };
    const laptop = { lichess: 'b', chesscom: 'c', at: '2026-11-02T10:00:00Z' };
    expect(mergeReviewAccounts(phone, laptop)).toMatchObject({ lichess: 'b', chesscom: 'c' });
    expect(mergeReviewAccounts(laptop, phone)).toMatchObject({ lichess: 'b', chesscom: 'c' });
    expect(mergeReviewAccounts(null, phone)).toEqual(phone);
    expect(mergeReviewAccounts(undefined, undefined)).toEqual({});
  });
});
