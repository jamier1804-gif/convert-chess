import { describe, expect, it } from 'vitest';
import { FREE_COURSE_IDS, isFreeCourse } from './entitlements';

describe('course entitlements', () => {
  it('keeps one starter course free in each of the five tracks', () => {
    expect(FREE_COURSE_IDS.size).toBe(5);
    expect(isFreeCourse('basic-checkmates')).toBe(true);
    expect(isFreeCourse('opposition-key-squares')).toBe(true);
    expect(isFreeCourse('cutting-off-the-king')).toBe(true);
    expect(isFreeCourse('bishop-knight-mate')).toBe(true);
    expect(isFreeCourse('queen-vs-pawn-7th')).toBe(true);
  });

  it('locks the rest of the library', () => {
    expect(isFreeCourse('lucena-position')).toBe(false);
  });
});
