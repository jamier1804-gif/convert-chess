// Which lessons a free account can open.
//
// The first FREE_LESSONS_PER_TIER lessons of every Elo tier on the homepage
// Journey are free, so a free player can start each tier and try each kind of
// endgame. Everything else is Premium. "First" follows the skill order in
// LEVELS (src/lib/levels.ts), so reordering a tier moves its free lessons with
// it. The catalog only filters out lessons that aren't published yet.

import { LEVELS } from '../levels';
import type { TracksFile } from './types';

export const FREE_LESSONS_PER_TIER = 2;

const lessonKey = (courseId: string, lineId: string) => `${courseId}:${lineId}`;

interface TierLesson {
  courseId: string;
  lineId: string;
  title: string;
}

/** Each tier's published lessons, in Journey order. */
function journeyLessonsByTier(tracks: TracksFile): TierLesson[][] {
  const titles = new Map<string, string>();
  for (const track of tracks.tracks) {
    for (const course of track.courses) {
      if (!course.available) continue;
      for (const level of course.levels ?? []) titles.set(lessonKey(course.id, level.id), level.title);
    }
  }
  return LEVELS.map((tier) => {
    const seen = new Set<string>();
    return tier.skills.flatMap((skill) => skill.lessons).flatMap(({ courseId, lessonId }) => {
      const key = lessonKey(courseId, lessonId);
      const title = titles.get(key);
      if (title === undefined || seen.has(key)) return [];
      seen.add(key);
      return [{ courseId, lineId: lessonId, title }];
    });
  });
}

/** `courseId:lineId` for every free lesson. */
export function freeLessonKeys(tracks: TracksFile): Set<string> {
  return new Set(freeLessonsInOrder(tracks).map((l) => lessonKey(l.courseId, l.lineId)));
}

export function isFreeLesson(free: Set<string>, courseId: string, lineId: string): boolean {
  return free.has(lessonKey(courseId, lineId));
}

export interface FreeLessonRef {
  courseId: string;
  lineId: string;
  title: string;
  href: string;
}

/** Every free lesson, in Journey order. */
export function freeLessonsInOrder(tracks: TracksFile): FreeLessonRef[] {
  return journeyLessonsByTier(tracks).flatMap((lessons) =>
    lessons.slice(0, FREE_LESSONS_PER_TIER).map((l) => ({ ...l, href: `/courses/${l.courseId}/${l.lineId}/learn` })),
  );
}

/**
 * Free lessons the learner hasn't finished (excluding the one just
 * finished), so a lesson's end can point at a free next step instead of
 * only at locked Premium lessons.
 */
export function remainingFreeLessons(
  tracks: TracksFile,
  isDone: (courseId: string, lineId: string) => boolean,
  current: { courseId: string; lineId: string },
): FreeLessonRef[] {
  return freeLessonsInOrder(tracks).filter((l) =>
    !(l.courseId === current.courseId && l.lineId === current.lineId) && !isDone(l.courseId, l.lineId),
  );
}

/** Fetches the manifest and checks one lesson. False if the manifest can't load. */
export async function fetchIsFreeLesson(courseId: string, lineId: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetcher('/lesson-catalog.json');
    if (!res.ok) return false;
    return isFreeLesson(freeLessonKeys(await res.json()), courseId, lineId);
  } catch {
    return false;
  }
}
