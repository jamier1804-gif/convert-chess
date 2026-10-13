// Contract for the shipped content/challenges/*.json. The build
// (scripts/challenges/build-lesson-challenges.mjs) proves the chess against
// the tablebase; this re-checks, without any network, that what shipped is
// internally consistent and that every position passes the same runtime
// legality guard the board uses.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { validatePosition } from '$lib/trainer/validatePosition';
import type { Course } from '$lib/courses/types';
import { GAME_BY_KEY } from '$lib/data/skills';
import type { ChallengeFile } from './types';

const root = process.cwd();
const dir = resolve(root, 'content/challenges');
const files: ChallengeFile[] = readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(resolve(dir, name), 'utf8')) as ChallengeFile);

const legalUcis = (fen: string) => new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
const toMove = (fen: string) => (fen.split(' ')[1] === 'b' ? 'black' : 'white');

describe('lesson challenge data', () => {
  it('ships the prototype challenges', () => {
    const lessons = files.flatMap((file) => Object.keys(file.challenges));
    expect(lessons).toEqual(expect.arrayContaining(['rule-of-the-square-box', 'opposition-white-to-move']));
  });

  for (const file of files) {
    const course = JSON.parse(readFileSync(resolve(root, `content/courses/${file.courseId}.json`), 'utf8')) as Course;

    for (const [lessonId, challenge] of Object.entries(file.challenges)) {
      describe(`${file.courseId}/${lessonId}`, () => {
        it('belongs to a real lesson, was verified, and uses the agreed modes', () => {
          const lessonIds = course.learnLineIds?.length ? course.learnLineIds : course.lines.map((line) => line.id);
          expect(lessonIds).toContain(lessonId);
          expect(challenge.lessonId).toBe(lessonId);
          expect(challenge.verified).toBe('tablebase');
          expect(challenge.items).toHaveLength(3);
          const modes = challenge.items.map((item) => item.kind);
          expect(modes).toContain('safe-or-blunder');
          // At least one drill is played out against an opponent: Convert It,
          // Mate Rush for checkmates, or Hold the Draw for lessons about
          // defending.
          expect(modes.some((kind) => kind === 'convert-it' || kind === 'mate-rush' || kind === 'hold-the-draw')).toBe(true);
          for (const kind of modes) expect(GAME_BY_KEY[kind]).toBeDefined();
          expect(new Set(challenge.items.map((item) => item.id)).size).toBe(challenge.items.length);
        });

        for (const item of challenge.items) {
          it(`${item.id}: legal position and consistent answer`, () => {
            const legality = validatePosition(item.fen);
            expect(legality.valid, `${item.fen}: ${legality.reasons.join(', ')}`).toBe(true);
            expect(item.prompt && item.explanation && item.failText).toBeTruthy();

            if (item.kind === 'safe-or-blunder') {
              expect(toMove(item.fen)).toBe(item.moverSide);
              expect(legalUcis(item.fen)).toContain(item.proposedMove);
              if (item.verdict === 'safe') {
                expect(item.refutation).toBeNull();
                return;
              }
              const after = new Chess(item.fen);
              after.move({ from: item.proposedMove.slice(0, 2), to: item.proposedMove.slice(2, 4), promotion: item.proposedMove[4] });
              // A blunder that ends the game (stalemate) has nothing to punish.
              if (after.isGameOver()) {
                expect(item.refutation).toBeNull();
                return;
              }
              const replies = legalUcis(after.fen());
              expect(item.refutation).not.toBeNull();
              expect(item.refutation!.accepted.length).toBeGreaterThan(0);
              expect(item.refutation!.accepted.length).toBeLessThan(replies.length);
              for (const uci of item.refutation!.accepted) expect(replies).toContain(uci);
              expect(item.refutation!.accepted).toContain(item.refutation!.solution);
              expect(item.refutation!.failText).toBeTruthy();
              return;
            }
            expect(toMove(item.fen)).toBe(item.learnerSide);
            if (item.kind === 'hold-the-draw') {
              expect(item.result).toBe('draw');
              expect(item.surviveMoves).toBeGreaterThan(0);
            } else {
              expect(item.result).toBe('win');
              expect(item.maxLearnerMoves).toBeGreaterThan(0);
            }
          });
        }
      });
    }
  }
});
