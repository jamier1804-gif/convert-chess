// Lifecycle / retention email triggers.
//
// Two scans run periodically (see routes/api/cron/lifecycle-emails), driven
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
import {
  trialEndingEmail,
  trialEndingCancelledEmail,
  abandonedCheckoutEmail,
  cancellationFeedbackEmail,
  trialWelcomeEmail,
  welcomeEmail,
  comeBackEmail,
  weeklyReportEmail,
  type EmailTest,
} from './emailTemplates';
import {
  TRAINING_EMAIL_NOTICE_AT,
  comeBackDedupeKey,
  isComeBackDue,
  isWelcomeDue,
  unsubscribeUrl,
  weakestCategory,
  welcomeDedupeKey,
  isWeeklyReportDue,
  weeklyReportDedupeKey,
} from './trainingEmails';
import { SKILL_LABELS, type SkillId } from '$lib/review/skills';
import type { SnapshotStore } from '$lib/review/progress';
import type { EndgameCategory } from '$lib/endgame/categories';
import type { ExamPositionResult } from '$lib/exam';
import { summarizeRatingTest } from '$lib/journey/ratingResult';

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
    .select('user_id, trial_ends_at, subscription_status')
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

    // A cancelled trial won't be charged: the usual "you'll be charged unless
    // you cancel" would be wrong, so it gets a keep-Premium email instead.
    const content = row.subscription_status === 'cancelled'
      ? trialEndingCancelledEmail({ daysLeft })
      : trialEndingEmail({ daysLeft, category: 'endgame' });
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

/** Called from the LS webhook when a free trial starts: what the week includes. */
export async function sendTrialWelcome(userId: string, subscriptionId: string, trialEndsAt: string | null): Promise<void> {
  const dedupeKey = `trial_welcome:${userId}:${subscriptionId}`;
  const email = await userEmail(userId);
  if (!email) return;
  if (!await reserveSend({ userId, kind: 'trial_welcome', dedupeKey })) return;
  const result = await sendEmail({ to: email, ...trialWelcomeEmail({ trialEndsAt }) });
  await finishSend({ dedupeKey, sent: result.sent, resendId: result.id });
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

// ── Training emails (free accounts) ─────────────────────────────────────

/** Accounts created at or after `since`, newest first. */
async function usersCreatedSince(since: Date): Promise<{ id: string; email: string; created_at: string }[]> {
  const out: { id: string; email: string; created_at: string }[] = [];
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`user listing failed: ${error.message}`);
    for (const u of data.users) {
      if (u.email && u.created_at && Date.parse(u.created_at) >= since.getTime()) {
        out.push({ id: u.id, email: u.email, created_at: u.created_at });
      }
    }
    if (data.users.length < 1000) break;
  }
  return out;
}

/** No row means the default (on); a failed read fails closed. */
async function trainingEmailsAllowed(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('email_preferences')
    .select('training_emails')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return false;
  return data?.training_emails !== false;
}

async function progressFor(userId: string): Promise<{ category: EndgameCategory | null; updatedAt: string | null }> {
  const { data } = await supabase.from('user_progress').select('data, updated_at').eq('user_id', userId).maybeSingle();
  const stats = (data?.data as { stats?: Record<string, unknown> } | null)?.stats;
  return { category: weakestCategory(stats?.['sob-stats']), updatedAt: data?.updated_at ?? null };
}

/**
 * The player's latest finished rating test, as the emails use it: rating
 * plus the same recommended lesson the result screen shows. The lesson link
 * carries ?result= like the result screen's, so it opens even when the
 * lesson is Premium. Null if they haven't finished one.
 */
async function latestTestFor(userId: string): Promise<EmailTest | null> {
  const { data } = await supabase.from('level_exams').select('id, score, positions, results')
    .eq('kind', 'rating').eq('user_id', userId).not('finished_at', 'is', null)
    .order('finished_at', { ascending: false }).limit(1).maybeSingle();
  if (!data || typeof data.score !== 'number') return null;
  const positions = (data.positions ?? []) as { skillId: string }[];
  const stored = (data.results ?? {}) as Record<string, ExamPositionResult>;
  const summary = summarizeRatingTest({ positions, results: positions.map((_, i) => stored[String(i)] ?? null), rating: data.score });
  const skillName = summary.recommendedSkill?.name ?? null;
  const href = skillName ? summary.recommendedHref : null;
  return {
    rating: data.score,
    skillName,
    lessonHref: href ? `${href}${href.includes('?') ? '&' : '?'}result=${encodeURIComponent(data.id)}` : null,
  };
}

