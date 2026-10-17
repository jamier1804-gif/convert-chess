// Tablebase-checks every lesson, offline: reads the fixtures built by
// scripts/courses/build-tb-fixture.mjs (<=7-piece positions) and the
// engine-verdict fixture the operator curates for 8+-piece starts in
// pawn-endgame-fundamentals and advanced-pawn-endgames, and cross-checks
// every course against them. No network, no engine — see
// scripts/courses/lib/verifyLesson.mjs for the build-time version of these
// same checks.

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import type { Course, Line, LineResult, Side } from './types';

type TbShort = 'w' | 'd' | 'l';
type TbPosition = { r: TbShort; m?: Record<string, TbShort> };
type TbFixture = { source: string; generatedFrom: string[]; positions: Record<string, TbPosition> };

type EngineVerdict = {
  startFen: string;
  learner: Side;
  best: { san: string; score: string }[];
  lineMove: string;
  lineMoveScore: string;
  verdict: LineResult | 'unsettled';
  expectedResult: LineResult | null;
  note?: string;
};
type EngineFixture = { source: string; scenes: Record<string, EngineVerdict> };

const RESULT: Record<TbShort, LineResult> = { w: 'win', d: 'draw', l: 'loss' };
const INVERT: Record<LineResult, LineResult> = { win: 'loss', loss: 'win', draw: 'draw' };

