import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseLandingCampaign } from './funnelCount';

describe('chooseLandingCampaign', () => {
  it('prefers the current URL utm_campaign', () => {
    expect(chooseLandingCampaign('?utm_campaign=google_search_01', 'old_campaign')).toBe('google_search_01');
  });

  it('falls back to the stored landing campaign when the URL has none', () => {
    expect(chooseLandingCampaign('', 'google_search_01')).toBe('google_search_01');
    expect(chooseLandingCampaign('?utm_source=google', 'google_search_01')).toBe('google_search_01');
  });

  it('is (none) when neither the URL nor storage has a campaign', () => {
    expect(chooseLandingCampaign('', undefined)).toBe('(none)');
    expect(chooseLandingCampaign('', null)).toBe('(none)');
  });
});

describe('landingCampaign (module-cached, reads window/location)', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('uses the URL utm_campaign when present', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {} });
    vi.stubGlobal('location', { search: '?utm_campaign=google_search_01' });

    const { landingCampaign } = await import('./funnelCount');
    expect(landingCampaign()).toBe('google_search_01');
  });

  it('falls back to the sessionStorage-backed landing attribution across the OAuth round trip', async () => {
    const store = new Map<string, string>([
      ['cc_landing_attribution', JSON.stringify({ utm_campaign: 'google_search_01' })],
    ]);
    vi.stubGlobal('window', {});
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    // The page OAuth returns to has no utm params at all.
    vi.stubGlobal('location', { search: '' });

    const { landingCampaign } = await import('./funnelCount');
    expect(landingCampaign()).toBe('google_search_01');
  });

  it('is (none) when the URL and storage both have no campaign', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {} });
    vi.stubGlobal('location', { search: '' });

    const { landingCampaign } = await import('./funnelCount');
    expect(landingCampaign()).toBe('(none)');
  });

  it('never throws: falls back to (none) or the URL value if storage access throws', async () => {
    vi.doMock('./attribution', () => ({
      landingAttribution: () => {
        throw new Error('storage disabled');
      },
    }));
    vi.stubGlobal('window', {});
    vi.stubGlobal('location', { search: '' });

    const { landingCampaign } = await import('./funnelCount');
    expect(landingCampaign()).toBe('(none)');
    vi.doUnmock('./attribution');
  });

  it('never throws: keeps the URL campaign even if storage access throws', async () => {
    vi.doMock('./attribution', () => ({
      landingAttribution: () => {
        throw new Error('storage disabled');
      },
    }));
    vi.stubGlobal('window', {});
    vi.stubGlobal('location', { search: '?utm_campaign=google_search_01' });

    const { landingCampaign } = await import('./funnelCount');
    expect(landingCampaign()).toBe('google_search_01');
    vi.doUnmock('./attribution');
  });
});
