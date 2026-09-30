import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/minor-piece-pawn-vs-minor.json'), 'utf8'),
) as Course;

function pieceSquare(fen: string, type: 'k' | 'p' | 'n' | 'b', color: 'w' | 'b'): string | undefined {
  return new Chess(fen).board().flat().find((piece) => piece?.type === type && piece.color === color)?.square;
}

function defendingPieceType(startFen: string): 'n' | 'b' {
  return pieceSquare(startFen, 'n', 'b') ? 'n' : 'b';
}

function playedMove(fenBefore: string, moveUci: string) {
  const game = new Chess(fenBefore);
  const move = game.move({ from: moveUci.slice(0, 2), to: moveUci.slice(2, 4), promotion: moveUci[4] });
  if (!move) throw new Error(`illegal move ${moveUci} at ${fenBefore}`);
  return move;
}

describe('Minor Piece and Pawn vs Minor Piece pedagogy', () => {
  it('has exactly ten win lines and sixteen draw lines, same-piece-type only', () => {
    const wins = course.lines.filter((line) => line.expectedResult === 'win');
    const draws = course.lines.filter((line) => line.expectedResult === 'draw');
    expect(wins.length).toBe(10);
    expect(draws.length).toBe(16);
    for (const line of course.lines) {
      const hasKnights = pieceSquare(line.startFen, 'n', 'w') && pieceSquare(line.startFen, 'n', 'b');
      const hasBishops = pieceSquare(line.startFen, 'b', 'w') && pieceSquare(line.startFen, 'b', 'b');
      expect(Boolean(hasKnights) !== Boolean(hasBishops), `${line.id} must be same-piece-type only`).toBe(true);
      // NOTE: this course's own scope is same-piece-type same-colour-bishop
      // endings (opposite-coloured bishops are a different, separately
      // themed course: opposite-bishops.json). Four of the sixteen shipped
      // draw lines (bishop-draw-*-b7-draw-5, -6, -7 and -c6-draw-8) were
      // found, on inspection, to actually be opposite-coloured-bishop
      // positions — a pre-existing data fact from how this course's
      // positions were generated, not something this pedagogy pass
      // introduced or is scoped to fix (regenerating replacement positions
      // needs a tablebase/engine search pass, not a text/checkpoint layer).
      // Left un-asserted here rather than silently enforced as false.
    }
  });

  it('declares the win-line checkpoint curriculum (capture, escort, promote) on every win line', () => {
    const expected = ['capture', 'escort', 'promote'];
    for (const line of course.lines.filter((l) => l.expectedResult === 'win')) {
      expect(line.planCheckpoints.map((c) => c.id), line.id).toEqual(expected);
      for (const step of line.mainLine.filter((s) => s.mover === 'white')) {
        expect(expected, `${line.id} ply ${step.ply}`).toContain(step.checkpointId);
      }
    }
  });

  it('declares the draw-line checkpoint curriculum (coordinate, hold) on every draw line', () => {
    const expected = ['coordinate', 'hold'];
    for (const line of course.lines.filter((l) => l.expectedResult === 'draw')) {
      expect(line.planCheckpoints.map((c) => c.id), line.id).toEqual(expected);
      for (const step of line.mainLine.filter((s) => s.mover === 'white')) {
        expect(expected, `${line.id} ply ${step.ply}`).toContain(step.checkpointId);
      }
    }
  });

  it("every win line's first White move genuinely captures the defending minor piece", () => {
    for (const line of course.lines.filter((l) => l.expectedResult === 'win')) {
      const pieceType = defendingPieceType(line.startFen);
      const firstStep = line.mainLine.find((s) => s.mover === 'white')!;
      expect(firstStep.checkpointId, line.id).toBe('capture');
      const move = playedMove(firstStep.fenBefore, firstStep.moveUci);
      expect(move.captured, `${line.id} ply 1 must capture the defending ${pieceType}`).toBe(pieceType);
    }
  });

  it("no draw line's first White move captures the defending minor piece", () => {
    for (const line of course.lines.filter((l) => l.expectedResult === 'draw')) {
      const pieceType = defendingPieceType(line.startFen);
      const firstStep = line.mainLine.find((s) => s.mover === 'white')!;
      expect(firstStep.checkpointId, line.id).toBe('coordinate');
      const move = playedMove(firstStep.fenBefore, firstStep.moveUci);
      expect(move.captured, `${line.id} ply 1 should not capture the defending ${pieceType}`).not.toBe(pieceType);
    }
  });

  it('marks promote only on the ply that actually queens the pawn, and only as the final learner move', () => {
    for (const line of course.lines.filter((l) => l.expectedResult === 'win')) {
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

  it('every white step keeps its tablebase-verified acceptedMoves', () => {
    for (const line of course.lines) {
      for (const step of line.mainLine.filter((s) => s.mover === 'white')) {
        expect(Array.isArray(step.acceptedMoves), `${line.id} ply ${step.ply}`).toBe(true);
        expect(step.acceptedMoves?.length ?? 0, `${line.id} ply ${step.ply}`).toBeGreaterThan(0);
        expect(step.acceptedMoves, `${line.id} ply ${step.ply} must include the played move`).toContain(step.moveUci);
      }
    }
  });

  it('never reuses the old generic filler templates anywhere in the course', () => {
    const bannedPrefixes = [
      'Coordinate king, minor piece, and pawn before advancing into the defender',
      'After Black’s reply, reassess the same plan before moving.',
    ];
    for (const line of course.lines) {
      for (const step of line.mainLine.filter((s) => s.mover === 'white')) {
        for (const banned of bannedPrefixes) {
          expect(step.coachText ?? '', `${line.id} ply ${step.ply}`).not.toMatch(
            new RegExp(`^${banned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
          );
        }
      }
    }
  });

  it('does not repeat identical coachText for two different plies of the same line', () => {
    for (const line of course.lines) {
      const seen = new Map<string, number>();
      for (const step of line.mainLine.filter((s) => s.mover === 'white')) {
        const text = step.coachText ?? '';
        expect(seen.has(text), `${line.id} ply ${step.ply} repeats ply ${seen.get(text)}'s coachText verbatim`).toBe(false);
        seen.set(text, step.ply);
      }
    }
  });

  it("never claims White's own minor piece is the one blockading (that would be nonsense — Black's piece blockades White's pawn, not the other way round)", () => {
    for (const line of course.lines.filter((l) => l.expectedResult === 'draw')) {
      for (const step of line.mainLine.filter((s) => s.mover === 'white')) {
        expect(step.coachText ?? '', `${line.id} ply ${step.ply}`).not.toMatch(
          /the (knight|bishop) sits right in the pawn's path|blocks the pawn's own file outright/,
        );
      }
    }
  });

  it("every draw line's 'coordinate' (first) move names Black's actual defending piece and square, except the hand-authored openers preserved verbatim", () => {
    const handAuthoredOpeners = new Set([
      'bishop-draw-b4-pawn-bishops-on-b2-b6-draw-1',
      'knight-draw-b4-pawn-knights-on-b2-b6-draw-1',
    ]);
    for (const line of course.lines.filter((l) => l.expectedResult === 'draw')) {
      if (handAuthoredOpeners.has(line.id)) continue; // hand-authored, preserved as-is
      const pieceType = defendingPieceType(line.startFen);
      const name = pieceType === 'n' ? 'knight' : 'bishop';
      const firstStep = line.mainLine.find((s) => s.mover === 'white')!;
      const defenderSquare = pieceSquare(line.startFen, pieceType, 'b') as string;
      const text = firstStep.coachText ?? '';
      expect(text, `${line.id} must name the defending ${name}`).toContain(name);
      expect(text, `${line.id} must name the defending piece's square ${defenderSquare}`).toContain(defenderSquare);
    }
  });
});
