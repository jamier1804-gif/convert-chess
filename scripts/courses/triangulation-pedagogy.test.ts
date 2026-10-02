import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/triangulation.json'), 'utf8'),
) as Course;

function pieceSquare(fen: string, type: 'k' | 'p', color: 'w' | 'b'): string | undefined {
  return new Chess(fen).board().flat().find((piece) => piece?.type === type && piece.color === color)?.square;
}

describe('Triangulation pedagogy', () => {
  it('declares the four-checkpoint curriculum on every line', () => {
    const expected = ['approach', 'triangulate', 'escort', 'promote'];
    for (const line of course.lines) {
      expect(line.planCheckpoints.map((checkpoint) => checkpoint.id), line.id).toEqual(expected);
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        expect(expected, `${line.id} ply ${step.ply}`).toContain(step.checkpointId);
      }
    }
  });

  it('never falls back to approach after the first triangulation or escort of a line', () => {
    const order = ['approach', 'triangulate', 'escort', 'promote'];
    for (const line of course.lines) {
      let leftApproach = false;
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        if (step.checkpointId !== 'approach') leftApproach = true;
        else expect(leftApproach, `${line.id} ply ${step.ply} regressed to approach`).toBe(false);
        expect(order, line.id).toContain(step.checkpointId);
      }
    }
  });

  it('marks promote only on the ply that actually queens the pawn, and only as the final learner move', () => {
    for (const line of course.lines) {
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      whiteSteps.forEach((step, index) => {
        const isPromotion = step.moveUci.length === 5;
        if (step.checkpointId === 'promote') {
          expect(isPromotion, `${line.id} ply ${step.ply}`).toBe(true);
          expect(index, `${line.id} ply ${step.ply} promote must be the last learner move`).toBe(whiteSteps.length - 1);
        }
        if (isPromotion) {
          expect(step.checkpointId, `${line.id} ply ${step.ply}`).toBe('promote');
        }
      });
    }
  });

  it('independently re-verifies every checkpoint as a genuine three-square circuit that repeats the placement with Black to move', () => {
    let triangulateCount = 0;
    for (const line of course.lines) {
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      whiteSteps.forEach((step, index) => {
        if (step.checkpointId !== 'triangulate') return;
        triangulateCount += 1;
        expect(index, `${line.id} ply ${step.ply}`).toBeGreaterThanOrEqual(2);
        const endIndex = line.mainLine.indexOf(step);
        const sequence = line.mainLine.slice(endIndex - 4, endIndex + 1);
        expect(sequence.map((candidate) => candidate.mover), line.id).toEqual(['white', 'black', 'white', 'black', 'white']);
        expect(sequence[0].fenBefore.split(' ')[0], `${line.id} repeats its piece placement`)
          .toBe(sequence[4].fenAfter.split(' ')[0]);

        const whiteSquares = [
          pieceSquare(sequence[0].fenBefore, 'k', 'w'),
          pieceSquare(sequence[0].fenAfter, 'k', 'w'),
          pieceSquare(sequence[2].fenAfter, 'k', 'w'),
        ];
        expect(new Set(whiteSquares).size, `${line.id} uses three distinct White king squares`).toBe(3);
        expect(pieceSquare(sequence[4].fenAfter, 'k', 'w'), `${line.id} White king returns home`).toBe(whiteSquares[0]);
        expect(pieceSquare(sequence[1].fenAfter, 'k', 'b'), `${line.id} Black king leaves its square`)
          .not.toBe(pieceSquare(sequence[0].fenBefore, 'k', 'b'));
        expect(pieceSquare(sequence[3].fenAfter, 'k', 'b'), `${line.id} Black king returns home`)
          .toBe(pieceSquare(sequence[0].fenBefore, 'k', 'b'));
      });
    }
    // The course is supposed to actually teach this trick somewhere.
    expect(triangulateCount).toBeGreaterThan(0);
  });

  it('never reuses the old rotating filler templates anywhere in the course', () => {
    const bannedTemplates = [
      'Preserve the pawn structure while forcing the opposing king to commit first',
      'The destination matters less than arriving there with the correct side to move',
      'Use the triangle to lose a tempo and return with the move handed to the opponent',
      'The goal is wonderfully strange: take three moves to reach a square you could reach in one',
    ];
    for (const line of course.lines) {
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        for (const banned of bannedTemplates) {
          expect(step.coachText ?? '', `${line.id} ply ${step.ply}`).not.toContain(banned);
        }
      }
    }
  });

  it("every 'triangulate' ply's coachText names the return square re-derived independently from the board", () => {
    let triangulateCount = 0;
    for (const line of course.lines) {
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      whiteSteps.forEach((step, index) => {
        if (step.checkpointId !== 'triangulate') return;
        triangulateCount += 1;
        const home = pieceSquare(step.fenAfter, 'k', 'w');
        const endIndex = line.mainLine.indexOf(step);
        const homeBefore = pieceSquare(line.mainLine[endIndex - 4].fenBefore, 'k', 'w');
        expect(home, `${line.id} ply ${step.ply} return square sanity`).toBe(homeBefore);
        expect(step.coachText ?? '', `${line.id} ply ${step.ply} coachText must name ${home}`).toContain(
          home as string,
        );
      });
    }
    expect(triangulateCount).toBeGreaterThan(0);
  });
});
