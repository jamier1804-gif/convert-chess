// Review-reminder preferences and the signed unsubscribe link.
//
// The link has to work without signing in (it's clicked from an inbox), so
// it carries the user id plus an HMAC over it. The key is the lifecycle cron
// secret — reminders can't be sent without it anyway — with a fixed label so
// the signature can't be confused with anything else signed by that secret.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';
import { SITE_URL } from '$lib/siteUrl';
import { reviewsDb } from './reviews';

const LABEL = 'review-reminders-unsubscribe:v1:';

function secret(): string | null {
  return env.LIFECYCLE_CRON_SECRET || null;
}

export function unsubscribeToken(userId: string): string | null {
  const key = secret();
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
  const params = new URLSearchParams({ u: userId, t: token });
  return `${SITE_URL}/api/reviews/reminders/unsubscribe?${params.toString()}`;
}

export async function getReviewReminders(userId: string): Promise<boolean> {
  const { data, error } = await reviewsDb
    .from('email_preferences')
    .select('review_reminders')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(`email preferences read: ${error.message}`);
  return data?.review_reminders === true;
}

export async function setReviewReminders(userId: string, enabled: boolean): Promise<void> {
  const { error } = await reviewsDb
    .from('email_preferences')
    .upsert(
      { user_id: userId, review_reminders: enabled, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    );
  if (error) throw new Error(`email preferences write: ${error.message}`);
}
