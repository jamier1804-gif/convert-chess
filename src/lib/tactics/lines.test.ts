import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { PUZZLE_SUBJECTS } from './registry';

const courses = PUZZLE_SUBJECTS.openings.courses;
const lineLessons = courses.filter((c) => c.id !== 'opening-traps').flatMap((c) => c.lessons.filter((l) => l.lines).map((l) => ({ course: c.id, lesson: l })));
const traps = courses.find((c) => c.id === 'opening-traps')!;
const play = (line: string) => { const g = new Chess(); for (const san of line.split(/\s+/)) g.move(san); return g; };

describe('opening lessons practise their own line', () => {
  it('every variation of an opening is a line lesson', () => {
    expect(lineLessons.length).toBe(44);
  });

  for (const { course, lesson } of lineLessons) {
    it(`${course}/${lesson.id}: one legal line, shown from a side, with no puzzles`, () => {
      expect(lesson.lines).toHaveLength(1);
      const [part] = lesson.lines!;
      expect(() => play(part.line)).not.toThrow();
      expect(part.orientation).toMatch(/^(white|black)$/);
      expect(lesson.pool).toBeNull();
      expect(lesson.count).toBe(1);
      // The lesson's own moves first, then the masters' theory to eight moves a side.
      expect(part.line.startsWith(lesson.board!.line!)).toBe(true);
      expect(part.line.split(/\s+/).length).toBeGreaterThanOrEqual(16);
    });
  }

  it('no two lessons of a course practise the same line', () => {
    for (const course of courses) {
      const ls = course.lessons.filter((l) => l.lines?.length === 1).map((l) => l.lines![0].line.split(/\s+/));
      for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
        let k = 0;
        while (k < 16 && ls[i][k] === ls[j][k]) k++;
        expect(k, `${course.id}: lessons ${i} and ${j}`).toBeLessThan(14);
      }
    }
  });

  it('the defences are shown from Black', () => {
    const side = (id: string) => lineLessons.find((l) => l.lesson.id === id)!.lesson.lines![0].orientation;
    expect(side('french-advance')).toBe('black');
    expect(side('najdorf')).toBe('black');
    expect(side('kings-indian-attack')).toBe('white');
    expect(side('morphy')).toBe('white');
  });
});

describe('opening traps practise the trap itself', () => {
  for (const lesson of traps.lessons) {
    it(`${lesson.id}: spring it, then don't fall for it, from the side that plays each`, () => {
      expect(lesson.pool).toBeNull();
      const [spring, avoid] = lesson.lines!;
      expect(spring.title).toBe('Spring the trap');
      expect(avoid.title).toBe("Don't fall for it");
      const sprung = play(spring.line);
      // The trap ends in mate, or (the Elephant trap) with the springer a piece up.
      if (lesson.id !== 'elephant-trap') expect(sprung.isCheckmate()).toBe(true);
      // Both lines start the same way, and part where the defender goes right.
      const a = spring.line.split(' '), b = avoid.line.split(' ');
      expect(a.slice(0, 4)).toEqual(b.slice(0, 4));
      expect(avoid.orientation).not.toBe(spring.orientation);
      expect(() => play(avoid.line)).not.toThrow();
      expect(play(avoid.line).isCheckmate()).toBe(false);
    });
  }
});