async function sendTrainingEmail(input: {
  userId: string;
  email: string;
  kind: 'training_welcome' | 'training_come_back' | 'weekly_report';
  dedupeKey: string;
  build: (args: { category: EndgameCategory | null; unsubscribeUrl: string }) => { subject: string; html: string; text: string };
  category: EndgameCategory | null;
}): Promise<boolean> {
  const unsubscribe = unsubscribeUrl(input.userId);
  if (!unsubscribe) return false; // never send marketing without a working unsubscribe link
  if (!await trainingEmailsAllowed(input.userId)) return false;
  if (!await reserveSend({ userId: input.userId, kind: input.kind, dedupeKey: input.dedupeKey, meta: { category: input.category } })) return false;
  const content = input.build({ category: input.category, unsubscribeUrl: unsubscribe });
  const result = await sendEmail({
    to: input.email,
    ...content,
    headers: {
      'List-Unsubscribe': `<${unsubscribe}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });
  await finishSend({ dedupeKey: input.dedupeKey, sent: result.sent, resendId: result.id });
  return result.sent;
}

const notBefore = (d: Date) => new Date(Math.max(d.getTime(), Date.parse(TRAINING_EMAIL_NOTICE_AT)));

/** Welcome email for accounts created in the last few days. */
export async function runWelcomeScan(now: Date = new Date()): Promise<ScanResult> {
  const users = await usersCreatedSince(notBefore(new Date(now.getTime() - 3 * 86_400_000)));
  let sent = 0, skipped = 0;
  for (const u of users) {
    if (!isWelcomeDue(u.created_at, now)) { skipped++; continue; }
    const { category } = await progressFor(u.id);
    const test = await latestTestFor(u.id);
    const ok = await sendTrainingEmail({
      userId: u.id, email: u.email, kind: 'training_welcome', dedupeKey: welcomeDedupeKey(u.id),
      build: (args) => welcomeEmail({ ...args, test }), category,
    });
    if (ok) sent++; else skipped++;
  }
  return { scanned: users.length, sent, skipped };
}

/** One reminder for free accounts that haven't been back since their first day. */
export async function runComeBackScan(now: Date = new Date()): Promise<ScanResult> {
  const users = await usersCreatedSince(notBefore(new Date(now.getTime() - 7 * 86_400_000)));
  let sent = 0, skipped = 0;
  for (const u of users) {
    const { category, updatedAt } = await progressFor(u.id);
    if (!isComeBackDue({ createdAt: u.created_at, lastActiveAt: updatedAt }, now)) { skipped++; continue; }
    const { data: profile } = await supabase.from('profiles').select('tier').eq('user_id', u.id).maybeSingle();
    if (profile?.tier === 'premium') { skipped++; continue; }
    const test = await latestTestFor(u.id);
    const ok = await sendTrainingEmail({
      userId: u.id, email: u.email, kind: 'training_come_back', dedupeKey: comeBackDedupeKey(u.id),
      build: (args) => comeBackEmail({ ...args, test }), category,
    });
    if (ok) sent++; else skipped++;
  }
  return { scanned: users.length, sent, skipped };
}

/**
 * The newest coach report a player has kept (any account, any speeds), and its weakest skill if it had a weak spot.
 * Snapshots ride in the synced progress blob (review/progress.ts), so this needs no table of its own.
 */
export function latestReport(store: SnapshotStore | null | undefined): { at: number; weakSpot: { label: string; you: string } | null } | null {
  let best: { at: number; weakSpot: { label: string; you: string } | null } | null = null;
  for (const list of Object.values(store ?? {})) {
    for (const snap of Array.isArray(list) ? list : []) {
      if (typeof snap?.t !== 'number' || (best && snap.t <= best.at)) continue;
      const weak = Object.entries(snap.skills ?? {})
        .filter(([, m]) => m?.verdict === 'weakness')
        .sort(([, a], [, b]) => (a!.z ?? 0) - (b!.z ?? 0))[0];
      best = { at: snap.t, weakSpot: weak ? { label: SKILL_LABELS[weak[0] as SkillId] ?? weak[0], you: weak[1]!.you } : null };
    }
  }
  return best;
}

/** Weekly nudge to re-open the coach report, a week after the last one. */
export async function runWeeklyReportScan(now: Date = new Date()): Promise<ScanResult> {
  const { data, error } = await supabase.from('user_progress').select('user_id, review:data->reviewProgress').not('data->reviewProgress', 'is', null);
  if (error) throw new Error(`weekly report scan failed: ${error.message}`);
  let sent = 0, skipped = 0;
  for (const row of (data ?? []) as Array<{ user_id: string; review: SnapshotStore | null }>) {
    const report = latestReport(row.review);
    if (!report) { skipped++; continue; }
    const { data: user } = await supabase.auth.admin.getUserById(row.user_id);
    const email = user?.user?.email;
    const createdAt = user?.user?.created_at;
    if (!email || !createdAt || !isWeeklyReportDue({ createdAt, lastReportAt: report.at }, now)) { skipped++; continue; }
    const ok = await sendTrainingEmail({
      userId: row.user_id, email, kind: 'weekly_report', dedupeKey: weeklyReportDedupeKey(row.user_id, report.at),
      build: ({ unsubscribeUrl }) => weeklyReportEmail({ weakSpot: report.weakSpot, unsubscribeUrl }), category: null,
    });
    if (ok) sent++; else skipped++;
  }
  return { scanned: data?.length ?? 0, sent, skipped };
}

/** Unsubscribe from training emails (signed link or one-click POST). */
export async function setTrainingEmails(userId: string, enabled: boolean): Promise<void> {
  const { error } = await supabase
    .from('email_preferences')
    .upsert(
      { user_id: userId, training_emails: enabled, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  if (error) throw new Error(`email preferences write: ${error.message}`);
}
