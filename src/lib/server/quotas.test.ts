import { describe, it, expect } from 'vitest';
import { arcadeRunLimit, dayKey, weekKey, monthKey, periodKeyFor, periodResetAt, freeDailyLimitPayload, LIMITS } from './quotas';

// quotas.ts creates its Supabase client inline at module scope, so
// enforceQuota() itself isn't practically unit-testable without mocking the
// whole client (this codebase's convention, per webhook.test.ts, is to test
// the extracted pure logic instead). The period-key/reset-at functions are
// exactly that: deterministic, and getting the ISO week boundary wrong
// would silently reset a user's daily/weekly allowance on the wrong day.

describe('dayKey / monthKey', () => {
  it('use UTC date boundaries, not local time', () => {
    expect(dayKey(new Date('2026-03-05T23:59:00Z'))).toBe('d:2026-03-05');
    expect(dayKey(new Date('2026-03-06T00:00:00Z'))).toBe('d:2026-03-06');
    expect(monthKey(new Date('2026-03-31T23:59:00Z'))).toBe('m:2026-03');
  });
});

describe('weekKey (ISO week)', () => {
  it('matches known ISO week numbers', () => {
    // 2026-01-01 is a Thursday — ISO week 1 always contains the year's
    // first Thursday, so this is unambiguously week 1.
    expect(weekKey(new Date('2026-01-01T12:00:00Z'))).toBe('w:2026-W01');
    // The following Monday starts week 2.
    expect(weekKey(new Date('2026-01-05T12:00:00Z'))).toBe('w:2026-W02');
  });

  it('keeps late-December dates in the same ISO week even across a year boundary', () => {
    // 2025-12-31 is a Wednesday in the ISO week that contains 2026-01-01
    // (a Thursday) — ISO weeks belong to the year of their Thursday, so
    // this must report W01 of 2026, not W53/W01 of 2025.
    expect(weekKey(new Date('2025-12-31T12:00:00Z'))).toBe('w:2026-W01');
  });
});

describe('periodKeyFor', () => {
  it('dispatches to the matching key generator', () => {
    expect(periodKeyFor('daily')).toMatch(/^d:\d{4}-\d{2}-\d{2}$/);
    expect(periodKeyFor('weekly')).toMatch(/^w:\d{4}-W\d{2}$/);
    expect(periodKeyFor('monthly')).toMatch(/^m:\d{4}-\d{2}$/);
    expect(periodKeyFor('lifetime')).toBe('lifetime');
  });
});

describe('periodResetAt', () => {
  it('daily resets at the next UTC midnight', () => {
    expect(periodResetAt('daily')).not.toBeNull();
    expect(new Date(periodResetAt('daily')!).getUTCHours()).toBe(0);
  });

  it('lifetime and unlimited never reset', () => {
    expect(periodResetAt('lifetime')).toBeNull();
    expect(periodResetAt('unlimited')).toBeNull();
  });
});

describe('LIMITS (tier configuration)', () => {
  // A silent change here directly changes what real users are allowed to
  // do each day — worth asserting the current policy explicitly so any
  // edit shows up as an intentional test change, not a surprise in prod.
  it('free tier gets five Safe or Blunder runs and three in other modes', () => {
    expect(LIMITS.free.arcade_run).toEqual({ kind: 'daily', limit: 3 });
    expect(arcadeRunLimit('free', 'safe-or-blunder')).toEqual({ kind: 'daily', limit: 5 });
    expect(arcadeRunLimit('free', 'mate-rush')).toEqual({ kind: 'daily', limit: 3 });
    expect(arcadeRunLimit('premium', 'safe-or-blunder').limit).toBeGreaterThan(1000);
  });

  it('premium is configured as a daily limit, not unlimited — the 9999 cap is an abuse circuit-breaker, not a real restriction', () => {
    expect(LIMITS.premium.arcade_run?.kind).toBe('daily');
    expect(LIMITS.premium.arcade_run?.limit).toBeGreaterThan(1000);
  });
});

describe('freeDailyLimitPayload', () => {
  it('is the quota_exceeded shape authedFetch turns into the upgrade sheet', () => {
    const payload = freeDailyLimitPayload('mastery_test', 3, 3);
    expect(payload).toMatchObject({ error: 'quota_exceeded', endpoint: 'mastery_test', tier: 'free', used: 3, limit: 3, limit_kind: 'daily', upgrade_to: 'premium' });
    expect(payload.reset_at).toBe(periodResetAt('daily'));
  });
});
