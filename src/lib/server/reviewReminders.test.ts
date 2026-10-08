import { describe, it, expect, beforeAll, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { LIFECYCLE_CRON_SECRET: 'test-secret' } }));
vi.mock('./reviews', () => ({ reviewsDb: {} }));

let mod: typeof import('./reviewReminders');
beforeAll(async () => {
  mod = await import('./reviewReminders');
});

describe('unsubscribe links', () => {
  it('verifies a token only for the user it was made for', () => {
    const token = mod.unsubscribeToken('user-a')!;
    expect(mod.verifyUnsubscribeToken('user-a', token)).toBe(true);
    expect(mod.verifyUnsubscribeToken('user-b', token)).toBe(false);
    expect(mod.verifyUnsubscribeToken('user-a', token.slice(1))).toBe(false);
    expect(mod.verifyUnsubscribeToken('user-a', '')).toBe(false);
  });

  it('builds a link that carries the user and signature', () => {
    const url = new URL(mod.unsubscribeUrl('user-a')!);
    expect(url.pathname).toBe('/api/reviews/reminders/unsubscribe');
    expect(url.searchParams.get('u')).toBe('user-a');
    expect(mod.verifyUnsubscribeToken('user-a', url.searchParams.get('t')!)).toBe(true);
  });
});
