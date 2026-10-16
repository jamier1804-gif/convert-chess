import { describe, expect, it } from 'vitest';
import catalog from '../../static/lesson-catalog.json';
import { EXAM_SIZE, LEVELS, currentLevel, examPlan, levelById, levelLessons, nextLevel } from './levels';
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

  it('every level up to 1800 has a live exam; 2000+ has none yet', () => {
    expect(LEVELS.filter((level) => level.examLive).map((level) => level.id)).toEqual([1000, 1200, 1400, 1600, 1800]);
  });

  it('1800 is five corresponding-squares and five queen-against-pawn positions', () => {
    expect(examPlan(levelById(1800)!)).toEqual([
      { theme: 'corresponding-squares', skillId: 'corresponding-squares', count: 5 },
      { theme: 'queen-vs-pawn-draw', skillId: 'queen-vs-pawn-draws', count: 5 },
    ]);
  });

  it('1400 splits its exam across all four skills', () => {
    expect(examPlan(levelById(1400)!)).toEqual([
      { theme: 'kp-draw', skillId: 'kp-draws', count: 3 },
      { theme: 'king-manoeuvre', skillId: 'king-manoeuvres', count: 3 },
      { theme: 'pawn-majority', skillId: 'pawn-play', count: 2 },
      { theme: 'queen-vs-pawn', skillId: 'queen-vs-pawn', count: 2 },
    ]);
  });

  it('a stored draw is always played as a draw; wins take the theme goal', () => {
    expect(goalFor('square', 'draw')).toBe('draw');
    expect(goalFor('square', 'win')).toBe('promote');
    expect(goalFor('queen-mate', 'win')).toBe('mate');
    expect(goalFor('lucena', 'win')).toBe('win');
    expect(goalFor('queen-vs-pawn', 'win')).toBe('win-pawn');
    expect(goalFor('philidor', 'draw')).toBe('draw');
  });

  it('1200 splits its exam across all four skills', () => {
    expect(examPlan(levelById(1200)!)).toEqual([
      { theme: 'square', skillId: 'square', count: 3 },
      { theme: 'opposition', skillId: 'opposition', count: 3 },
      { theme: 'passed-pawn', skillId: 'passed-pawns', count: 2 },
      { theme: 'pawn-race', skillId: 'pawn-race', count: 2 },
    ]);
  });

  it('1000 is four queen mates, three rook mates and three ladders', () => {
    expect(examPlan(levelById(1000)!)).toEqual([
      { theme: 'queen-mate', skillId: 'queen-mate', count: 4 },
      { theme: 'rook-mate', skillId: 'rook-mate', count: 3 },
      { theme: 'ladder-mate', skillId: 'ladder-mates', count: 3 },
    ]);
  });

  it('every live exam fills EXAM_SIZE from themes that belong to that level', () => {
    for (const level of LEVELS.filter((candidate) => candidate.examLive)) {
      const plan = examPlan(level);
      expect(plan.reduce((sum, slot) => sum + slot.count, 0)).toBe(EXAM_SIZE);
      for (const slot of plan) expect(PRACTICE_THEMES[slot.theme].level).toBe(level.id);
    }
  });

  it('1600 is five Lucena and five Philidor', () => {
    expect(examPlan(levelById(1600)!)).toEqual([
      { theme: 'lucena', skillId: 'lucena', count: 5 },
      { theme: 'philidor', skillId: 'philidor', count: 5 },
    ]);
  });

  it('current level is the highest passed; next is the one above', () => {
    expect(currentLevel([])).toBeNull();
    expect(nextLevel(null)?.id).toBe(1000);
    expect(currentLevel([1200, 1600])?.id).toBe(1600);
    expect(nextLevel(levelById(1600))?.id).toBe(1800);
    expect(nextLevel(levelById(2000))).toBeNull();
  });
});
