// Which lessons a free account can open in full. Access is decided per
// course (a skill on the homepage): a course is either free in full or
// Premium in full, so what the catalogue says matches what opens. Premium
// lessons can still be sampled: their first two examples open through the
// preview endpoint before asking for Premium.

import { LEVELS } from '../levels';
import type { TracksFile } from './types';

/**
 * Skills (courses) that are free in full: enough to show the site works,
 * not the techniques people arrive looking for.
 *
 * The Rule of the Square and Pawn Races are the demo — short, self-contained
 * and the natural first endgames. The Opposition, Lucena, Passed Pawns and
 * Queen vs. Pawn used to be here, but they are the most-searched endgames on
 * the internet: giving them away in full meant search traffic landed, got
 * exactly what it came for, and left (3,900 visits to 0 sales, Oct-Nov 2026).
 * Every Premium course still opens its first two examples to anyone.
 *
 * The three Essential Mates skills stay free and are not in the catalogue
 * (the 1000 chapter is hidden); the "free lesson" links still point at them.
 */
const FREE_SKILLS: ReadonlySet<string> = new Set([
  'queen-mate', 'rook-mate', 'ladder-mates',
  'square', 'pawn-race',
]);

/** Whether a homepage course (skill) is free in full. */
export function isFreeSkill(skillId: string): boolean {
  return FREE_SKILLS.has(skillId);
}

const lessonKey = (courseId: string, lineId: string) => `${courseId}:${lineId}`;

interface TierLesson {
  courseId: string;
  lineId: string;
  title: string;
}

/** Each tier's published lessons, in Journey order. */
function journeyLessonsByTier(tracks: TracksFile): TierLesson[][] {
  const lessons = new Map<string, { title: string }>();
  for (const track of tracks.tracks) {
    for (const course of track.courses) {
      if (!course.available) continue;
      for (const level of course.levels ?? []) {
        lessons.set(lessonKey(course.id, level.id), { title: level.title });
      }
    }
  }
  return LEVELS.map((tier) => {
    const seen = new Set<string>();
    return tier.skills.filter((skill) => FREE_SKILLS.has(skill.id)).flatMap((skill) => skill.lessons).flatMap(({ courseId, lessonId }) => {
      const key = lessonKey(courseId, lessonId);
      const lesson = lessons.get(key);
      if (!lesson || seen.has(key)) return [];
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
