import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEVELS } from '$lib/levels';
import { FREE_LESSONS_PER_TIER, freeLessonKeys, freeLessonsInOrder, isFreeLesson, remainingFreeLessons } from './entitlements';
import type { TracksFile } from './types';

const tracks = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8')) as TracksFile;

describe('lesson entitlements', () => {
  const free = freeLessonKeys(tracks);

  const tiersWithLessons = LEVELS.filter((level) => level.skills.some((skill) => skill.lessons.length));

  it('frees the first two lessons of every Journey tier', () => {
    expect(free.size).toBe(tiersWithLessons.length * FREE_LESSONS_PER_TIER);
    for (const level of tiersWithLessons) {
      const lessons = [...new Set(level.skills.flatMap((s) => s.lessons.map((l) => `${l.courseId}:${l.lessonId}`)))];
      lessons.forEach((key, i) => {
        const [courseId, lineId] = key.split(':');
        expect(isFreeLesson(free, courseId, lineId), key).toBe(i < FREE_LESSONS_PER_TIER);
      });
    }
  });

  it('opens the lessons a new player sees first in each tier', () => {
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-shrink-the-box')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'rook-build-the-barrier')).toBe(true);
    expect(isFreeLesson(free, 'rook-endgames', 'rook-lucena-1')).toBe(true);
    expect(isFreeLesson(free, 'rook-endgames', 'rook-passive-1')).toBe(false);
  });

  it('lists the free lessons left after the ones already finished', () => {
    const all = freeLessonsInOrder(tracks);
    expect(all).toHaveLength(tiersWithLessons.length * FREE_LESSONS_PER_TIER);
    const [first, second, third] = all;
    const left = remainingFreeLessons(
      tracks,
      (c, l) => c === first.courseId && l === first.lineId,
      { courseId: second.courseId, lineId: second.lineId },
    );
    expect(left[0]).toEqual(third);
    expect(left).toHaveLength(all.length - 2);
    expect(third.href).toBe(`/courses/${third.courseId}/${third.lineId}/learn`);
  });
});
