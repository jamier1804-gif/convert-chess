// Training emails for free accounts: one welcome, one "come back" nudge.
//
// These are marketing under PECR, sent on a soft opt-in basis: the sign-up
// box tells people we'll send them and that they can unsubscribe, and every
// email carries a signed one-click unsubscribe that works without signing in.
// Only accounts created after that notice went live are ever emailed.
//
// Preferences live in email_preferences.training_emails (no row = default on;
// unsubscribing writes false). Window logic and token signing are pure and
// unit-tested; the scans that use them live in lifecycleEmails.ts.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';
import { SITE_URL } from '$lib/siteUrl';
import { ENDGAME_CATEGORIES, type EndgameCategory } from '$lib/endgame/categories';

/**
 * When the sign-up notice started mentioning retest reminders. Accounts
 * created before it were promised at most one practice reminder, so they
 * never get one.
 */
export const RETEST_EMAIL_NOTICE_AT = '2026-10-23T21:00:00Z';

/** When the sign-up notice went live. Older accounts never saw it. */
export const TRAINING_EMAIL_NOTICE_AT = '2026-10-14T10:30:00Z';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Welcome goes out on the first scan after sign-up (scans run hourly). */
export function isWelcomeDue(createdAt: string, now: Date = new Date()): boolean {
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created) || created < Date.parse(TRAINING_EMAIL_NOTICE_AT)) return false;
  const age = now.getTime() - created;
  return age >= 0 && age <= 3 * DAY;
}

/**
 * The one practice reminder the sign-up notice promises. Normally 20-48
 * hours after sign-up, while they're still warm, unless they've been on the
 * site in the last 12 hours. Anyone active then who still never came back
 * after their first day gets it 3-7 days in instead. One dedupe key covers
 * both windows, so it's never more than one.
 */
export function isComeBackDue(
  input: { createdAt: string; lastActiveAt: string | null },
  now: Date = new Date(),
): boolean {
  const created = Date.parse(input.createdAt);
  if (!Number.isFinite(created) || created < Date.parse(TRAINING_EMAIL_NOTICE_AT)) return false;
  const age = now.getTime() - created;
  const lastActive = input.lastActiveAt ? Date.parse(input.lastActiveAt) : NaN;
  if (age >= 20 * HOUR && age <= 48 * HOUR) {
    return !Number.isFinite(lastActive) || now.getTime() - lastActive >= 12 * HOUR;
  }
  if (age < 3 * DAY || age > 7 * DAY) return false;
  return !Number.isFinite(lastActive) || lastActive < created + DAY;
}

/**
 * A retest reminder 7-9 days after the player's latest finished rating test
 * (scans run every few hours, so the two-day window can't be missed), for
 * accounts that saw the sign-up notice. One per test: the dedupe key names
 * the test, so someone who never retests is reminded once and never again.
 */
export function isRetestDue(input: { createdAt: string; lastTestAt: string }, now: Date = new Date()): boolean {
  const created = Date.parse(input.createdAt);
  if (!Number.isFinite(created) || created < Date.parse(RETEST_EMAIL_NOTICE_AT)) return false;
  const tested = Date.parse(input.lastTestAt);
  if (!Number.isFinite(tested)) return false;
  const age = now.getTime() - tested;
  return age >= 7 * DAY && age <= 9 * DAY;
}

export const retestDedupeKey = (userId: string, testId: string) => `rating_retest:${userId}:${testId}`;
export const welcomeDedupeKey = (userId: string) => `training_welcome:${userId}`;
export const comeBackDedupeKey = (userId: string) => `training_come_back:${userId}`;

/**
 * Weakest endgame type from synced Safe or Blunder stats: lowest accuracy
 * among types with at least 2 answers and at least one miss.
 */
export function weakestCategory(sobStats: unknown): EndgameCategory | null {
  const stats = (sobStats as { categoryStats?: Record<string, { correct?: number; total?: number }> } | null)
    ?.categoryStats;
  if (!stats) return null;
  let worst: { category: EndgameCategory; accuracy: number } | null = null;
  for (const category of ENDGAME_CATEGORIES) {
    const total = Number(stats[category]?.total ?? 0);
    const correct = Number(stats[category]?.correct ?? 0);
    if (total < 2 || correct >= total) continue;
    const accuracy = correct / total;
    if (!worst || accuracy < worst.accuracy) worst = { category, accuracy };
  }
  return worst?.category ?? null;
}

// ── Signed unsubscribe link ────────────────────────────────────────────
// Keyed on the lifecycle cron secret (nothing sends without it), with a
// fixed label so the signature can't be confused with anything else.

const LABEL = 'training-emails-unsubscribe:v1:';

function unsubscribeToken(userId: string): string | null {
  const key = env.LIFECYCLE_CRON_SECRET;
  if (!key) return null;
  return createHmac('sha256', key).update(LABEL + userId).digest('base64url');
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  const expected = unsubscribeToken(userId);
  if (!expected || typeof token !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(userId: string): string | null {
  const token = unsubscribeToken(userId);
  if (!token) return null;
  return `${SITE_URL}/api/email/unsubscribe?${new URLSearchParams({ u: userId, t: token })}`;
}
