// Delivery of the anonymous funnel counts (see $lib/funnelCount.ts): no
// identifying data leaves the browser, sendBeacon is preferred over fetch,
// and countStepOnce never double-sends within a page load.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/environment', () => ({ browser: true, dev: false }));

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    get size() { return values.size; },
  };
}

let sendBeaconMock: ReturnType<typeof vi.fn>;
let fetchMock: ReturnType<typeof vi.fn>;
let localStore: ReturnType<typeof storage>;
let sessionStore: ReturnType<typeof storage>;
let cookieWrites: string[];

async function load(search = '') {
  vi.resetModules();
  vi.stubEnv('DEV', false);
  localStore = storage();
  sessionStore = storage();
  cookieWrites = [];
  vi.stubGlobal('localStorage', localStore);
  vi.stubGlobal('sessionStorage', sessionStore);
  vi.stubGlobal('location', { search });
  sendBeaconMock = vi.fn(() => true);
  vi.stubGlobal('navigator', { sendBeacon: sendBeaconMock });
  fetchMock = vi.fn(async () => ({ status: 200 }) as Response);
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('document', {
    get cookie() { return ''; },
    set cookie(value: string) { cookieWrites.push(value); },
  });
  return import('./funnelCount');
}

async function beaconBody(): Promise<Record<string, unknown>> {
  const blob = sendBeaconMock.mock.calls[0][1] as Blob;
  return JSON.parse(await blob.text());
}

beforeEach(() => {});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('anonymous funnel step counting', () => {
  it('sends journey_path_viewed via sendBeacon with no consent on record', async () => {
    const { countStep } = await load();
    countStep('journey_path_viewed');
    expect(sendBeaconMock).toHaveBeenCalledTimes(1);
    expect(sendBeaconMock.mock.calls[0][0]).toBe('/api/metrics/step');
    const body = await beaconBody();
    expect(Object.keys(body).sort()).toEqual(['campaign', 'step']);
    expect(body.step).toBe('journey_path_viewed');
  });

  it('sends rating_test_journey_clicked with a declined consent flag on record', async () => {
    const { countStep } = await load();
    localStore.setItem('cc_analytics_consent', 'declined');
    countStep('rating_test_journey_clicked');
    const body = await beaconBody();
    expect(Object.keys(body).sort()).toEqual(['campaign', 'step']);
    expect(body.step).toBe('rating_test_journey_clicked');
  });

  it('takes the campaign from utm_campaign, normalized', async () => {
    const { countStep } = await load('?utm_source=reddit&utm_campaign=Endgame_Elo_01');
    countStep('journey_path_viewed');
    expect((await beaconBody()).campaign).toBe('endgame_elo_01');
  });

  it('falls back to (none) without a utm_campaign', async () => {
    const { countStep } = await load();
    countStep('journey_path_viewed');
    expect((await beaconBody()).campaign).toBe('(none)');
  });

  it('never writes anything to storage or cookies while counting', async () => {
    const { countStep } = await load('?utm_campaign=c1');
    countStep('journey_path_viewed');
    countStep('rating_test_journey_clicked');
    expect(localStore.size).toBe(0);
    expect(sessionStore.size).toBe(0);
    expect(cookieWrites).toEqual([]);
  });

  it('countStepOnce sends a step only once per module load, however many times it is called', async () => {
    const { countStepOnce } = await load();
    countStepOnce('journey_path_viewed');
    countStepOnce('journey_path_viewed');
    countStepOnce('journey_path_viewed');
    expect(sendBeaconMock).toHaveBeenCalledTimes(1);
  });

  it('countStepOnce still sends each distinct step once', async () => {
    const { countStepOnce } = await load();
    countStepOnce('journey_path_viewed');
    countStepOnce('rating_test_journey_clicked');
    expect(sendBeaconMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to fetch, with keepalive and no credentials, when sendBeacon is unavailable', async () => {
    const { countStep } = await load();
    sendBeaconMock.mockReturnValue(false);
    countStep('journey_path_viewed');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/metrics/step');
    expect(init).toMatchObject({ method: 'POST', keepalive: true, credentials: 'omit' });
    const body = JSON.parse(init.body as string);
    expect(Object.keys(body).sort()).toEqual(['campaign', 'step']);
    expect(body.step).toBe('journey_path_viewed');
  });
});
