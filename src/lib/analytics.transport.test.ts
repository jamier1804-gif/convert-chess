import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({
  supabase: { auth: { onAuthStateChange: vi.fn() } },
}));
vi.mock('$env/dynamic/public', () => ({ env: { PUBLIC_ANALYTICS_FORCE_SEND: '1' } }));

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
});

describe('aggregate product analytics', () => {
  it('sends aggregate-only events without creating an id', async () => {
    vi.stubGlobal('localStorage', storage({ cc_analytics_consent: 'accepted' }));
    vi.stubGlobal('sessionStorage', storage());
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('document', Object.assign(new EventTarget(), { referrer: '' }));
    vi.stubGlobal('location', { pathname: '/', search: '', href: 'https://convertchess.com/' });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { track, trackLanding } = await import('./analytics');
    track('home_viewed');
    trackLanding();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls) {
      const body = JSON.parse(init.body);
      expect(body).not.toHaveProperty('anonymous_id');
      expect(body).not.toHaveProperty('session_id');
      expect(body).not.toHaveProperty('user_id');
      expect(body).not.toHaveProperty('props');
    }
    expect(localStorage.getItem('cc_anon_id')).toBeNull();
  });

  it('honours the privacy-page opt-out', async () => {
    vi.stubGlobal('localStorage', storage({ cc_aggregate_metrics: 'off' }));
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('document', Object.assign(new EventTarget(), { referrer: '' }));
    vi.stubGlobal('location', { pathname: '/', search: '', href: 'https://convertchess.com/' });
    vi.stubGlobal('navigator', { doNotTrack: '0' });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { track } = await import('./analytics');
    track('home_viewed');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
