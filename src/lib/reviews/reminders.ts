// When a "reviews due" email is worth sending — pure, so it's testable
// without a database. The scan in $lib/server/lifecycleEmails.ts feeds it.
//
// Deliberately quiet: a reminder only goes out once something has been
// waiting a while, never to someone who reviewed recently, and never more
// often than every few days. One nudge that lands beats a daily nag that
// gets unsubscribed from.

/** How long the oldest due review must have waited before we email. */
export const REMINDER_MIN_WAIT_HOURS = 12;
/** No reminder if the learner reviewed anything this recently. */
export const REMINDER_RECENT_REVIEW_HOURS = 24;
/** Minimum gap between two reminders to the same person. */
export const REMINDER_MIN_GAP_DAYS = 3;

export interface ReminderInput {
  dueAts: readonly string[];
  lastReviewedAt: string | null;
  lastReminderAt: string | null;
  now?: Date;
}

const HOUR = 3_600_000;

/** Number of due reviews to mention, or null when no email should go out. */
export function reviewReminderDueCount({ dueAts, lastReviewedAt, lastReminderAt, now = new Date() }: ReminderInput): number | null {
  const t = now.getTime();
  const due = dueAts.map((d) => Date.parse(d)).filter((d) => Number.isFinite(d) && d <= t);
  if (!due.length) return null;
  if (t - Math.min(...due) < REMINDER_MIN_WAIT_HOURS * HOUR) return null;

  const reviewed = lastReviewedAt ? Date.parse(lastReviewedAt) : NaN;
  if (Number.isFinite(reviewed) && t - reviewed < REMINDER_RECENT_REVIEW_HOURS * HOUR) return null;

  const reminded = lastReminderAt ? Date.parse(lastReminderAt) : NaN;
  if (Number.isFinite(reminded) && t - reminded < REMINDER_MIN_GAP_DAYS * 24 * HOUR) return null;

  return due.length;
}
