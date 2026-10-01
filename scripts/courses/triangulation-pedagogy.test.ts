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

  it('independently re-verifies every triangulate checkpoint against the board: the king returns to the exact square it stood on two White moves earlier, pawn unchanged throughout', () => {
    let triangulateCount = 0;
    for (const line of course.lines) {
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      whiteSteps.forEach((step, index) => {
        if (step.checkpointId !== 'triangulate') return;
        triangulateCount += 1;
        expect(index, `${line.id} ply ${step.ply}`).toBeGreaterThanOrEqual(2);

        const twoAgo = whiteSteps[index - 2];
        const oneAgo = whiteSteps[index - 1];

        // The king actually moved on this ply and on the one before it.
        const kingMovedThisPly = pieceSquare(step.fenBefore, 'k', 'w') !== pieceSquare(step.fenAfter, 'k', 'w');
        const kingMovedPriorPly = pieceSquare(oneAgo.fenBefore, 'k', 'w') !== pieceSquare(oneAgo.fenAfter, 'k', 'w');
        expect(kingMovedThisPly, `${line.id} ply ${step.ply} must be a king move`).toBe(true);
        expect(kingMovedPriorPly, `${line.id} ply ${step.ply} previous learner move must be a king move`).toBe(true);

        // Home square: where the king stood two White moves ago, i.e. before
        // it set off on the two-move detour.
        expect(pieceSquare(step.fenAfter, 'k', 'w'), `${line.id} ply ${step.ply} king returns home`)
          .toBe(pieceSquare(twoAgo.fenAfter, 'k', 'w'));
        // It genuinely left — the detour square differs from home.
        expect(pieceSquare(oneAgo.fenAfter, 'k', 'w'), `${line.id} ply ${step.ply} detour square differs from home`)
          .not.toBe(pieceSquare(twoAgo.fenAfter, 'k', 'w'));
        // The pawn never moved during the two-move loop.
        expect(pieceSquare(step.fenAfter, 'p', 'w'), `${line.id} ply ${step.ply} pawn unchanged`)
          .toBe(pieceSquare(twoAgo.fenAfter, 'p', 'w'));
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
        // Independently recompute the home square the same way
        // triangulationPedagogy.mjs's detector does, without trusting
        // checkpointId's label or the prose itself.
        const twoAgo = whiteSteps[index - 2];
        const home = pieceSquare(step.fenAfter, 'k', 'w');
        const homeBefore = pieceSquare(twoAgo.fenAfter, 'k', 'w');
        expect(home, `${line.id} ply ${step.ply} return square sanity`).toBe(homeBefore);
        expect(step.coachText ?? '', `${line.id} ply ${step.ply} coachText must name ${home}`).toContain(
          home as string,
        );
      });
    }
    expect(triangulateCount).toBeGreaterThan(0);
  });
});
