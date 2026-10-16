import { get } from 'svelte/store';
import { authedFetch } from '$lib/authedFetch';
import { currentUser } from '$lib/stores/auth';
import { localYmd } from './rewards';

export interface ActivityResult {
  awarded: number;
  xp: number;
  current: number;
  longest: number;
  activeToday: boolean;
  /** Active days in the last two weeks, newest first. */
  recentDays?: string[];
}

export type Activity =
  | { kind: 'lesson' | 'challenge'; courseId: string; lessonId: string }
  | { kind: 'session'; sessionId: string }
  | { kind: 'practice' };

/**
 * Tell the server about finished training. Signed-in only; returns null for
 * guests or when the server can't be reached (progress is never blocked on it).
 */
export async function recordActivity(activity: Activity): Promise<ActivityResult | null> {
  if (!get(currentUser)) return null;
  const response = await authedFetch('/api/journey/activity', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...activity, localDate: localYmd() }),
  }).catch(() => null);
  if (!response?.ok) return null;
  return response.json();
}

export async function loadStats(): Promise<Omit<ActivityResult, 'awarded'> | null> {
  if (!get(currentUser)) return null;
  const response = await authedFetch(`/api/journey/stats?today=${localYmd()}`, { cache: 'no-store' }).catch(() => null);
  return response?.ok ? response.json() : null;
}
