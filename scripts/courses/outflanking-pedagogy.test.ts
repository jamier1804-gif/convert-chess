import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/outflanking.json'), 'utf8'),
) as Course;

function pieceSquare(fen: string, type: 'k' | 'p', color: 'w' | 'b'): string | undefined {
  return new Chess(fen).board().flat().find((piece) => piece?.type === type && piece.color === color)?.square;
}

function fileIndex(square: string): number {
  return square.charCodeAt(0) - 97;
}

describe('Outflanking pedagogy', () => {
  it('declares the four-checkpoint curriculum on every line', () => {
    const expected = ['approach', 'outflank', 'escort', 'promote'];
    for (const line of course.lines) {
      expect(line.planCheckpoints.map((checkpoint) => checkpoint.id), line.id).toEqual(expected);
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        expect(expected, `${line.id} ply ${step.ply}`).toContain(step.checkpointId);
      }
    }
  });

  it('never regresses to approach after the first outflank or escort step of a line', () => {
    const order = ['approach', 'outflank', 'escort', 'promote'];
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

  it('every outflank ply is a king move that genuinely widens the king\'s distance from the pawn\'s own file, independently re-verified from the board', () => {
    let outflankCount = 0;
    for (const line of course.lines) {
      const pawnFile = fileIndex(pieceSquare(line.startFen, 'p', 'w') as string);
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      whiteSteps.forEach((step) => {
        if (step.checkpointId !== 'outflank') return;
        outflankCount += 1;

        const kingBefore = pieceSquare(step.fenBefore, 'k', 'w') as string;
        const kingAfter = pieceSquare(step.fenAfter, 'k', 'w') as string;
        expect(kingBefore, `${line.id} ply ${step.ply} must be a king move`).not.toBe(kingAfter);

        const offsetBefore = Math.abs(fileIndex(kingBefore) - pawnFile);
        const offsetAfter = Math.abs(fileIndex(kingAfter) - pawnFile);
        expect(offsetAfter, `${line.id} ply ${step.ply} must widen away from the pawn's file`).toBeGreaterThan(offsetBefore);
      });
    }
    // The course is supposed to actually teach this trick somewhere.
    expect(outflankCount).toBeGreaterThan(0);
  });

  it('every line either widens at least once, or starts already at its widest point and heads straight into escort', () => {
    for (const line of course.lines) {
      const pawnFile = fileIndex(pieceSquare(line.startFen, 'p', 'w') as string);
      const startOffset = Math.abs(fileIndex(pieceSquare(line.startFen, 'k', 'w') as string) - pawnFile);
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      const hasOutflank = whiteSteps.some((step) => step.checkpointId === 'outflank');
      const maxOffsetSeen = Math.max(
        startOffset,
        ...whiteSteps.map((step) => Math.abs(fileIndex(pieceSquare(step.fenAfter, 'k', 'w') as string) - pawnFile)),
      );
      if (!hasOutflank) {
        expect(maxOffsetSeen, `${line.id} never widens and never starts wide`).toBe(startOffset);
        expect(whiteSteps[0]?.checkpointId, `${line.id} should open straight into escort`).toBe('escort');
      }
    }
  });

  it('never reuses the old rotating filler templates anywhere in the course', () => {
    const bannedTemplates = [
      "After Black’s reply, reassess the same plan before moving.",
      'Keep the king active while changing the direction of the opposition battle.',
      'Use the extra space to slip around the defending king instead of meeting it head-on.',
      'Approach from an angle and force the defending king away from one key square.',
      'this line uses',
    ];
    for (const line of course.lines) {
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        for (const banned of bannedTemplates) {
          expect(step.coachText ?? '', `${line.id} ply ${step.ply}`).not.toContain(banned);
        }
      }
    }
  });

  it("every 'outflank' ply's coachText names the destination square it independently re-verifies as a widening move", () => {
    let outflankCount = 0;
    for (const line of course.lines) {
      const pawnFile = fileIndex(pieceSquare(line.startFen, 'p', 'w') as string);
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      whiteSteps.forEach((step) => {
        if (step.checkpointId !== 'outflank') return;
        outflankCount += 1;
        const to = pieceSquare(step.fenAfter, 'k', 'w') as string;
        const from = pieceSquare(step.fenBefore, 'k', 'w') as string;
        expect(Math.abs(fileIndex(to) - pawnFile), `${line.id} ply ${step.ply}`).toBeGreaterThan(
          Math.abs(fileIndex(from) - pawnFile),
        );
        expect(step.coachText ?? '', `${line.id} ply ${step.ply} coachText must name ${to}`).toContain(to);
      });
    }
    expect(outflankCount).toBeGreaterThan(0);
  });

  it('does not repeat identical coachText for two different plies of the same line', () => {
    for (const line of course.lines) {
      const seen = new Map<string, number>();
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        const text = step.coachText ?? '';
        expect(seen.has(text), `${line.id} ply ${step.ply} repeats ply ${seen.get(text)}'s coachText verbatim`).toBe(false);
        seen.set(text, step.ply);
      }
    }
  });

  it('every white step keeps its tablebase-verified acceptedMoves', () => {
    for (const line of course.lines) {
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        expect(Array.isArray(step.acceptedMoves), `${line.id} ply ${step.ply}`).toBe(true);
        expect(step.acceptedMoves?.length ?? 0, `${line.id} ply ${step.ply}`).toBeGreaterThan(0);
        expect(step.acceptedMoves, `${line.id} ply ${step.ply} must include the played move`).toContain(step.moveUci);
      }
    }
  });
});
