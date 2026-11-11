// Training emails for free accounts: one welcome, one "come back" nudge, and a weekly nudge to re-check the coach report.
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

export const welcomeDedupeKey = (userId: string) => `training_welcome:${userId}`;

/**
 * When the sign-up notice started mentioning the weekly coach-report email. Accounts created before it were never told
 * about it, so they never get one. Set to when the new notice goes live.
 */
export const WEEKLY_REPORT_NOTICE_AT = '2026-11-11T18:50:00Z';

/**
 * The weekly coach-report nudge: 7–9 days after the player's latest report (scans run every few hours, so the window
 * cannot be missed), for accounts that saw the notice. One per report: the dedupe key names the report, so someone who
 * does not come back is reminded once and not again until they open a new one.
 */
export function isWeeklyReportDue(input: { createdAt: string; lastReportAt: number }, now: Date = new Date()): boolean {
  const created = Date.parse(input.createdAt);
  if (!Number.isFinite(created) || created < Date.parse(WEEKLY_REPORT_NOTICE_AT)) return false;
  const age = now.getTime() - input.lastReportAt;
  return age >= 7 * DAY && age <= 9 * DAY;
}
export const weeklyReportDedupeKey = (userId: string, reportAt: number) => `weekly_report:${userId}:${reportAt}`;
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
