import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import forks from './teach/forks.json';
import { teachLesson, type TeachLesson } from './teach';
import { tacticsLesson } from './registry';

const FILES = { forks } as unknown as Record<string, { lessons: Record<string, TeachLesson> }>;
const legal = (fen: string, uci: string) =>
  new Chess(fen).moves({ verbose: true }).some((m) => m.from + m.to + (m.promotion ?? '') === uci);
const play = (fen: string, uci: string) => {
  const game = new Chess(fen);
  game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return game.fen();
};

describe.each(Object.entries(FILES))('taught lessons: %s', (course, file) => {
  for (const [lessonId, lesson] of Object.entries(file.lessons)) {
    describe(lessonId, () => {
      it('belongs to a lesson in the catalogue', () => {
        expect(tacticsLesson(course, lessonId), `${course}/${lessonId}`).toBeTruthy();
        expect(teachLesson(course, lessonId)).toBe(lesson);
      });
      it('says something before and after the scenes', () => {
        expect(lesson.intro.length).toBeGreaterThan(0);
        expect(lesson.takeaway.length).toBeGreaterThan(0);
      });
      for (const scene of lesson.scenes) {
        it(`${scene.id}: every move is legal and each step starts where the last one ended`, () => {
          let expected: string | null = null;
          for (const step of scene.steps) {
            if (expected) expect(step.fen).toBe(expected);
            expect(legal(step.fen, step.uci), `${scene.id} ${step.san}`).toBe(true);
            expect(play(step.fen, step.uci)).toBe(step.fenAfter);
            expected = step.fenAfter;
            if (step.reply) {
              expect(legal(step.fenAfter, step.reply.uci), `${scene.id} reply ${step.reply.san}`).toBe(true);
              expect(play(step.fenAfter, step.reply.uci)).toBe(step.reply.fen);
              expected = step.reply.fen;
            }
            for (const [uci, wrong] of Object.entries(step.refutations ?? {})) {
              expect(legal(step.fen, uci), `${scene.id} refuted ${uci}`).toBe(true);
              expect(wrong.text.length).toBeGreaterThan(0);
              if (wrong.reply) expect(legal(play(step.fen, uci), wrong.reply.uci)).toBe(true);
            }
          }
        });
        it(`${scene.id}: the coach says what to do, and the engine-checked flags are present`, () => {
          for (const step of scene.steps) {
            // The player adds "Play X." itself.
            expect(step.text.join(' ')).not.toMatch(/\bPlay [A-Za-z]/);
            if (scene.role === 'experiment') {
              expect(step.flawed, 'an experiment plays a mistake').toBe(true);
              expect(step.after.length).toBeGreaterThan(0);
              expect(step.reply, 'a mistake shows its punishment').toBeTruthy();
            } else {
              expect(step.flawed).toBeUndefined();
              expect(step.accepted).toContain(step.uci);
            }
            if (scene.role === 'test') expect(scene.ask.length).toBeGreaterThan(0);
            if (scene.role !== 'test') expect(step.text.length).toBeGreaterThan(0);
          }
        });
      }
    });
  }
});
