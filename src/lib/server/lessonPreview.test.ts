import { describe, expect, it } from 'vitest';
import { lessonExampleCount, previewLessonCourse, protectedLessonCourse } from './protectedLessonContent';

// The free preview of a Premium lesson must send only its first example:
// the rest of the lesson is what Premium sells.
describe('Premium lesson preview', () => {
  it('sends only the first two examples of a longer lesson', async () => {
    const full = await protectedLessonCourse('pawn-endgame-fundamentals', 'pawn-race-1');
    const preview = await previewLessonCourse('pawn-endgame-fundamentals', 'pawn-race-1');
    expect(full!.lines.length).toBeGreaterThan(2);
    expect(preview!.totalExamples).toBe(full!.lines.length);
    expect(preview!.course.lines).toHaveLength(2);
    expect(preview!.course.lines.map((line) => line.id)).toEqual(full!.lines.slice(0, 2).map((line) => line.id));
  });

  it('offers no preview of a one-example lesson (nothing left to sell)', async () => {
    expect(await lessonExampleCount('basic-checkmates', 'two-rook-ladder')).toBe(1);
    expect(await previewLessonCourse('basic-checkmates', 'two-rook-ladder')).toBeNull();
  });

  it('knows nothing about lessons that do not exist', async () => {
    expect(await previewLessonCourse('pawn-endgame-fundamentals', 'no-such-lesson')).toBeNull();
    expect(await lessonExampleCount('pawn-endgame-fundamentals', 'no-such-lesson')).toBe(0);
  });
});
