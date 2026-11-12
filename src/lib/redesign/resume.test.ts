import { describe, expect, it } from 'vitest';
import { resumeFrom } from './progress';
import type { HomeLevel } from './types';

const levels = [{ courses: [{ id: 'c', lessons: [{ courseId: 'k', lessonId: 'a' }, { courseId: 'k', lessonId: 'b' }] }] }] as unknown as HomeLevel[];
const doneSet = (ids: string[]) => (_c: string, l: string) => ids.includes(l);

describe('"Continue your lesson"', () => {
  it('goes back to the last lesson while it is unfinished', () => {
    expect(resumeFrom('/courses/k/a/learn', levels, doneSet([]))).toBe('/courses/k/a/learn');
  });
  it('moves on to the next unfinished lesson once that one is done', () => {
    expect(resumeFrom('/courses/k/a/learn', levels, doneSet(['a']))).toBe('/courses/k/b/learn');
  });
  it('is gone once the whole course is finished', () => {
    expect(resumeFrom('/courses/k/b/learn', levels, doneSet(['a', 'b']))).toBeNull();
  });
});
