import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/bishop-knight-mate.json'), 'utf8'),
) as Course;

function blackKingSquare(game: Chess): string {
  const king = game.board().flat().find((piece) => piece?.type === 'k' && piece.color === 'b');
  if (!king) throw new Error('black king missing');
  return king.square;
}

function adjacent(a: string, b: string): boolean {
  return Math.max(
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(a[1]) - Number(b[1])),
  ) === 1;
}

describe('Bishop and Knight Mate pedagogy', () => {
  it('moves every lesson through the four teaching phases in order', () => {
    const expected = ['coordinate', 'shrink', 'right-corner', 'mating-net'];
    for (const line of course.lines) {
      expect(line.planCheckpoints.map((checkpoint) => checkpoint.id), line.id).toEqual(expected);
      const phases = line.mainLine
        .filter((step) => step.mover === 'white')
        .map((step) => step.checkpointId);
      expect(new Set(phases), line.id).toEqual(new Set(expected));
      expect(phases.map((phase) => expected.indexOf(phase ?? '')), line.id).toEqual(
        [...phases].map((phase) => expected.indexOf(phase ?? '')).sort((a, b) => a - b),
      );
    }
  });

  it('grounds every named controlled square in the resulting position', () => {
    for (const line of course.lines) {
      for (const step of line.mainLine) {
        if (step.mover !== 'white') continue;
        const game = new Chess(step.fenAfter);
        const king = blackKingSquare(game);
        const claim = /(?:control of|keeps) ([a-h][1-8](?:, [a-h][1-8])*(?: and [a-h][1-8])?) (?:around|covered around)/.exec(step.coachText ?? '');
        if (!claim) continue;
        const squares = claim[1].match(/[a-h][1-8]/g) ?? [];
        for (const square of squares) {
          expect(adjacent(square, king), `${line.id} ply ${step.ply}: ${square} is not beside ${king}`).toBe(true);
          expect(game.isAttacked(square as Parameters<Chess['isAttacked']>[0], 'w'), `${line.id} ply ${step.ply}: ${square} is not controlled`).toBe(true);
        }
      }
    }
  });

  it('introduces the bishop-coloured target corner without claiming every mate lands there', () => {
    for (const line of course.lines) {
      const first = line.mainLine.find((step) => step.mover === 'white');
      expect(first?.coachText, line.id).toMatch(/reliable target is a matching corner/);
      expect(first?.coachText, line.id).not.toMatch(/can mate only/);
      const final = line.mainLine.at(-1);
      expect(new Chess(final?.fenAfter).isCheckmate(), line.id).toBe(true);
    }
  });
});
