// GET  /api/reviews/reminders/unsubscribe?u=<userId>&t=<sig> → turns reminders off, redirects to /review
// POST (same URL) → RFC 8058 one-click unsubscribe from the mail client, 200
//
// No sign-in needed: the signature proves the link came from one of our
// reminder emails for that user. It can only ever turn reminders OFF.

import { error, redirect, text } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { setReviewReminders, verifyUnsubscribeToken } from '$lib/server/reviewReminders';

async function unsubscribe(url: URL): Promise<void> {
  const userId = url.searchParams.get('u') ?? '';
  const token = url.searchParams.get('t') ?? '';
  if (!userId || userId.length > 100 || !verifyUnsubscribeToken(userId, token)) {
    throw error(400, 'This unsubscribe link is invalid or incomplete.');
  }
  await setReviewReminders(userId, false);
}

export const GET: RequestHandler = async ({ url }) => {
  await unsubscribe(url);
  throw redirect(303, '/review?reminders=off');
};

export const POST: RequestHandler = async ({ url }) => {
  await unsubscribe(url);
  return text('Unsubscribed');
};
