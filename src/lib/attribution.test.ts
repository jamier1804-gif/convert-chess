import { afterEach, describe, expect, it, vi } from 'vitest';
import { attributionFromSearch, landingAttribution, landingAttributionFromSearch, sanitizeAttribution, sanitizeLanding } from './attribution';

describe('checkout attribution', () => {
  it('accepts only the aff and UTM campaign fields', () => {
    expect(attributionFromSearch('?aff=Creator-One&utm_source=YouTube&utm_campaign=Launch&email=person@example.com')).toEqual({
      aff: 'creator-one', utm_source: 'youtube', utm_campaign: 'launch',
    });
  });

  it('rejects values that could be used to smuggle arbitrary personal data', () => {
    expect(sanitizeAttribution({ aff: 'person@example.com', utm_source: 'youtube', extra: 'secret' })).toEqual({ utm_source: 'youtube' });
  });
});

describe('landing attribution (kw/mt)', () => {
  it('keeps a real search term, unlike the slug-only utm validator', () => {
    expect(landingAttributionFromSearch('?utm_source=google&utm_medium=cpc&kw=chess+lessons&mt=b')).toEqual({
      utm_source: 'google', utm_medium: 'cpc', kw: 'chess lessons', mt: 'b',
    });
  });

  it('lowercases and strips control characters, same spirit as the utm cleaner', () => {
    expect(sanitizeLanding({ kw: 'Chess Lessons\u0007', mt: 'E' })).toEqual({ kw: 'chess lessons', mt: 'e' });
  });

  it('drops kw/mt the same way sanitizeAttribution drops unknown keys', () => {
    expect(sanitizeLanding({ utm_source: 'google', extra: 'secret' })).toEqual({ utm_source: 'google' });
  });
});

describe('landingAttribution sessionStorage round trip', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('captures once from the entry URL, then reuses the cached value on later calls', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {});
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    vi.stubGlobal('location', { search: '?utm_source=google&utm_medium=cpc&kw=chess+lessons&mt=b' });

    expect(landingAttribution()).toEqual({ utm_source: 'google', utm_medium: 'cpc', kw: 'chess lessons', mt: 'b' });

    // A later page's URL has no kw/mt at all — the cached landing value
    // must still be what's returned, not get wiped by the (now-empty) search.
    vi.stubGlobal('location', { search: '' });
    expect(landingAttribution()).toEqual({ utm_source: 'google', utm_medium: 'cpc', kw: 'chess lessons', mt: 'b' });
  });
});
