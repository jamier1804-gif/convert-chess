// Browser side of lesson reviews: thin wrappers over /api/reviews.
//
// Reviews need an account (the schedule lives server-side), so every call
// here quietly does nothing when signed out instead of going through
// authedFetch's 401 → sign-in prompt — finishing a lesson as a guest
// shouldn't pop a modal. Lessons finished while signed out are still in
// local course progress and get enrolled on the next signed-in visit.

import { supabase } from '$lib/supabase';
import { completedLessons, type CompletedLesson } from '$lib/courses/progress';
import type { ReviewItem } from './schedule';

async function accessToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function call(path: string, init: RequestInit = {}): Promise<Response | null> {
  const token = await accessToken();
  if (!token) return null;
  const headers = new Headers(init.headers ?? {});
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  try {
    return await fetch(path, { ...init, headers });
  } catch {
    return null;
  }
}

async function enroll(lessons: CompletedLesson[]): Promise<void> {
  if (!lessons.length) return;
  await call('/api/reviews/enroll', { method: 'POST', body: JSON.stringify({ lessons }) });
}

/** Schedule one just-finished lesson for review. Fire-and-forget. */
export function enrollLessonForReview(courseId: string, lessonId: string): void {
  void enroll([{ courseId, lessonId, completedAt: new Date().toISOString() }]);
}

/** Schedule every lesson this browser has finished. Safe to repeat. */
export async function enrollCompletedLessons(): Promise<void> {
  await enroll(completedLessons());
}

/** All review items, or null when signed out or the request failed. */
export async function fetchReviewItems(): Promise<ReviewItem[] | null> {
  const res = await call('/api/reviews');
  if (!res?.ok) return null;
  const body = await res.json().catch(() => null);
  return Array.isArray(body?.items) ? (body.items as ReviewItem[]) : null;
}

export async function submitReviewResult(
  itemId: string,
  passed: boolean,
): Promise<{ item: ReviewItem; counted: boolean } | null> {
  const res = await call('/api/reviews/result', {
    method: 'POST',
    body: JSON.stringify({ itemId, passed }),
  });
  if (!res?.ok) return null;
  return res.json().catch(() => null);
}

/** Whether "reviews due" emails are on; null when signed out or unknown. */
export async function fetchReviewReminders(): Promise<boolean | null> {
  const res = await call('/api/reviews/reminders');
  if (!res?.ok) return null;
  const body = await res.json().catch(() => null);
  return typeof body?.enabled === 'boolean' ? body.enabled : null;
}

export async function saveReviewReminders(enabled: boolean): Promise<boolean> {
  const res = await call('/api/reviews/reminders', { method: 'PUT', body: JSON.stringify({ enabled }) });
  return !!res?.ok;
}
