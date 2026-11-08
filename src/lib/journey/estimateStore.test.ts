import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => true }));

const store = new Map<string, string>();
const events: CustomEvent[] = [];
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
vi.stubGlobal('window', { dispatchEvent: (e: CustomEvent) => void events.push(e) });
vi.stubGlobal('CustomEvent', class { type: string; detail: unknown; constructor(type: string, init?: { detail?: unknown }) { this.type = type; this.detail = init?.detail; } });

const { latestEstimate, recordEstimate } = await import('./estimateStore');

beforeEach(() => { store.clear(); events.length = 0; });

describe('estimate store, per subject', () => {
  it('keeps the endgames key it always had, so levels saved before subjects still read', () => {
    store.set('cc-endgame-estimate-history', JSON.stringify([{ at: '2026-10-01T00:00:00.000Z', elo: 1400 }]));
    expect(latestEstimate()).toBe(1400);
    expect(latestEstimate('endgames')).toBe(1400);
  });

  it('records each subject under its own key without touching the others', () => {
    recordEstimate(1400);
    recordEstimate(1700, new Date(), 'tactics');
    expect(latestEstimate('endgames')).toBe(1400);
    expect(latestEstimate('tactics')).toBe(1700);
    expect(latestEstimate('openings')).toBeNull();
    expect(store.has('cc-endgame-estimate-history:tactics')).toBe(true);
  });

  it('says which subject changed, so a listener can ignore the others', () => {
    recordEstimate(1700, new Date(), 'tactics');
    expect(events.at(-1)?.detail).toEqual({ subject: 'tactics' });
  });
});
