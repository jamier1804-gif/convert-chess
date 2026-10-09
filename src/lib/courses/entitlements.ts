// Which lessons a free account can open.
//
// The first FREE_LESSONS_PER_TRACK lessons of every homepage section are
// free, so a free player can try each kind of endgame. Everything else,
// course tests included, is Premium. "First" follows the homepage order in
// tracks.json, so reordering a section moves its free lessons with it.

import type { TracksFile } from './types';

export const FREE_LESSONS_PER_TRACK = 2;

const lessonKey = (courseId: string, lineId: string) => `${courseId}:${lineId}`;

/** `courseId:lineId` for every free lesson in the manifest. */
export function freeLessonKeys(tracks: TracksFile): Set<string> {
  const keys = new Set<string>();
  for (const track of tracks.tracks) {
    const lessons = track.courses.flatMap((course) =>
      course.available ? (course.levels ?? []).map((level) => lessonKey(course.id, level.id)) : [],
    );
    for (const key of lessons.slice(0, FREE_LESSONS_PER_TRACK)) keys.add(key);
  }
  return keys;
}

export function isFreeLesson(free: Set<string>, courseId: string, lineId: string): boolean {
  return free.has(lessonKey(courseId, lineId));
}

/** Fetches the manifest and checks one lesson. False if the manifest can't load. */
export async function fetchIsFreeLesson(courseId: string, lineId: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetcher('/tracks.json');
    if (!res.ok) return false;
    return isFreeLesson(freeLessonKeys(await res.json()), courseId, lineId);
  } catch {
    return false;
  }
}
