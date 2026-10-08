// Lifecycle / retention email triggers.
//
// Scans run periodically (see routes/api/cron/lifecycle-emails), driven
// by a secret-guarded endpoint that a free GitHub Actions schedule pings —
// this app has no paid Render cron add-on. The third trigger (cancellation
// feedback) fires synchronously from the Lemon Squeezy webhook instead of a
// scan, since that's a real-time event, not something to poll for.
//
// Every send is deduped through the `lifecycle_emails` table (UNIQUE
// dedupe_key) so an overlapping scan or a webhook retry can never double-send.
//
// The window/dedupe-key logic below is pure and unit-tested; the DB/email
// orchestration around it isn't (same split as mapStatus/tierFor next to the
// untested webhook route — see webhook.test.ts).

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { env } from '$env/dynamic/private';
import { sendEmail } from './email';
import { trialEndingEmail, abandonedCheckoutEmail, cancellationFeedbackEmail, reviewsDueEmail } from './emailTemplates';
import { unsubscribeUrl } from './reviewReminders';
import { reviewReminderDueCount } from '$lib/reviews/reminders';

const supabase: SupabaseClient = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const SUPPORT_EMAIL = env.SUPPORT_EMAIL || 'support@convertchess.com';

// ── Pure window logic ───────────────────────────────────────────────────

/**
 * A trial counts as "ending soon" once it falls inside a ~24h window,
 * roughly one send-cycle wide so a periodic scan (run every few hours)
 * catches it exactly once without needing to track "have we scanned this
 * trial before" separately from the dedupe table. Returns the whole number
 * of days left for the email copy, or null if it's outside the window.
 */
const REMINDER_WINDOW_MIN_HOURS = 20;
const REMINDER_WINDOW_MAX_HOURS = 30;

export function trialReminderDaysLeft(trialEndsAt: string, now: Date = new Date()): number | null {
  const endsAt = Date.parse(trialEndsAt);
  if (!Number.isFinite(endsAt)) return null;
  const hoursLeft = (endsAt - now.getTime()) / 3_600_000;
  if (hoursLeft < REMINDER_WINDOW_MIN_HOURS || hoursLeft > REMINDER_WINDOW_MAX_HOURS) return null;
  return Math.max(1, Math.round(hoursLeft / 24));
}

/**
 * A checkout counts as abandoned once it's old enough that the buyer has
 * plainly stopped (past the grace period — Lemon Squeezy checkout can take
 * a few minutes) but not so old the reminder would be pointless.
 */
const ABANDONED_GRACE_HOURS = 2;
const ABANDONED_MAX_LOOKBACK_HOURS = 48;

export function isAbandonedCheckoutAge(createdAt: string, now: Date = new Date()): boolean {
  const created = Date.parse(createdAt);
  if (!Number.isFinite(created)) return false;
  const ageHours = (now.getTime() - created) / 3_600_000;
  return ageHours >= ABANDONED_GRACE_HOURS && ageHours <= ABANDONED_MAX_LOOKBACK_HOURS;
}

// ── Dedupe keys ──────────────────────────────────────────────────────────
// One key per logical send. Trial reminders and abandoned-checkout nudges
// are scoped per UTC day so a scan that runs every few hours doesn't send
// several near-duplicate emails inside the same window, while a trial that
// somehow re-enters the window on a later day (or a fresh checkout attempt
// the next day) still gets a fresh one.

const dayBucket = (d: Date = new Date()) => d.toISOString().slice(0, 10);

export const trialEndingDedupeKey = (userId: string, now: Date = new Date()) =>
  `trial_ending:${userId}:${dayBucket(now)}`;

export const abandonedCheckoutDedupeKey = (userId: string, now: Date = new Date()) =>
  `abandoned_checkout:${userId}:${dayBucket(now)}`;

export const reviewsDueDedupeKey = (userId: string, now: Date = new Date()) =>
  `review_due:${userId}:${dayBucket(now)}`;

export const cancellationFeedbackDedupeKey = (userId: string, subscriptionId: string) =>
  `cancellation_feedback:${userId}:${subscriptionId}`;

// ── Orchestration ────────────────────────────────────────────────────────

