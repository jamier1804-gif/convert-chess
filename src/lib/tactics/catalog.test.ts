import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { PLANNED_TACTICS_COURSES, TACTICS_COURSES } from './catalog';
import { pickLesson, type TacticsPuzzle } from './pick';

const pool = (id: string): TacticsPuzzle[] =>
  JSON.parse(readFileSync(resolve(process.cwd(), `static/pools/tactics/${id}.json`), 'utf8')).puzzles;
const lessons = TACTICS_COURSES.flatMap((c) => c.lessons.map((l) => ({ course: c, lesson: l })));

describe('tactics catalogue', () => {
  it('has unique course ids and unique lesson ids within each course', () => {
    expect(new Set(TACTICS_COURSES.map((c) => c.id)).size).toBe(TACTICS_COURSES.length);
    for (const c of TACTICS_COURSES) expect(new Set(c.lessons.map((l) => l.id)).size).toBe(c.lessons.length);
  });

  it('does not list a planned course that is already built', () => {
    const built = new Set(TACTICS_COURSES.map((c) => c.id));
    for (const p of PLANNED_TACTICS_COURSES) expect(built.has(p.id), p.id).toBe(false);
  });

  it('gives every course a position for its card', () => {
    for (const c of TACTICS_COURSES) expect(() => new Chess(c.fen), c.id).not.toThrow();
  });

  it('gives every lesson explanation text and an ask', () => {
    for (const { lesson } of lessons) {
      expect(lesson.learn.length, lesson.id).toBeGreaterThanOrEqual(3);
      expect(lesson.ask.length, lesson.id).toBeGreaterThan(5);
    }
  });

  for (const { course, lesson } of lessons) {
    describe(`${course.id}/${lesson.id}`, () => {
      const puzzles = pool(lesson.pool);

      it('has as many puzzles as it claims', () => {
        expect(puzzles.length).toBeGreaterThanOrEqual(lesson.count);
        expect(pickLesson(puzzles, lesson.count)).toHaveLength(lesson.count);
      });

      it('has puzzles that are legal start to finish, with a note', () => {
        for (const p of pickLesson(puzzles, lesson.count)) {
          const game = new Chess(p.fen);
          for (const uci of p.moves) expect(game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }), `${p.id} ${uci}`).toBeTruthy();
          expect(p.note.length, p.id).toBeGreaterThan(10);
        }
      });
    });
  }
});
