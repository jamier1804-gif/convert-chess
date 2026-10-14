import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FREE_LESSONS_PER_TRACK, freeLessonKeys, freeLessonsInOrder, isFreeLesson, remainingFreeLessons } from './entitlements';
import type { TracksFile } from './types';

const tracks = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8')) as TracksFile;

describe('lesson entitlements', () => {
  const free = freeLessonKeys(tracks);

  it('frees the first two lessons of every homepage section', () => {
    expect(free.size).toBe(tracks.tracks.length * FREE_LESSONS_PER_TRACK);
    for (const track of tracks.tracks) {
      const lessons = track.courses.flatMap((c) => (c.available ? (c.levels ?? []).map((l) => [c.id, l.id] as const) : []));
      lessons.forEach(([courseId, lineId], i) => {
        expect(isFreeLesson(free, courseId, lineId)).toBe(i < FREE_LESSONS_PER_TRACK);
      });
    }
  });

  it('follows the section, not the course, when a section has several courses', () => {
    expect(isFreeLesson(free, 'queen-vs-pawn-endgames', 'queen-pawn-1')).toBe(true);
    expect(isFreeLesson(free, 'queen-vs-pawn-endgames', 'queen-rook-pawn-1')).toBe(true);
    expect(isFreeLesson(free, 'rook-endgames', 'rook-passive-1')).toBe(false);
  });

  it('lists the free lessons left after the ones already finished', () => {
    const all = freeLessonsInOrder(tracks);
    expect(all).toHaveLength(tracks.tracks.length * FREE_LESSONS_PER_TRACK);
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
