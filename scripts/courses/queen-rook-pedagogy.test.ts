import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/queen-vs-rook.json'), 'utf8'),
) as Course;

function findPiece(game: Chess, type: string, color: string) {
  return game.board().flat().find((piece) => piece?.type === type && piece.color === color)?.square;
}

function distance(a: string, b: string): number {
  return Math.max(
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(a[1]) - Number(b[1])),
  );
}

describe('Queen vs Rook pedagogy', () => {
  it('orders the teaching phases and finishes every lesson by winning the rook', () => {
    const phaseOrder = ['coordinate', 'squeeze', 'separate', 'win-rook'];
    for (const line of course.lines) {
      expect(line.planCheckpoints.map((checkpoint) => checkpoint.id), line.id).toEqual(phaseOrder);
      const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
      const phases = whiteSteps.map((step) => phaseOrder.indexOf(step.checkpointId ?? ''));
      expect(phases, line.id).toEqual([...phases].sort((a, b) => a - b));
      expect(whiteSteps.at(-1)?.checkpointId, line.id).toBe('win-rook');
      expect(whiteSteps.at(-1)?.moveSan, line.id).toContain('x');
      expect(findPiece(new Chess(whiteSteps.at(-1)!.fenAfter), 'r', 'b'), line.id).toBeUndefined();
    }
  });

  it('grounds checks, king distances, rook attacks, and controlled squares in the board', () => {
    for (const line of course.lines) {
      for (const step of line.mainLine) {
        if (step.mover !== 'white') continue;
        const game = new Chess(step.fenAfter);
        const text = step.coachText ?? '';
        const blackKing = findPiece(game, 'k', 'b');
        expect(blackKing, line.id).toBeTruthy();

        if (text.includes('Give check')) expect(game.inCheck(), `${line.id} ply ${step.ply}`).toBe(true);

        const kingDistance = /now (\d+) king-step/.exec(text);
        if (kingDistance) {
          const whiteKing = findPiece(game, 'k', 'w');
          expect(distance(whiteKing!, blackKing!), `${line.id} ply ${step.ply}`).toBe(Number(kingDistance[1]));
        }

        const rookAttack = /directly attacking the rook on ([a-h][1-8])/.exec(text);
        if (rookAttack) {
          expect(game.isAttacked(rookAttack[1] as Parameters<Chess['isAttacked']>[0], 'w'), `${line.id} ply ${step.ply}`).toBe(true);
        }

        const controlClaim = /White controls ([a-h][1-8](?:, [a-h][1-8])*) around/.exec(text);
        for (const square of controlClaim?.[1].match(/[a-h][1-8]/g) ?? []) {
          expect(distance(square, blackKing!), `${line.id} ply ${step.ply}: ${square}`).toBe(1);
          expect(game.isAttacked(square as Parameters<Chess['isAttacked']>[0], 'w'), `${line.id} ply ${step.ply}: ${square}`).toBe(true);
        }
      }
    }
  });

  it('describes the starting rook-and-king relationship accurately', () => {
    for (const line of course.lines) {
      const game = new Chess(line.startFen);
      const king = findPiece(game, 'k', 'b')!;
      const rook = findPiece(game, 'r', 'b')!;
      expect(line.techniqueSummary, line.id).toContain(`rook on ${rook}`);
      expect(line.techniqueSummary, line.id).toContain(distance(king, rook) === 1 ? 'beside its king' : 'separated from its king');
    }
  });
});