/**
 * Claim a logical send before performing the external side effect. Two
 * overlapping workers may both discover the same candidate, but only the
 * winner of this unique insert is allowed to call Resend.
 */
async function reserveSend(input: { userId: string; kind: string; dedupeKey: string; meta?: Record<string, unknown> }): Promise<boolean> {
  const { error } = await supabase.from('lifecycle_emails').insert({
    user_id: input.userId,
    kind: input.kind,
    dedupe_key: input.dedupeKey,
    sent: false,
    resend_id: null,
    meta: input.meta ?? {},
  });
  if (!error) return true;
  if (error.code === '23505') return false;
  throw new Error(`lifecycle send reservation failed: ${error.message}`);
}

async function finishSend(input: { dedupeKey: string; sent: boolean; resendId?: string; meta?: Record<string, unknown> }) {
  const updates: Record<string, unknown> = {
    sent: input.sent,
    resend_id: input.resendId ?? null,
  };
  if (input.meta) updates.meta = input.meta;
  const { error } = await supabase
    .from('lifecycle_emails')
    .update(updates)
    .eq('dedupe_key', input.dedupeKey);
  if (error) throw new Error(`lifecycle send finalization failed: ${error.message}`);
}

async function userEmail(userId: string): Promise<string | null> {
  const { data, error } = await supabase.auth.admin.getUserById(userId);
  if (error || !data?.user?.email) return null;
  return data.user.email;
}

export interface ScanResult {
  scanned: number;
  sent: number;
  skipped: number;
}

/** Emails whichever on-trial users fall inside the reminder window right now. */
export async function runTrialEndingScan(now: Date = new Date()): Promise<ScanResult> {
  const windowStart = new Date(now.getTime() + REMINDER_WINDOW_MIN_HOURS * 3_600_000).toISOString();
  const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_MAX_HOURS * 3_600_000).toISOString();

  const { data: rows, error: dbErr } = await supabase
    .from('profiles')
    .select('user_id, trial_ends_at')
    .not('trial_ends_at', 'is', null)
    .gte('trial_ends_at', windowStart)
    .lte('trial_ends_at', windowEnd);
  if (dbErr) throw new Error(`trial scan query failed: ${dbErr.message}`);

  let sent = 0, skipped = 0;
  for (const row of rows ?? []) {
    const daysLeft = trialReminderDaysLeft(row.trial_ends_at, now);
    if (daysLeft == null) { skipped++; continue; }
    const dedupeKey = trialEndingDedupeKey(row.user_id, now);

    const email = await userEmail(row.user_id);
    if (!email) { skipped++; continue; }
    if (!await reserveSend({ userId: row.user_id, kind: 'trial_ending', dedupeKey })) { skipped++; continue; }

    const content = trialEndingEmail({ daysLeft, category: 'endgame' });
    const result = await sendEmail({ to: email, ...content });
    await finishSend({ dedupeKey, sent: result.sent, resendId: result.id });
    if (result.sent) sent++; else skipped++;
  }
  return { scanned: rows?.length ?? 0, sent, skipped };
}

/** Emails users who created a checkout but never reached Premium. */
export async function runAbandonedCheckoutScan(now: Date = new Date()): Promise<ScanResult> {
  const lookbackStart = new Date(now.getTime() - ABANDONED_MAX_LOOKBACK_HOURS * 3_600_000).toISOString();

  const { data: events, error: dbErr } = await supabase
    .from('analytics_events')
    .select('user_id, created_at, props')
    .eq('event', 'checkout_created')
    .eq('environment', 'production')
    .not('user_id', 'is', null)
    .gte('created_at', lookbackStart)
    .limit(5000);
  if (dbErr) throw new Error(`abandoned-checkout scan query failed: ${dbErr.message}`);

  // Only the most recent checkout_created per user matters for "have they
  // since paid" — collapse before hitting the DB again per user.
  const latestByUser = new Map<string, { created_at: string; category: string | null }>();
  for (const e of events ?? []) {
    if (!e.user_id) continue;
    const existing = latestByUser.get(e.user_id);
    if (!existing || e.created_at > existing.created_at) {
      latestByUser.set(e.user_id, { created_at: e.created_at, category: (e.props as any)?.category ?? null });
    }
  }

  let scanned = 0, sent = 0, skipped = 0;
  for (const [userId, info] of latestByUser) {
    scanned++;
    if (!isAbandonedCheckoutAge(info.created_at, now)) { skipped++; continue; }

    const dedupeKey = abandonedCheckoutDedupeKey(userId, now);

    const { data: profile } = await supabase.from('profiles').select('tier').eq('user_id', userId).maybeSingle();
    if (profile?.tier === 'premium') { skipped++; continue; } // they paid — not abandoned

    const email = await userEmail(userId);
    if (!email) { skipped++; continue; }
    if (!await reserveSend({ userId, kind: 'abandoned_checkout', dedupeKey })) { skipped++; continue; }

    const content = abandonedCheckoutEmail({ category: info.category });
    const result = await sendEmail({ to: email, ...content });
    await finishSend({ dedupeKey, sent: result.sent, resendId: result.id });
    if (result.sent) sent++; else skipped++;
  }
  return { scanned, sent, skipped };
}

