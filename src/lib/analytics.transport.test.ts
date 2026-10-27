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

describe('retired visitor analytics', () => {
  it('does not send or create an id, even for a browser with legacy consent', async () => {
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

    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem('cc_anon_id')).toBeNull();
  });
});
