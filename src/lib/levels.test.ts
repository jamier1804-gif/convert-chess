import { describe, expect, it } from 'vitest';
import catalog from '../../static/lesson-catalog.json';
import { LEVELS, currentLevel, levelById, levelLessons, nextLevel } from './levels';
import { PRACTICE_THEMES, goalFor } from './practice/themes';

const catalogLessons = new Set(
  (catalog as any).tracks.flatMap((track: any) =>
    track.courses.flatMap((course: any) => (course.levels ?? []).map((level: any) => `${course.id}/${level.id}`)),
  ),
);

describe('the ladder', () => {
  it('runs 1000, 1200, 1400, 1600, 1800, 2000+', () => {
    expect(LEVELS.map((level) => level.label)).toEqual(['1000', '1200', '1400', '1600', '1800', '2000+']);
  });

  it('only maps lessons that exist, each to one level', () => {
    const refs = LEVELS.flatMap((level) => levelLessons(level).map((ref) => `${ref.courseId}/${ref.lessonId}`));
    for (const ref of refs) expect(catalogLessons, ref).toContain(ref);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it('levels up to 1800 have graded skills; 2000+ has none yet', () => {
    expect(LEVELS.filter((level) => level.skills.some((skill) => skill.examTheme)).map((level) => level.id)).toEqual([1000, 1200, 1400, 1600, 1800]);
  });

  it('every graded skill draws from a pool filed under its own level', () => {
    for (const level of LEVELS) {
      for (const skill of level.skills) if (skill.examTheme) expect(PRACTICE_THEMES[skill.examTheme].level, skill.id).toBe(level.id);
    }
  });

  it('a stored draw is always played as a draw; wins take the theme goal', () => {
    expect(goalFor('square', 'draw')).toBe('draw');
    expect(goalFor('square', 'win')).toBe('promote');
    expect(goalFor('queen-mate', 'win')).toBe('mate');
    expect(goalFor('lucena', 'win')).toBe('win');
    expect(goalFor('queen-vs-pawn', 'win')).toBe('win-pawn');
    expect(goalFor('philidor', 'draw')).toBe('draw');
  });

  it('current level is the highest passed; next is the one above', () => {
    expect(currentLevel([])).toBeNull();
    expect(nextLevel(null)?.id).toBe(1000);
    expect(currentLevel([1200, 1600])?.id).toBe(1600);
    expect(nextLevel(levelById(1600))?.id).toBe(1800);
    expect(nextLevel(levelById(2000))).toBeNull();
  });
});
