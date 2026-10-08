import { describe, it, expect } from 'vitest';
import { reviewReminderDueCount } from './reminders';

const NOW = new Date('2026-10-08T12:00:00.000Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();

describe('reviewReminderDueCount', () => {
  it('counts due reviews once the oldest has waited long enough', () => {
    expect(reviewReminderDueCount({
      dueAts: [hoursAgo(30), hoursAgo(2), hoursAgo(-5)],
      lastReviewedAt: hoursAgo(72),
      lastReminderAt: null,
      now: NOW,
    })).toBe(2);
  });

  it('stays quiet when nothing is due, or only just became due', () => {
    expect(reviewReminderDueCount({ dueAts: [hoursAgo(-1)], lastReviewedAt: null, lastReminderAt: null, now: NOW })).toBeNull();
    expect(reviewReminderDueCount({ dueAts: [hoursAgo(3)], lastReviewedAt: null, lastReminderAt: null, now: NOW })).toBeNull();
  });

  it('stays quiet after a recent review', () => {
    expect(reviewReminderDueCount({ dueAts: [hoursAgo(48)], lastReviewedAt: hoursAgo(5), lastReminderAt: null, now: NOW })).toBeNull();
  });

  it('waits three days between reminders', () => {
    expect(reviewReminderDueCount({ dueAts: [hoursAgo(48)], lastReviewedAt: null, lastReminderAt: hoursAgo(48), now: NOW })).toBeNull();
    expect(reviewReminderDueCount({ dueAts: [hoursAgo(48)], lastReviewedAt: null, lastReminderAt: hoursAgo(80), now: NOW })).toBe(1);
  });

  it('ignores junk dates', () => {
    expect(reviewReminderDueCount({ dueAts: ['nope'], lastReviewedAt: 'nope', lastReminderAt: 'nope', now: NOW })).toBeNull();
  });
});
