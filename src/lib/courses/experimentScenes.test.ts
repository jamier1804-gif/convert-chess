import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { classifyLearnMove } from './acceptedMoves';
import type { Course } from './types';

type TablebaseMove = {
  uci: string;
  san: string;
  category: 'win' | 'loss' | 'draw';
  dtz: number;
  dtm: number;
};

type TablebasePosition = {
  category: 'win' | 'loss' | 'draw';
  dtz: number;
  dtm: number;
  moves: TablebaseMove[];
};

type TablebaseFixture = {
  positions: Record<string, TablebasePosition>;
};

const pawnEndgameFundamentals = JSON.parse(
  readFileSync(resolve(process.cwd(), 'content/courses/pawn-endgame-fundamentals.json'), 'utf8'),
) as Course;

const advancedPawnEndgames = JSON.parse(
  readFileSync(resolve(process.cwd(), 'content/courses/advanced-pawn-endgames.json'), 'utf8'),
) as Course;

const fixture = JSON.parse(
  readFileSync(
    resolve(process.cwd(), 'src/lib/courses/fixtures/distant-opposition-experiments.tablebase.json'),
    'utf8',
  ),
) as TablebaseFixture;

function findLine(course: Course, id: string) {
  return course.lines.find((candidate) => candidate.id === id);
}

describe('distant-opposition-1..4,6 (pawn-endgame-fundamentals, ≤7 pieces, tablebase-verified)', () => {
  const ids = ['distant-opposition-1', 'distant-opposition-2', 'distant-opposition-3', 'distant-opposition-4', 'distant-opposition-6'];

  for (const id of ids) {
    describe(id, () => {
      const line = findLine(pawnEndgameFundamentals, id);

      it('is a verified experiment scene whose learner-POV result is loss', () => {
        expect(line).toBeDefined();
        expect(line?.sceneRole).toBe('experiment');
        expect(line?.verified).toBe('tablebase');
        expect(line?.expectedResult).toBe('loss');
      });

      it('starts from a position the fixture confirms is a draw with best play', () => {
        if (!line) throw new Error('line not found');
        const step1 = line.mainLine[0];
        const position = fixture.positions[step1.fenBefore];
        expect(position, `missing fixture entry for ${step1.fenBefore}`).toBeDefined();
        expect(position.category).toBe('draw');
      });

      it('offers exactly the drawing moves as betterMoves at ply 1, and the teaching move loses', () => {
        if (!line) throw new Error('line not found');
        const step1 = line.mainLine[0];
        const position = fixture.positions[step1.fenBefore];
        // The fixture's category is for the side to move after the listed move, so a
        // move that keeps White's draw is recorded there as 'draw' too (symmetric result).
        const drawingMoves = position.moves.filter((move) => move.category === 'draw').map((move) => move.uci).sort();
        expect(Object.keys(step1.betterMoves ?? {}).sort()).toEqual(drawingMoves);
        // 'win' there is from Black's point of view after White's move, i.e. a loss for White.
        const teachingMove = position.moves.find((move) => move.uci === step1.moveUci);
        expect(teachingMove?.category).toBe('win');
      });

      it('classifies every betterMoves key as better-move, and a losing non-teaching move as wrong', () => {
        if (!line) throw new Error('line not found');
        const step1 = line.mainLine[0];
        for (const uci of Object.keys(step1.betterMoves ?? {})) {
          const verdict = classifyLearnMove(step1, uci.slice(0, 2), uci.slice(2, 4));
          expect(verdict.kind, uci).toBe('better-move');
        }
        const position = fixture.positions[step1.fenBefore];
        const losingNonTeaching = position.moves.find((move) => move.category === 'win' && move.uci !== step1.moveUci);
        if (!losingNonTeaching) throw new Error(`no losing non-teaching move found for ${id}`);
        const verdict = classifyLearnMove(step1, losingNonTeaching.uci.slice(0, 2), losingNonTeaching.uci.slice(2, 4));
        expect(verdict.kind).toBe('wrong');
      });
    });
  }
});

// outflank-round-4, corresponding-squares-5 and outside-passer-3 all start from
// 8+ piece positions, so none of this is tablebase-checkable; the betterMoves
// keys come from engine evidence curated by hand (documented in the PR).
describe('8+ piece experiment scenes (advanced-pawn-endgames, engine-only evidence)', () => {
  const cases: { id: string; keys: string[]; expectedResult: 'win' | 'draw' | 'loss' | undefined }[] = [
    { id: 'outflank-round-4', keys: ['e4d3', 'e4f3'], expectedResult: 'loss' },
    { id: 'corresponding-squares-5', keys: ['e2d2', 'e2f2'], expectedResult: 'loss' },
    { id: 'outside-passer-3', keys: ['b2b3'], expectedResult: undefined },
  ];

  for (const { id, keys, expectedResult } of cases) {
    describe(id, () => {
      const line = findLine(advancedPawnEndgames, id);

      it('has no sceneRole, since 8+ piece starts cannot be tablebase-verified', () => {
        expect(line).toBeDefined();
        expect(line?.sceneRole).toBeUndefined();
        expect(line?.expectedResult).toBe(expectedResult);
      });

      it('lists exactly the curated betterMoves at ply 1, each legal and classified as better-move', () => {
        if (!line) throw new Error('line not found');
        const step1 = line.mainLine[0];
        expect(Object.keys(step1.betterMoves ?? {}).sort()).toEqual([...keys].sort());
        for (const uci of keys) {
          const probe = new Chess(step1.fenBefore);
          const move = probe.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
          expect(move, `${uci} should be legal at ${step1.fenBefore}`).toBeTruthy();
          const verdict = classifyLearnMove(step1, uci.slice(0, 2), uci.slice(2, 4));
          expect(verdict.kind, uci).toBe('better-move');
        }
      });
    });
  }

  it('never claims the outside-passer-3 test move (a3) loses', () => {
    const line = findLine(advancedPawnEndgames, 'outside-passer-3');
    if (!line) throw new Error('line not found');
    const step1 = line.mainLine[0];
    for (const text of Object.values(step1.betterMoves ?? {})) {
      expect(text).not.toMatch(/\bloses?\b/i);
    }
  });
});

describe('corresponding-squares-6', () => {
  it('accepts both Kd2 and Kf2 at ply 1, matching the coach text ("Both d2 and f2 are fine")', () => {
    const line = findLine(advancedPawnEndgames, 'corresponding-squares-6');
    if (!line) throw new Error('line not found');
    const step1 = line.mainLine[0];
    expect(step1.acceptedMoves).toContain('e2d2');
    expect(step1.acceptedMoves).toContain('e2f2');
    expect(classifyLearnMove(step1, 'e2', 'f2').kind).toBe('correct-alternative');
  });
});
