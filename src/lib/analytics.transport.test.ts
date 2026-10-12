// Delivery of first-party analytics events: consent gate, sending on page
// hide without waiting for auth, retries, and de-duplication ids.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type AuthCallback = (event: string, session: { access_token: string } | null) => void;
let authCallback: AuthCallback | null = null;

vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      // A sign-in still being restored: never settles. Sending must not wait on it.
      getSession: () => new Promise(() => {}),
      onAuthStateChange: (cb: AuthCallback) => {
        authCallback = cb;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
  },
}));
// Tests run with import.meta.env.DEV, where sending is off unless forced.
vi.mock('$env/dynamic/public', () => ({ env: { PUBLIC_ANALYTICS_FORCE_SEND: '1' } }));

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

let fetchMock: ReturnType<typeof vi.fn>;

async function load(consent: 'accepted' | 'declined' | null) {
  vi.resetModules();
  authCallback = null;
  vi.stubGlobal('localStorage', storage(consent ? { cc_analytics_consent: consent } : {}));
  vi.stubGlobal('sessionStorage', storage());
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible', referrer: '' }));
  vi.stubGlobal('location', { pathname: '/safe-or-blunder', search: '?utm_source=reddit&utm_medium=paid&utm_campaign=c1&code=X', href: 'https://convertchess.com/safe-or-blunder' });
  fetchMock = vi.fn(async () => ({ status: 200 }) as Response);
  vi.stubGlobal('fetch', fetchMock);
  const analytics = await import('./analytics');
  const consentModule = await import('./consent');
  return { ...analytics, ...consentModule };
}

function sentEvents(call = 0): Array<Record<string, any>> {
  return JSON.parse((fetchMock.mock.calls[call][1] as RequestInit).body as string).events;
}
function sentHeaders(call = 0): Record<string, string> {
  return (fetchMock.mock.calls[call][1] as RequestInit).headers as Record<string, string>;
}
const hidePage = () => window.dispatchEvent(new Event('pagehide'));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('analytics delivery', () => {
  it('sends nothing and creates no id without consent', async () => {
    const { track } = await load(null);
    track('home_viewed');
    hidePage();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem('cc_anon_id')).toBeNull();
  });

  it('sends on page hide straight away, without waiting for a slow sign-in check', async () => {
    const { track } = await load('accepted');
    track('activation_started');
    hidePage(); // no await: the request must be handed over synchronously
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/analytics');
    expect((fetchMock.mock.calls[0][1] as RequestInit).keepalive).toBe(true);
    expect(sentHeaders().Authorization).toBeUndefined();
    expect(sentEvents()[0]).toMatchObject({ event: 'activation_started' });
    expect(sentEvents()[0].event_id).toMatch(/^[A-Za-z0-9-]{8,64}$/);
  });

  it('attaches the signed-in token it already has, kept fresh by auth events', async () => {
    const { track } = await load('accepted');
    track('pricing_viewed');
    authCallback!('SIGNED_IN', { access_token: 'tok-1' });
    authCallback!('TOKEN_REFRESHED', { access_token: 'tok-2' });
    hidePage();
    expect(sentHeaders().Authorization).toBe('Bearer tok-2');
  });

  it('retries a failed batch with the same event ids, at most three times in all', async () => {
    const { track } = await load('accepted');
    fetchMock.mockImplementation(async () => ({ status: 500 }) as Response);
    track('activation_completed');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const ids = [0, 1, 2].map((i) => sentEvents(i)[0].event_id);
    expect(new Set(ids).size).toBe(1);
  });

  it('retries after a network error, then stops once delivered', async () => {
    const { track } = await load('accepted');
    fetchMock.mockImplementationOnce(async () => { throw new TypeError('network'); });
    track('home_viewed');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentEvents(1)[0].event_id).toBe(sentEvents(0)[0].event_id);
  });

  it('does not retry a request the server refused', async () => {
    const { track } = await load('accepted');
    fetchMock.mockImplementation(async () => ({ status: 403 }) as Response);
    track('home_viewed');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('drops pending retries when consent is withdrawn', async () => {
    const { track, setAnalyticsConsent } = await load('accepted');
    fetchMock.mockImplementation(async () => ({ status: 500 }) as Response);
    track('home_viewed');
    await vi.advanceTimersByTimeAsync(3_000); // first attempt (900 ms + up to 1.5 s for auth) sent and failed
    expect(fetchMock).toHaveBeenCalledTimes(1);
    setAnalyticsConsent('declined');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('hands page-hide sends to the browser as same-origin keepalive requests', async () => {
    const { track } = await load('accepted');
    track('home_viewed');
    hidePage();
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init).toMatchObject({ method: 'POST', keepalive: true, credentials: 'same-origin' });
    // Keepalive bodies share a 64 KB browser quota: batches stay small.
    expect((init.body as string).length).toBeLessThan(16_000);
  });

  it('never sends events that were queued but not yet sent when consent is withdrawn', async () => {
    const { track, setAnalyticsConsent } = await load('accepted');
    track('home_viewed');
    track('activation_started');
    setAnalyticsConsent('declined'); // before the batching timer fires
    hidePage();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends nothing if consent is withdrawn while a send is waiting for sign-in', async () => {
    const { track, setAnalyticsConsent } = await load('accepted');
    track('home_viewed');
    await vi.advanceTimersByTimeAsync(1_000); // timer fired; now waiting up to 1.5 s for auth
    setAnalyticsConsent('declined');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('records and sends nothing after consent is withdrawn, and does not recreate the id', async () => {
    const { track, trackLanding, setAnalyticsConsent } = await load('accepted');
    setAnalyticsConsent('declined');
    track('pricing_viewed');
    trackLanding();
    hidePage();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorage.getItem('cc_anon_id')).toBeNull();
  });

  it('sends the landing view immediately, with the landing URL’s utm tags only', async () => {
    const { trackLanding } = await load('accepted');
    trackLanding();
    authCallback!('INITIAL_SESSION', null); // auth settles; no batching timer involved
    await Promise.resolve(); await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [landing] = sentEvents();
    expect(landing.event).toBe('landing_page_view');
    expect(landing.props).toMatchObject({ landing_path: '/safe-or-blunder', utm: { source: 'reddit', medium: 'paid', campaign: 'c1' } });
    expect(JSON.stringify(landing)).not.toContain('code');
  });

  it('still delivers the landing, once, if the page is hidden while auth is being restored', async () => {
    const { trackLanding } = await load('accepted');
    trackLanding();
    hidePage();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentEvents()[0].event).toBe('landing_page_view');
  });

  it('records a landing when consent is given mid-visit, and only once per tab', async () => {
    const { setAnalyticsConsent, trackLanding } = await load(null);
    setAnalyticsConsent('accepted');
    authCallback!('INITIAL_SESSION', null);
    await vi.advanceTimersByTimeAsync(2_000);
    trackLanding();
    await vi.advanceTimersByTimeAsync(2_000);
    const landings = fetchMock.mock.calls.flatMap((_c, i) => sentEvents(i)).filter((e) => e.event === 'landing_page_view');
    expect(landings).toHaveLength(1);
  });
});
