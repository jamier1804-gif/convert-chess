import { describe, expect, it } from 'vitest';
import { FREE_COURSE_IDS, isFreeCourse } from './entitlements';

describe('course entitlements', () => {
  it('keeps the one shipped course free during the curriculum rebuild', () => {
    expect(FREE_COURSE_IDS.size).toBe(1);
    expect(isFreeCourse('basic-checkmates')).toBe(true);
  });

  it('locks the rest of the library', () => {
    expect(isFreeCourse('rook-endgames')).toBe(false);
  });
});
