import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { boardFen } from './catalog';
import * as S from '$lib/strategy/detect';
import { ALL_PUZZLE_COURSES, PUZZLE_SUBJECTS, lessonHref } from './registry';
import { pickLesson, type TacticsPuzzle } from './pick';

const pool = (id: string): TacticsPuzzle[] =>
  JSON.parse(readFileSync(resolve(process.cwd(), `static/pools/tactics/${id}.json`), 'utf8')).puzzles;
const lessons = ALL_PUZZLE_COURSES.flatMap((c) => c.lessons.map((l) => ({ course: c, lesson: l })));

/** Which checker built each "spot it" pool, so a stale pool file is caught. */
const MAKERS: Record<string, S.SpotMaker> = {
  'spot-isolated': S.spotIsolated, 'spot-doubled': S.spotDoubled, 'spot-passed': S.spotPassed, 'spot-backward': S.spotBackward,
  'spot-outpost': S.spotOutpost, 'spot-open-file': S.spotOpenFile, 'spot-bad-bishop': S.spotBadBishop,
};
const spotPool = (id: string): (S.SpotQuestion & { id: string })[] =>
  JSON.parse(readFileSync(resolve(process.cwd(), `static/pools/strategy/${id}.json`), 'utf8')).questions;

describe('puzzle-subject catalogue', () => {
  it('has unique course ids across subjects, and unique lesson ids within each course', () => {
    expect(new Set(ALL_PUZZLE_COURSES.map((c) => c.id)).size).toBe(ALL_PUZZLE_COURSES.length);
    for (const c of ALL_PUZZLE_COURSES) expect(new Set(c.lessons.map((l) => l.id)).size).toBe(c.lessons.length);
  });

  it('files every course under the subject it names', () => {
    for (const [subject, { courses }] of Object.entries(PUZZLE_SUBJECTS)) for (const c of courses) expect(c.subject, c.id).toBe(subject);
  });

  it('does not list a planned course that is already built', () => {
    const built = new Set(ALL_PUZZLE_COURSES.map((c) => c.id));
    for (const { planned } of Object.values(PUZZLE_SUBJECTS)) for (const p of planned) expect(built.has(p.id), p.id).toBe(false);
  });

  it('gives every course a position for its card', () => {
    for (const c of ALL_PUZZLE_COURSES) expect(() => new Chess(c.fen), c.id).not.toThrow();
  });

  it('gives every lesson explanation text, and an ask if it has puzzles or questions', () => {
    for (const { lesson } of lessons) {
      expect(lesson.learn.length, lesson.id).toBeGreaterThanOrEqual(3);
      if (lesson.pool || lesson.spot) expect(lesson.ask.length, lesson.id).toBeGreaterThan(5);
    }
  });

  it('shows a legal position and a caption wherever a lesson has a board', () => {
    for (const { lesson } of lessons) {
      if (!lesson.board) continue;
      expect(boardFen(lesson.board), `${lesson.id}: ${lesson.board.line ?? lesson.board.fen}`).not.toBeNull();
      expect(lesson.board.caption.length, lesson.id).toBeGreaterThan(5);
    }
  });

  it('gives an opening or strategy reading lesson with no puzzles a reason to exist: a board, or plain advice', () => {
    for (const { course, lesson } of lessons) if (!lesson.pool && !lesson.spot && course.subject === 'openings') expect(lesson.board, lesson.id).toBeDefined();
  });

  it('counts a reading lesson as one step', () => {
    for (const { lesson } of lessons) if (!lesson.pool && !lesson.spot) expect(lesson.count, lesson.id).toBe(1);
  });

  it('builds each lesson address under its subject', () => {
    const { course, lesson } = lessons[0];
    expect(lessonHref(course, lesson.id)).toBe(`/learn/${course.subject}/${course.id}/${lesson.id}`);
  });

  for (const { course, lesson } of lessons.filter((l) => l.lesson.spot)) {
    describe(`${course.id}/${lesson.id} (spot it)`, () => {
      const questions = spotPool(lesson.spot!);
      const make = MAKERS[lesson.spot!];

      it('has a checker, and enough questions', () => {
        expect(make, lesson.spot).toBeDefined();
        expect(questions.length).toBeGreaterThanOrEqual(lesson.count);
      });

      it('has questions the checker still agrees with, with answers on the board', () => {
        for (const q of questions.slice(0, lesson.count)) {
          const found = make(new Chess(q.fen));
          expect(found?.answers, q.id).toEqual(q.answers);
          expect(q.answers.every((a) => /^[a-h][1-8]$/.test(a)), q.id).toBe(true);
          expect(q.note.length, q.id).toBeGreaterThan(20);
        }
      });

      it('is illustrated by a position the checker agrees is an example', () => {
        expect(lesson.board, lesson.id).toBeDefined();
        expect(make(new Chess(boardFen(lesson.board!)!)), lesson.id).not.toBeNull();
      });
    });
  }

  for (const { course, lesson } of lessons.filter((l) => l.lesson.pool)) {
    describe(`${course.id}/${lesson.id}`, () => {
      const puzzles = pool(lesson.pool!);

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