/** Called directly from the LS webhook on a real subscription_cancelled event. */
export async function sendCancellationFeedback(userId: string, subscriptionId: string): Promise<void> {
  const dedupeKey = cancellationFeedbackDedupeKey(userId, subscriptionId);

  const email = await userEmail(userId);
  if (!email) return;
  if (!await reserveSend({ userId, kind: 'cancellation_feedback', dedupeKey })) return;

  const content = cancellationFeedbackEmail({ supportEmail: SUPPORT_EMAIL });
  const result = await sendEmail({ to: email, ...content });
  await finishSend({ dedupeKey, sent: result.sent, resendId: result.id });
}

/**
 * Emails opted-in learners whose reviews have been waiting a while. Opt-in
 * only (email_preferences.review_reminders); see $lib/reviews/reminders.ts
 * for when a reminder is worth sending.
 */
export async function runReviewDueScan(now: Date = new Date()): Promise<ScanResult> {
  const { data: prefs, error: prefErr } = await supabase
    .from('email_preferences')
    .select('user_id')
    .eq('review_reminders', true)
    .limit(5000);
  if (prefErr) throw new Error(`review reminder prefs query failed: ${prefErr.message}`);

  let sent = 0, skipped = 0;
  for (const { user_id: userId } of prefs ?? []) {
    const { data: items, error: itemsErr } = await supabase
      .from('review_items')
      .select('due_at, last_reviewed_at')
      .eq('user_id', userId)
      .limit(1000);
    if (itemsErr) throw new Error(`review reminder items query failed: ${itemsErr.message}`);

    const { data: lastReminder } = await supabase
      .from('lifecycle_emails')
      .select('created_at')
      .eq('user_id', userId)
      .eq('kind', 'review_due')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const lastReviewedAt = (items ?? [])
      .map((item) => item.last_reviewed_at as string | null)
      .filter((d): d is string => !!d)
      .sort()
      .at(-1) ?? null;
    const dueCount = reviewReminderDueCount({
      dueAts: (items ?? []).map((item) => item.due_at as string),
      lastReviewedAt,
      lastReminderAt: lastReminder?.created_at ?? null,
      now,
    });
    if (dueCount == null) { skipped++; continue; }

    const unsubscribe = unsubscribeUrl(userId);
    if (!unsubscribe) { skipped++; continue; } // never send without a working opt-out
    const email = await userEmail(userId);
    if (!email) { skipped++; continue; }
    const dedupeKey = reviewsDueDedupeKey(userId, now);
    if (!await reserveSend({ userId, kind: 'review_due', dedupeKey, meta: { dueCount } })) { skipped++; continue; }

    const content = reviewsDueEmail({ dueCount, unsubscribeUrl: unsubscribe });
    const result = await sendEmail({
      to: email,
      ...content,
      headers: {
        'List-Unsubscribe': `<${unsubscribe}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    });
    await finishSend({ dedupeKey, sent: result.sent, resendId: result.id, meta: { dueCount } });
    if (result.sent) sent++; else skipped++;
  }
  return { scanned: prefs?.length ?? 0, sent, skipped };
}
