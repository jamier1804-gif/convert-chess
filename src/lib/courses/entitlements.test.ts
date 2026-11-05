import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { freeLessonKeys, freeLessonsInOrder, isFreeLesson, remainingFreeLessons } from './entitlements';
import type { TracksFile } from './types';

const tracks = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8')) as TracksFile;

describe('lesson entitlements', () => {
  const free = freeLessonKeys(tracks);

  it('makes short lessons and selected full lessons free and leaves other longer lessons as previews', () => {
    const fullFree = (courseId: string, id: string, examples: number) => examples <= 2 || (courseId === 'pawn-endgame-fundamentals' && ['rule-of-the-square-box', 'promoting-passed-pawn-1', 'pawn-race-1'].includes(id)) || (courseId === 'rook-endgames' && id === 'rook-lucena-1');
    const published = tracks.tracks.flatMap((track) =>
      track.courses.filter((course) => course.available).flatMap((course) =>
        (course.levels ?? []).map((lesson) => ({ courseId: course.id, lesson })),
      ),
    );
    expect(free.size).toBe(published.filter(({ courseId, lesson }) => fullFree(courseId, lesson.id, lesson.examples)).length);
    for (const { courseId, lesson } of published) {
      expect(isFreeLesson(free, courseId, lesson.id), `${courseId}:${lesson.id}`).toBe(fullFree(courseId, lesson.id, lesson.examples));
    }
  });

  it('opens the complete advertised Lucena and Opposition lessons', () => {
    expect(isFreeLesson(free, 'rook-endgames', 'rook-lucena-1')).toBe(true);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'opposition-white-to-move')).toBe(true);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'distant-opposition-1')).toBe(false);
    expect(isFreeLesson(free, 'rook-endgames', 'rook-philidor-1')).toBe(false);
  });

  it('opens complete beginner lessons on promotion and pawn races', () => {
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'promoting-passed-pawn-1')).toBe(true);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'pawn-race-1')).toBe(true);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'creating-passed-pawn-1')).toBe(false);
  });

  it('keeps the four single-example checkmate lessons fully free', () => {
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-shrink-the-box')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'rook-build-the-barrier')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-rook-ladder')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'two-rook-ladder')).toBe(true);
    expect(isFreeLesson(free, 'rook-endgames', 'rook-passive-1')).toBe(false);
  });

  it('lists the free lessons left after the ones already finished', () => {
    const all = freeLessonsInOrder(tracks);
    expect(all.length).toBeGreaterThanOrEqual(5);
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
