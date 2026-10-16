import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { LEVELS } from '$lib/levels';
import { streakFrom, XP_REWARDS, type StreakInfo } from '$lib/journey/rewards';
import { findCatalogLesson } from './lessonCatalog';

// Server owner of journey XP and active days (xp_events). Every reward has
// a fixed key; inserting an existing key does nothing, so a repeated request
// can never pay twice.

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export type RewardKind = 'lesson' | 'challenge' | 'exam_pass' | 'workout' | 'skill' | 'day';

export interface RewardEvent {
  key: string;
  kind: RewardKind;
  amount: number;
  localDate: string | null;
  createdAt?: string;
}

export const rewardKeys = {
  lesson: (courseId: string, lessonId: string) => `lesson:${courseId}.${lessonId}`,
  challenge: (courseId: string, lessonId: string) => `challenge:${courseId}.${lessonId}`,
  examPass: (level: number) => `exam_pass:${level}`,
  workout: (localDate: string) => `workout:${localDate}`,
  skill: (skillId: string, localDate: string) => `skill:${skillId}:${localDate}`,
  day: (localDate: string) => `day:${localDate}`,
};

/** Insert events, skipping keys that already exist. Returns the XP newly paid. */
export async function grant(userId: string, events: RewardEvent[]): Promise<number> {
  if (!events.length) return 0;
  const inserted = await db.from('xp_events').upsert(
    events.map((event) => ({
      user_id: userId, event_key: event.key, kind: event.kind, amount: event.amount,
      local_date: event.localDate, ...(event.createdAt ? { created_at: event.createdAt } : {}),
    })),
    { onConflict: 'user_id,event_key', ignoreDuplicates: true },
  ).select('amount');
  if (inserted.error) throw new Error(inserted.error.message);
  return (inserted.data ?? []).reduce((sum, row) => sum + (row.amount as number), 0);
}

export interface JourneyStats extends StreakInfo {
  xp: number;
  /** Active days in the last two weeks, newest first (YYYY-MM-DD). */
  recentDays: string[];
}

export async function statsFor(userId: string, today: string): Promise<JourneyStats> {
  const result = await db.from('xp_events').select('kind, amount, local_date').eq('user_id', userId).limit(5000);
  if (result.error) throw new Error(result.error.message);
  const rows = result.data ?? [];
  const xp = rows.reduce((sum, row) => sum + (row.amount as number), 0);
  const days = rows.filter((row) => row.kind === 'day' && row.local_date).map((row) => row.local_date as string);
  const recentDays = [...new Set(days)].filter((day) => day <= today).sort().reverse().slice(0, 14);
  return { xp, recentDays, ...streakFrom(days, today) };
}

const isoOrUndefined = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : undefined;

/**
 * Pay rewards for progress made before XP existed, or on another path:
 * lessons and drills finished (from the synced progress blob) and exams
 * passed (from level_progress). Idempotent; never creates active days, so
 * old progress can't build a streak.
 */
export async function reconcile(userId: string): Promise<number> {
  const [progress, levels, existing] = await Promise.all([
    db.from('user_progress').select('data').eq('user_id', userId).maybeSingle(),
    db.from('level_progress').select('level, exam_passed, first_passed_at').eq('user_id', userId),
    db.from('xp_events').select('event_key').eq('user_id', userId).neq('kind', 'day').limit(5000),
  ]);
  if (existing.error) throw new Error(existing.error.message);
  const have = new Set((existing.data ?? []).map((row) => row.event_key as string));
  const events: RewardEvent[] = [];

  const courses = (progress.data?.data as { courses?: Record<string, { learnCompletedAt?: string; challengeCompletedAt?: string }> } | null)?.courses ?? {};
  const known = new Set(LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons.map((ref) => `${ref.courseId}.${ref.lessonId}`))));
  for (const [key, line] of Object.entries(courses)) {
    if (!known.has(key) || !line || typeof line !== 'object') continue;
    const [courseId, lessonId] = key.split('.');
    if (!findCatalogLesson(courseId, lessonId)) continue;
    if (line.learnCompletedAt && !have.has(rewardKeys.lesson(courseId, lessonId))) {
      events.push({ key: rewardKeys.lesson(courseId, lessonId), kind: 'lesson', amount: XP_REWARDS.lesson, localDate: null, createdAt: isoOrUndefined(line.learnCompletedAt) });
    }
    if (line.challengeCompletedAt && !have.has(rewardKeys.challenge(courseId, lessonId))) {
      events.push({ key: rewardKeys.challenge(courseId, lessonId), kind: 'challenge', amount: XP_REWARDS.challenge, localDate: null, createdAt: isoOrUndefined(line.challengeCompletedAt) });
    }
  }
  for (const row of levels.data ?? []) {
    if (row.exam_passed && !have.has(rewardKeys.examPass(row.level))) {
      events.push({ key: rewardKeys.examPass(row.level), kind: 'exam_pass', amount: XP_REWARDS.examPass, localDate: null, createdAt: isoOrUndefined(row.first_passed_at) });
    }
  }
  return grant(userId, events);
}
