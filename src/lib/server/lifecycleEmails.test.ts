import { describe, expect, it } from 'vitest';
import {
  trialReminderDaysLeft,
  isAbandonedCheckoutAge,
  trialEndingDedupeKey,
  abandonedCheckoutDedupeKey,
  cancellationFeedbackDedupeKey,
  latestTestPerUser,
} from './lifecycleEmails';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const hoursFromNow = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString();

describe('trialReminderDaysLeft', () => {
  it('is null well outside the reminder window', () => {
    expect(trialReminderDaysLeft(hoursFromNow(48), NOW)).toBeNull();
    expect(trialReminderDaysLeft(hoursFromNow(5), NOW)).toBeNull();
  });

  it('is null for an already-expired trial', () => {
    expect(trialReminderDaysLeft(hoursFromNow(-2), NOW)).toBeNull();
  });

  it('reports whole days left inside the window', () => {
    expect(trialReminderDaysLeft(hoursFromNow(24), NOW)).toBe(1);
    expect(trialReminderDaysLeft(hoursFromNow(26), NOW)).toBe(1);
  });

  it('is null for garbage input', () => {
    expect(trialReminderDaysLeft('not-a-date', NOW)).toBeNull();
  });
});

describe('isAbandonedCheckoutAge', () => {
  it('is false inside the grace period — still mid-checkout', () => {
    expect(isAbandonedCheckoutAge(hoursFromNow(-1), NOW)).toBe(false);
  });

  it('is true once past grace but within the lookback window', () => {
    expect(isAbandonedCheckoutAge(hoursFromNow(-10), NOW)).toBe(true);
  });

  it('is false once too old to bother reminding', () => {
    expect(isAbandonedCheckoutAge(hoursFromNow(-72), NOW)).toBe(false);
  });
});

describe('dedupe keys', () => {
  it('scope trial/abandoned reminders to user + UTC day', () => {
    expect(trialEndingDedupeKey('u1', NOW)).toBe('trial_ending:u1:2026-06-15');
    expect(abandonedCheckoutDedupeKey('u1', NOW)).toBe('abandoned_checkout:u1:2026-06-15');
  });

  it('scope cancellation feedback to user + subscription, not a day', () => {
    expect(cancellationFeedbackDedupeKey('u1', 'sub-42')).toBe('cancellation_feedback:u1:sub-42');
  });

  it('differ across days so a re-entering trial gets a fresh reminder', () => {
    const later = new Date(NOW.getTime() + 25 * 3_600_000);
    expect(trialEndingDedupeKey('u1', NOW)).not.toBe(trialEndingDedupeKey('u1', later));
  });
});

describe('latestTestPerUser', () => {
  const row = (id: string, user: string, at: string, score = 1200) => ({ id, user_id: user, finished_at: at, score });

  it('keeps an account\'s latest test', () => {
    const tests = latestTestPerUser([row('a', 'u1', '2026-11-01T00:00:00Z'), row('b', 'u1', '2026-11-03T00:00:00Z')]);
    expect(tests.map((t) => t.id)).toEqual(['b']);
  });

  it('keeps different accounts apart', () => {
    expect(latestTestPerUser([row('a', 'u1', '2026-11-01T00:00:00Z'), row('b', 'u2', '2026-11-01T00:00:00Z')])).toHaveLength(2);
  });
});
