import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => true }));

const store = new Map<string, string>();
const events: CustomEvent[] = [];
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
vi.stubGlobal('window', { dispatchEvent: (e: CustomEvent) => void events.push(e) });
vi.stubGlobal('CustomEvent', class { type: string; detail: unknown; constructor(type: string, init?: { detail?: unknown }) { this.type = type; this.detail = init?.detail; } });

const { latestEstimate, recordEstimate } = await import('./estimateStore');

beforeEach(() => { store.clear(); events.length = 0; });

describe('estimate store', () => {
  it('keeps the key it always had, so levels saved earlier still read', () => {
    store.set('cc-endgame-estimate-history', JSON.stringify([{ at: '2026-10-01T00:00:00.000Z', elo: 1400 }]));
    expect(latestEstimate()).toBe(1400);
  });

  it('records one level and only when it changed', () => {
    recordEstimate(1400);
    recordEstimate(1400);
    recordEstimate(1500);
    expect(latestEstimate()).toBe(1500);
    expect(JSON.parse(store.get('cc-endgame-estimate-history')!)).toHaveLength(2);
  });

  it('announces a new level so open pages can refresh', () => {
    recordEstimate(1700);
    expect(events.at(-1)?.type).toBe('cc-estimate-updated');
  });
});
