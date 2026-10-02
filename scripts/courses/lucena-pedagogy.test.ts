import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/lucena-position.json'), 'utf8'),
) as Course;

function findPiece(game: Chess, type: string, color: string) {
  return game.board().flat().find((piece) => piece?.type === type && piece.color === color)?.square;
}

describe('Lucena pedagogy', () => {
  it('ends the tactical rook-win lesson when the defending rook falls', () => {
    const line = course.lines.find((candidate) => candidate.id === 'beside-own-king');
    const whiteSteps = line?.mainLine.filter((step) => step.mover === 'white') ?? [];
    expect(whiteSteps).toHaveLength(7);
    expect(whiteSteps.at(-1)?.moveSan).toBe('Rxe8');
    expect(whiteSteps.at(-1)?.checkpointId).toBe('convert');
    expect(findPiece(new Chess(whiteSteps.at(-1)!.fenAfter), 'r', 'b')).toBeUndefined();
  });

  it('labels every learner move with a real Lucena teaching phase', () => {
    const ids = new Set(['setup', 'restrict', 'escape-checks', 'build-bridge', 'convert', 'hold-draw']);
    for (const line of course.lines) {
      expect(line.planCheckpoints.map((checkpoint) => checkpoint.id), line.id).toEqual([...ids]);
      for (const step of line.mainLine.filter((candidate) => candidate.mover === 'white')) {
        expect(ids.has(step.checkpointId ?? ''), `${line.id} ply ${step.ply}`).toBe(true);
        expect(step.checkpointId, `${line.id} draw phase`).toBe(line.expectedResult === 'draw' ? 'hold-draw' : step.checkpointId);
      }
    }
  });

  it('keeps the eight scenarios distinct in their opening summaries', () => {
    expect(new Set(course.lines.map((line) => line.techniqueSummary)).size).toBe(course.lines.length);
    expect(course.lines.find((line) => line.id === 'checks-from-behind')?.techniqueSummary).toContain('classic case');
    expect(course.lines.find((line) => line.id === 'rook-pawn-draw')?.techniqueSummary).toContain('no bridge room');
    expect(course.lines.find((line) => line.id === 'approach')?.techniqueSummary).toContain('not Lucena yet');
  });
});
