import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { PUZZLE_SUBJECTS } from './registry';

const lineLessons = PUZZLE_SUBJECTS.openings.courses.flatMap((c) => c.lessons.filter((l) => l.line).map((l) => ({ course: c.id, lesson: l })));

describe("opening lessons practise their own line", () => {
  it('every variation of an opening is a line lesson, and the traps keep their puzzles', () => {
    expect(lineLessons.length).toBe(44);
    const traps = PUZZLE_SUBJECTS.openings.courses.find((c) => c.id === 'opening-traps')!;
    expect(traps.lessons.every((l) => !l.line && l.pool)).toBe(true);
  });

  for (const { course, lesson } of lineLessons) {
    it(`${course}/${lesson.id}: a legal line, shown from a side, with no puzzles`, () => {
      const game = new Chess();
      for (const san of lesson.line!.split(/\s+/)) expect(() => game.move(san), san).not.toThrow();
      expect(lesson.lineSide).toMatch(/^(white|black)$/);
      expect(lesson.pool).toBeNull();
      expect(lesson.count).toBe(1);
      // The lesson's own moves first, then the masters' theory to eight moves a side.
      expect(lesson.line!.startsWith(lesson.board!.line!)).toBe(true);
      expect(lesson.line!.split(/\s+/).length).toBeGreaterThanOrEqual(16);
    });
  }

  it('no two lessons of a course practise the same line', () => {
    for (const course of PUZZLE_SUBJECTS.openings.courses) {
      const ls = course.lessons.filter((l) => l.line).map((l) => l.line!.split(/\s+/));
      for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
        let k = 0;
        while (k < 16 && ls[i][k] === ls[j][k]) k++;
        expect(k, `${course.id}: lessons ${i} and ${j}`).toBeLessThan(14);
      }
    }
  });

  it('the defences are shown from Black', () => {
    const side = (id: string) => lineLessons.find((l) => l.lesson.id === id)!.lesson.lineSide;
    expect(side('french-advance')).toBe('black');
    expect(side('najdorf')).toBe('black');
    expect(side('kings-indian-attack')).toBe('white');
    expect(side('morphy')).toBe('white');
  });
});
