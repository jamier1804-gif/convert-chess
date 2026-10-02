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
  it('ships the nine-level structure in order', () => {
    expect(course.lines.map((line) => line.id)).toEqual([
      'lucena-from-zero',
      'why-the-bridge-is-needed',
      'transfer-the-bridge',
      'bridge-rank-controlled',
      'side-checks-hold-the-draw',
      'beat-short-side-checks',
      'rook-pawn-drawing-trap',
      'rook-pawn-far-king-wins',
      'andersson-akesson-create-lucena',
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

  it('opens on the blocked-promotion problem and runs the full canonical sequence in one level', () => {
    const line = course.lines.find((candidate) => candidate.id === 'lucena-from-zero');
    expect(line?.mainLine).toHaveLength(13);
    const coachedPlies = line?.mainLine.filter((step) => step.coachText).map((step) => step.moveSan);
    expect(coachedPlies).toEqual(['Rd1+', 'Rd4', 'Kc7', 'Kb6', 'Kc6', 'Kb5', 'Rb4']);
    const lastStep = line?.mainLine.at(-1);
    expect(lastStep?.checkpointId).toBe('build-bridge');
  });

  it('isolates the reason for the preparatory rook move in its own level', () => {
    const line = course.lines.find((candidate) => candidate.id === 'why-the-bridge-is-needed');
    expect(line?.sideToMove).toBe('white');
    expect(line?.expectedResult).toBe('win');
    const firstStep = line?.mainLine[0];
    expect(firstStep?.moveSan).toBe('Rd4');
    expect(firstStep?.coachText).toMatch(/Kc7/);
  });

  it('transfers the bridge technique to a different file', () => {
    const line = course.lines.find((candidate) => candidate.id === 'transfer-the-bridge');
    expect(line?.startFen).toBe('4K1k1/4P3/8/8/8/8/r7/5R2 w - - 0 1');
    const lastStep = line?.mainLine.at(-1);
    expect(lastStep?.moveSan).toBe('Re4');
    expect(lastStep?.checkpointId).toBe('build-bridge');
  });

  it('handles a blocked shelter rank by approaching the checking rook before rebuilding the bridge', () => {
    const line = course.lines.find((candidate) => candidate.id === 'bridge-rank-controlled');
    const checkpointIds = new Set(line?.mainLine.map((step) => step.checkpointId).filter(Boolean));
    expect(checkpointIds.has('approach-the-rook')).toBe(true);
    const lastStep = line?.mainLine.at(-1);
    expect(lastStep?.moveSan).toBe('Re5');
    expect(lastStep?.checkpointId).toBe('build-bridge');
  });

  it('plays the only defensive line as the side with just a rook, holding a draw', () => {
    const line = course.lines.find((candidate) => candidate.id === 'side-checks-hold-the-draw');
    expect(line?.sideToMove).toBe('white');
    expect(line?.expectedResult).toBe('draw');
    const learnerSteps = line?.mainLine.filter((step) => step.coachText) ?? [];
    expect(learnerSteps.length).toBeGreaterThan(0);
    // The Learn UI always treats White as the learner, so even on the
    // defensive line (learner has just a rook) the position is recolored
    // so the learner's moves are White's — see src/routes/courses/[courseId]/[lineId]/learn/+page.svelte
    // which gates prompts/coachText on step.mover === 'white'.
    expect(learnerSteps.every((step) => step.mover === 'white')).toBe(true);
  });

  it('contrasts the side-check levels on matching material, differing only in the defending rook distance', () => {
    const draws = course.lines.find((candidate) => candidate.id === 'side-checks-hold-the-draw');
    const wins = course.lines.find((candidate) => candidate.id === 'beat-short-side-checks');
    expect(draws?.expectedResult).toBe('draw');
    expect(wins?.expectedResult).toBe('win');
    const learnerSteps = wins?.mainLine.filter((step) => step.coachText) ?? [];
    expect(learnerSteps.every((step) => step.mover === 'white')).toBe(true);
  });

  it('marks the rook-pawn exception as a draw despite White being the learner', () => {
    const line = course.lines.find((candidate) => candidate.id === 'rook-pawn-drawing-trap');
    expect(line?.sideToMove).toBe('white');
    expect(line?.expectedResult).toBe('draw');
  });

  it('pairs the rook-pawn draw and win levels on identical attacking-side material, differing only in the defending king', () => {
    const draw = course.lines.find((candidate) => candidate.id === 'rook-pawn-drawing-trap');
    const win = course.lines.find((candidate) => candidate.id === 'rook-pawn-far-king-wins');
    const drawGame = new Chess(draw!.startFen);
    const winGame = new Chess(win!.startFen);
    const piece = (g: Chess, type: string, color: string) => findPiece(g, type, color);
    expect(piece(winGame, 'p', 'w')).toBe(piece(drawGame, 'p', 'w'));
    expect(piece(winGame, 'k', 'w')).toBe(piece(drawGame, 'k', 'w'));
    expect(piece(winGame, 'k', 'b')).not.toBe(piece(drawGame, 'k', 'b'));
    expect(draw?.expectedResult).toBe('draw');
    expect(win?.expectedResult).toBe('win');
  });

  it('ends the conversion capstone having built the bridge', () => {
    const line = course.lines.find((candidate) => candidate.id === 'andersson-akesson-create-lucena');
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

  it('keeps the scenarios distinct in their opening summaries', () => {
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