function pieceCount(fen: string): number {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

function fenKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

const courseDir = resolve(process.cwd(), 'content/courses');
const courseFiles = readdirSync(courseDir).filter((file) => file.endsWith('.json')).sort();
const courses: Course[] = courseFiles.map(
  (file) => JSON.parse(readFileSync(resolve(courseDir, file), 'utf8')) as Course,
);

const tbFixture = JSON.parse(
  readFileSync(resolve(process.cwd(), 'src/lib/courses/fixtures/course-tablebase.json'), 'utf8'),
) as TbFixture;

const engineFixture = JSON.parse(
  readFileSync(resolve(process.cwd(), 'src/lib/courses/fixtures/engine-start-verdicts.json'), 'utf8'),
) as EngineFixture;

function tbEntry(fen: string): TbPosition | undefined {
  return tbFixture.positions[fenKey(fen)];
}

// Result for the side to move at fen, per the fixture.
function rootResult(fen: string): LineResult {
  const entry = tbEntry(fen);
  if (!entry) throw new Error(`no fixture entry for ${fen} — regenerate with node scripts/courses/build-tb-fixture.mjs`);
  return RESULT[entry.r];
}

// Result from the learner's point of view at fen.
function learnerResult(fen: string, learnerSide: Side): LineResult {
  const toMove: Side = new Chess(fen).turn() === 'w' ? 'white' : 'black';
  const result = rootResult(fen);
  return toMove === learnerSide ? result : INVERT[result];
}

function fensOf(line: Line): string[] {
  return [line.startFen, ...line.mainLine.flatMap((step) => [step.fenBefore, step.fenAfter])];
}

function legalUcis(fen: string): Set<string> {
  const game = new Chess(fen);
  return new Set(game.moves({ verbose: true }).map((move) => move.from + move.to + (move.promotion ?? '')));
}

// Pre-existing content whose acceptedMoves don't yet equal the tablebase
// keep-set (older builders predate this gate). Empty until a mismatch is
// found and filed here with a reason.
const ACCEPT_SET_EXEMPT: string[] = [];

const UNSETTLED = ['pawn-endgame-fundamentals/pawn-breakthroughs-6'];

describe('every <=7-piece position has a fixture entry', () => {
  for (const course of courses) {
    for (const line of course.lines) {
      const fens = fensOf(line).filter((fen) => pieceCount(fen) <= 7);
      if (!fens.length) continue;
      it(`${course.id}/${line.id}`, () => {
        for (const fen of fens) {
          expect(tbEntry(fen), `${fen} — regenerate with node scripts/courses/build-tb-fixture.mjs`).toBeDefined();
        }
      });
    }
  }
});

describe('learner steps (<=7 pieces)', () => {
  for (const course of courses) {
    for (const line of course.lines) {
      const learnerSteps = line.mainLine.filter(
        (step) => step.mover === line.sideToMove && pieceCount(step.fenBefore) <= 7,
      );
      if (!learnerSteps.length) continue;

      describe(`${course.id}/${line.id}`, () => {
        for (const step of learnerSteps) {
          it(`ply ${step.ply}: acceptedMoves are legal and include the teaching move`, () => {
            const legal = legalUcis(step.fenBefore);
            for (const uci of step.acceptedMoves ?? []) {
              expect(legal.has(uci), `${uci} at ${step.fenBefore}`).toBe(true);
            }
            expect(step.acceptedMoves ?? []).toContain(step.moveUci);
          });

          // The tablebase lookup happens inside the test body (not at describe
          // time) so a missing fixture entry fails this one test cleanly
          // instead of throwing during collection and aborting the file.
          const exempt = ACCEPT_SET_EXEMPT.includes(`${course.id}/${line.id}`);
          const test = exempt ? it.skip : it;
          test(`ply ${step.ply}: accepted-move set is consistent with the tablebase result`, () => {
            const before = learnerResult(step.fenBefore, line.sideToMove);
            if (before === 'loss') {
              // "Every losing move" is not a meaningful accept set — just check
              // the curated list is non-empty and legal (no widening).
              const legal = legalUcis(step.fenBefore);
              expect((step.acceptedMoves ?? []).length).toBeGreaterThan(0);
              for (const uci of step.acceptedMoves ?? []) expect(legal.has(uci)).toBe(true);
              return;
            }
            const moveMap = tbEntry(step.fenBefore)?.m ?? {};
            const keepSet = Object.keys(moveMap)
              .filter((uci) => RESULT[moveMap[uci]] === before)
              .sort();
            if (line.sceneRole === 'experiment') {
              const after = learnerResult(step.fenAfter, line.sideToMove);
              if (after === before) {
                expect([...(step.acceptedMoves ?? [])].sort()).toEqual(keepSet);
              } else {
                expect(step.acceptedMoves ?? []).toEqual([step.moveUci]);
                for (const uci of keepSet) {
                  if (uci === step.moveUci) continue;
                  expect(uci in (step.betterMoves ?? {}), `${uci} at ${step.fenBefore}`).toBe(true);
                }
              }
              return;
            }
            expect([...(step.acceptedMoves ?? [])].sort()).toEqual(keepSet);
          });
        }

        if (line.sceneRole === 'experiment') {
          it('every betterMoves entry keeps the pre-move result, and at least one learner step drops it', () => {
            let dropped = false;
            for (const step of learnerSteps) {
              const before = learnerResult(step.fenBefore, line.sideToMove);
              const after = learnerResult(step.fenAfter, line.sideToMove);
              if (after !== before) dropped = true;
              const moveMap = tbEntry(step.fenBefore)?.m ?? {};
              for (const uci of Object.keys(step.betterMoves ?? {})) {
                expect(moveMap[uci], `${uci} at ${step.fenBefore}`).toBeDefined();
                expect(RESULT[moveMap[uci]]).toBe(before);
              }
            }
            expect(dropped).toBe(true);
          });
        }
      });
    }
  }
});

describe('scripted (non-learner) steps (<=7 pieces)', () => {
  for (const course of courses) {
    for (const line of course.lines) {
      const opponentSteps = line.mainLine.filter(
        (step) => step.mover !== line.sideToMove && pieceCount(step.fenBefore) <= 7,
      );
      if (!opponentSteps.length) continue;

      describe(`${course.id}/${line.id}`, () => {
        for (const step of opponentSteps) {
          it(`ply ${step.ply}: ${step.moveSan} keeps the result unless it's a listed opponentMistake`, () => {
            const before = learnerResult(step.fenBefore, line.sideToMove);
            const after = learnerResult(step.fenAfter, line.sideToMove);
            const mistakeSan = line.opponentMistakes?.[step.ply];
            if (mistakeSan !== undefined) {
              expect(mistakeSan).toBe(step.moveSan);
              expect(after, 'opponentMistakes entry does not change the result (stale annotation)').not.toBe(before);
            } else {
              expect(after).toBe(before);
            }
          });
        }
      });
    }
  }
});

describe('opponentMistakes annotations are well-formed', () => {
  for (const course of courses) {
    for (const line of course.lines) {
      if (!line.opponentMistakes || Object.keys(line.opponentMistakes).length === 0) continue;
      it(`${course.id}/${line.id}: every entry names a real opponent step with a matching, result-changing SAN`, () => {
        for (const [plyText, san] of Object.entries(line.opponentMistakes!)) {
          const ply = Number(plyText);
          const step = line.mainLine.find((candidate) => candidate.ply === ply);
          expect(step, `no step at ply ${ply}`).toBeDefined();
          if (!step) continue;
          expect(step.mover, `ply ${ply} is a learner move, not an opponent move`).not.toBe(line.sideToMove);
          expect(step.moveSan).toBe(san);
          if (pieceCount(step.fenBefore) <= 7) {
            const before = learnerResult(step.fenBefore, line.sideToMove);
            const after = learnerResult(step.fenAfter, line.sideToMove);
            expect(after, 'does not change the result (stale annotation)').not.toBe(before);
          }
        }
      });
    }
  }
});

describe('every line declares expectedResult, except the unsettled allowlist', () => {
  for (const course of courses) {
    for (const line of course.lines) {
      const fullId = `${course.id}/${line.id}`;
      it(fullId, () => {
        if (UNSETTLED.includes(fullId)) {
          expect(line.expectedResult, `${fullId} is unsettled and must not declare expectedResult`).toBeUndefined();
        } else {
          expect(['win', 'draw', 'loss']).toContain(line.expectedResult);
        }
      });
    }
  }
});

describe('expectedResult matches the tablebase (<=7-piece starts)', () => {
  for (const course of courses) {
    for (const line of course.lines) {
      if (pieceCount(line.startFen) > 7) continue;
      const fullId = `${course.id}/${line.id}`;
      if (UNSETTLED.includes(fullId)) continue;
      it(fullId, () => {
        const start = learnerResult(line.startFen, line.sideToMove);
        if (line.sceneRole === 'experiment') {
          const lastFen = line.mainLine.at(-1)?.fenAfter ?? line.startFen;
          expect(line.expectedResult).toBe(learnerResult(lastFen, line.sideToMove));
        } else {
          // Lesson lines declare the start result, whether or not an
          // opponentMistakes annotation changes the result along the way.
          expect(line.expectedResult).toBe(start);
        }
      });
    }
  }
});

describe('engine-verified 8+ piece starts (pawn-endgame-fundamentals, advanced-pawn-endgames)', () => {
  const scoped = courses.filter(
    (course) => course.id === 'pawn-endgame-fundamentals' || course.id === 'advanced-pawn-endgames',
  );
  for (const course of scoped) {
    for (const line of course.lines) {
      if (pieceCount(line.startFen) <= 7) continue;
      const key = `${course.id}/${line.id}`;
      it(`${key}: has a matching engine fixture entry`, () => {
        const entry = engineFixture.scenes[key];
        expect(entry, `missing engine fixture entry for ${key}`).toBeDefined();
        if (!entry) return;
        expect(entry.startFen).toBe(line.startFen);
        expect(entry.learner).toBe(line.sideToMove);
        expect(line.expectedResult ?? null).toBe(entry.expectedResult);
        if (entry.expectedResult !== entry.verdict) {
          expect(entry.note, `${key}: expectedResult differs from verdict but has no note`).toBeTruthy();
        }
      });
    }
  }

  it('every engine fixture entry refers to an existing line', () => {
    const known = new Set<string>();
    for (const course of courses) for (const line of course.lines) known.add(`${course.id}/${line.id}`);
    for (const key of Object.keys(engineFixture.scenes)) {
      expect(known.has(key), `${key} does not match any course/line id`).toBe(true);
    }
  });
});
