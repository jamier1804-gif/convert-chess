// Which lessons a free account can open in full. Every lesson can be sampled:
// lessons with up to two examples and selected full lessons are completely free; longer lessons expose their
// first two examples through the preview endpoint before asking for Premium.

import { LEVELS } from '../levels';
import type { TracksFile } from './types';

/**
 * Selected lessons available in full to everyone, including visitors from ads.
 */
const FULL_FREE_LESSONS: ReadonlySet<string> = new Set([
  'pawn-endgame-fundamentals:rule-of-the-square-box',
  'pawn-endgame-fundamentals:opposition-white-to-move',
  'pawn-endgame-fundamentals:promoting-passed-pawn-1',
  'pawn-endgame-fundamentals:pawn-race-1',
  'rook-endgames:rook-lucena-1',
]);

const lessonKey = (courseId: string, lineId: string) => `${courseId}:${lineId}`;

interface TierLesson {
  courseId: string;
  lineId: string;
  title: string;
}

/** Each tier's published lessons, in Journey order. */
function journeyLessonsByTier(tracks: TracksFile): TierLesson[][] {
  const lessons = new Map<string, { title: string; examples: number }>();
  for (const track of tracks.tracks) {
    for (const course of track.courses) {
      if (!course.available) continue;
      for (const level of course.levels ?? []) {
        lessons.set(lessonKey(course.id, level.id), { title: level.title, examples: level.examples });
      }
    }
  }
  return LEVELS.map((tier) => {
    const seen = new Set<string>();
    return tier.skills.flatMap((skill) => skill.lessons).flatMap(({ courseId, lessonId }) => {
      const key = lessonKey(courseId, lessonId);
      const lesson = lessons.get(key);
      if (!lesson || (lesson.examples > 2 && !FULL_FREE_LESSONS.has(key)) || seen.has(key)) return [];
      seen.add(key);
      return [{ courseId, lineId: lessonId, title: lesson.title }];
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
    lessons.map((l) => ({ ...l, href: `/courses/${l.courseId}/${l.lineId}/learn` })),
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
