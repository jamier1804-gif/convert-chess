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
  it('ships the ten-level structure in order', () => {
    expect(course.lines.map((line) => line.id)).toEqual([
      'see-the-bridge',
      'build-the-bridge',
      'rear-checks-fifth-rank',
      'bridge-rank-blocked',
      'side-checks-hold-the-draw',
      'side-checks-too-close',
      'rook-pawn-trap',
      'rook-pawn-far-king-wins',
      'liquidate-to-lucena',
      'convert-to-lucena',
    ]);
  });

  it('every move in every line is legal and chains fenBefore -> fenAfter correctly', () => {
    for (const line of course.lines) {
      const game = new Chess(line.startFen);
      expect(line.mainLine[0]?.fenBefore, line.id).toBe(line.startFen);
      for (const step of line.mainLine) {
        expect(step.fenBefore, `${line.id} ply ${step.ply}`).toBe(game.fen());
        const move = game.move(step.moveSan);
        expect(move, `${line.id} ply ${step.ply} illegal move ${step.moveSan}`).not.toBeNull();
        expect(game.fen(), `${line.id} ply ${step.ply}`).toBe(step.fenAfter);
      }
    }
  });

  it('gets the learner to build the bridge within Level 1\'s first move', () => {
    const line = course.lines.find((candidate) => candidate.id === 'see-the-bridge');
    const whiteSteps = line?.mainLine.filter((step) => step.mover === 'white') ?? [];
    expect(whiteSteps).toHaveLength(1);
    expect(whiteSteps[0]?.moveSan).toBe('Rb4');
    expect(whiteSteps[0]?.checkpointId).toBe('build-bridge');
  });

  it('plays the only defensive line as the side with just a rook, holding a draw', () => {
    const line = course.lines.find((candidate) => candidate.id === 'side-checks-hold-the-draw');
    expect(line?.sideToMove).toBe('white');
    expect(line?.expectedResult).toBe('draw');
    const learnerSteps = line?.mainLine.filter((step) => step.coachText) ?? [];
    expect(learnerSteps.every((step) => step.mover === 'white')).toBe(true);
  });

  it('marks the rook-pawn exception as a draw despite White being the learner', () => {
    const line = course.lines.find((candidate) => candidate.id === 'rook-pawn-trap');
    expect(line?.sideToMove).toBe('white');
    expect(line?.expectedResult).toBe('draw');
  });

  it('ends the liquidation lesson converting into a won rook-and-pawn ending', () => {
    const line = course.lines.find((candidate) => candidate.id === 'liquidate-to-lucena');
    const lastStep = line?.mainLine.at(-1);
    expect(lastStep?.moveSan).toBe('Rb8');
    expect(findPiece(new Chess(lastStep!.fenAfter), 'b', 'b')).toBeUndefined();
  });

  it('ends the conversion capstone having built the bridge', () => {
    const line = course.lines.find((candidate) => candidate.id === 'convert-to-lucena');
    const lastStep = line?.mainLine.at(-1);
    expect(lastStep?.moveSan).toBe('Rf4');
    expect(lastStep?.checkpointId).toBe('build-bridge');
  });

  it('gives every learner step a tablebase-derived acceptedMoves list that includes the move played', () => {
    for (const line of course.lines) {
      for (const step of line.mainLine.filter((candidate) => candidate.coachText)) {
        expect(step.acceptedMoves, `${line.id} ply ${step.ply}`).toBeDefined();
        expect(step.acceptedMoves, `${line.id} ply ${step.ply}`).toContain(step.moveUci);
      }
    }
  });

  it('keeps the ten scenarios distinct in their opening summaries', () => {
    expect(new Set(course.lines.map((line) => line.techniqueSummary)).size).toBe(course.lines.length);
  });

  it('every planCheckpoints entry used by a line is referenced by at least one step, and vice versa', () => {
    for (const line of course.lines) {
      const declaredIds = new Set(line.planCheckpoints.map((checkpoint) => checkpoint.id));
      const usedIds = new Set(line.mainLine.map((step) => step.checkpointId).filter(Boolean));
      expect([...usedIds].every((id) => declaredIds.has(id!)), line.id).toBe(true);
      expect([...declaredIds].every((id) => usedIds.has(id)), line.id).toBe(true);
    }
  });
});
