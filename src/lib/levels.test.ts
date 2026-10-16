import { describe, expect, it } from 'vitest';
import catalog from '../../static/lesson-catalog.json';
import { LEVELS, levelById, levelForTheme, ratingGuideText } from './levels';
import { PRACTICE_THEMES, type PracticeThemeId } from './practice/themes';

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

  it('every available level has position themes, and every theme agrees on its level', () => {
    for (const level of LEVELS.filter((candidate) => candidate.available)) expect(level.positionTags.length).toBeGreaterThan(0);
    for (const theme of Object.keys(PRACTICE_THEMES) as PracticeThemeId[]) {
      expect(levelForTheme(theme)?.id).toBe(PRACTICE_THEMES[theme].level);
    }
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
