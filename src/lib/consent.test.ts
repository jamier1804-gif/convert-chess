import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAnalyticsConsent, retireOptionalAnalytics, setAnalyticsConsent } from './consent';

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, String(value))),
    removeItem: vi.fn((key: string) => values.delete(key)),
  };
}

describe('analytics consent', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', storage({ cc_anon_id: 'anon-1', cc_acq: '{}' }));
    vi.stubGlobal('sessionStorage', storage({ cc_session: '{}', 'cc-analytics-debug': '[]' }));
    vi.stubGlobal('window', {
      dataLayer: [{ event: 'page_view' }],
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal('document', { cookie: '_ga=old; _rdt_uuid=old' });
    vi.stubGlobal('location', { hostname: 'convertchess.com' });
    vi.stubGlobal('CustomEvent', class { constructor(public type: string) {} });
  });

  it('cannot be re-enabled by a legacy caller', () => {
    setAnalyticsConsent('accepted');
    expect(getAnalyticsConsent()).toBe('declined');
    expect(localStorage.removeItem).toHaveBeenCalledWith('cc_anon_id');
  });

  it('removes legacy analytics identifiers and cached events', () => {
    retireOptionalAnalytics();
    expect(getAnalyticsConsent()).toBe('declined');
    expect(localStorage.removeItem).toHaveBeenCalledWith('cc_anon_id');
    expect(localStorage.removeItem).toHaveBeenCalledWith('cc_acq');
    expect(sessionStorage.removeItem).toHaveBeenCalledWith('cc_session');
    expect(sessionStorage.removeItem).toHaveBeenCalledWith('cc-analytics-debug');
    expect((window as unknown as { dataLayer: unknown[] }).dataLayer).toEqual([]);
    expect(window.dispatchEvent).toHaveBeenCalled();
  });
});
