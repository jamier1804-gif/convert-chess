import { describe, expect, it } from 'vitest';
import catalog from '../../static/lesson-catalog.json';
import { LEVELS, levelById, levelForTag, ratingGuideText } from './levels';

const catalogLessons = new Set(
  (catalog as any).tracks.flatMap((track: any) =>
    track.courses.flatMap((course: any) => (course.levels ?? []).map((level: any) => `${course.id}/${level.id}`)),
  ),
);

describe('LEVELS', () => {
  it('has eight levels with ids 1–8 in order', () => {
    expect(LEVELS.map((level) => level.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(LEVELS.map((level) => level.name)).toEqual([
      'Beginner', 'Novice', 'Improver', 'Club', 'Strong club', 'Tournament', 'Expert', 'Master path',
    ]);
  });

  it('makes only L1 and L2 free', () => {
    expect(LEVELS.filter((level) => level.isFree).map((level) => level.id)).toEqual([1, 2]);
  });

  it('only maps lessons that exist in the catalogue', () => {
    for (const level of LEVELS) {
      for (const ref of level.lessons) expect(catalogLessons, `${level.id}: ${ref.courseId}/${ref.lessonId}`).toContain(`${ref.courseId}/${ref.lessonId}`);
    }
  });

  it('maps each lesson to at most one level', () => {
    const refs = LEVELS.flatMap((level) => level.lessons.map((ref) => `${ref.courseId}/${ref.lessonId}`));
    expect(new Set(refs).size).toBe(refs.length);
  });

  it('every available level has position tags, and each tag belongs to one level', () => {
    for (const level of LEVELS.filter((candidate) => candidate.available)) expect(level.positionTags.length).toBeGreaterThan(0);
    const tags = LEVELS.flatMap((level) => level.positionTags);
    expect(new Set(tags).size).toBe(tags.length);
    expect(levelForTag('lucena')?.id).toBe(5);
    expect(levelForTag('philidor')?.id).toBe(5);
  });

  it('only level 5 is available for now; the rest are coming soon', () => {
    expect(LEVELS.filter((level) => level.available).map((level) => level.id)).toEqual([5]);
  });

  it('level 5 is Lucena + Philidor', () => {
    const level = levelById(5)!;
    expect(level.available).toBe(true);
    expect(level.positionTags).toEqual(['lucena', 'philidor']);
    expect(level.lessons.map((ref) => ref.lessonId)).toEqual(['rook-lucena-1', 'rook-philidor-1']);
  });

  it('always labels the rating as a rough guide', () => {
    for (const level of LEVELS) expect(ratingGuideText(level)).toMatch(/^Rough guide: /);
  });
});
