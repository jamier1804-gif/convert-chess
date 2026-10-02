import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from '../../src/lib/courses/types';

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'static/courses/philidor-position.json'), 'utf8'),
) as Course;

describe('Philidor pedagogy', () => {
  it('ships the eight-level structure in order', () => {
    expect(course.lines.map((line) => line.id)).toEqual([
      'philidor-from-zero',
      'hold-the-third-rank',
      'switch-to-rear-checks',
      'philidor-from-the-other-side',
      'philidor-one-rank-earlier',
      'reach-the-philidor',
      'attacker-avoids-philidor',
      'capablanca-menchik-practical-defense',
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

  it('every line keeps the learner playing White throughout', () => {
    for (const line of course.lines) {
      expect(line.sideToMove, line.id).toBe('white');
      const learnerSteps = line.mainLine.filter((step) => step.coachText);
      expect(learnerSteps.length, line.id).toBeGreaterThan(0);
      expect(learnerSteps.every((step) => step.mover === 'white'), line.id).toBe(true);
    }
  });

  it('opens the course on the complete end-to-end defense', () => {
    const line = course.lines.find((candidate) => candidate.id === 'philidor-from-zero');
    expect(line?.expectedResult).toBe('draw');
    const coachedPlies = line?.mainLine.filter((step) => step.coachText).map((step) => step.moveSan);
    expect(coachedPlies).toEqual(['Kf1', 'Kf2', 'Ra7', 'Ke3', 'Kf2', 'Kf3', 'Ke2', 'Rh7']);
  });

  it('isolates the waiting phase in its own level', () => {
    const line = course.lines.find((candidate) => candidate.id === 'hold-the-third-rank');
    expect(line?.expectedResult).toBe('draw');
    const text = line?.mainLine.map((step) => step.coachText ?? '').join(' ') ?? '';
    expect(text).toMatch(/patience/i);
  });

  it('isolates the switch to rear checks in its own level', () => {
    const line = course.lines.find((candidate) => candidate.id === 'switch-to-rear-checks');
    expect(line?.expectedResult).toBe('draw');
    const firstStep = line?.mainLine[0];
    expect(firstStep?.moveSan).toBe('Ra7');
    expect(firstStep?.coachText).toMatch(/behind/i);
  });

  it('teaches the mirror-image lesson that the third rank is counted from the defender\'s own back rank', () => {
    const line = course.lines.find((candidate) => candidate.id === 'philidor-from-the-other-side');
    expect(line?.expectedResult).toBe('draw');
    const text = line?.mainLine.map((step) => step.coachText ?? '').join(' ') ?? '';
    expect(text).toMatch(/own back rank/i);
    expect(text).toMatch(/not a fixed/i);
  });

  it('builds the fence one rank earlier than the textbook square', () => {
    const line = course.lines.find((candidate) => candidate.id === 'philidor-one-rank-earlier');
    expect(line?.expectedResult).toBe('draw');
    const text = line?.mainLine.map((step) => step.coachText ?? '').join(' ') ?? '';
    expect(text).toMatch(/one rank earlier/i);
  });

  it('races to reach the fence before the attacking king breaks through', () => {
    const line = course.lines.find((candidate) => candidate.id === 'reach-the-philidor');
    expect(line?.expectedResult).toBe('draw');
    const lastStep = line?.mainLine.at(-1);
    expect(lastStep?.moveSan).toBe('Kxe2');
  });

  it('contrasts reaching the fence in time against the attacker moving first', () => {
    const draws = course.lines.find((candidate) => candidate.id === 'reach-the-philidor');
    const wins = course.lines.find((candidate) => candidate.id === 'attacker-avoids-philidor');
    expect(draws?.expectedResult).toBe('draw');
    expect(wins?.expectedResult).toBe('win');
    const learnerSteps = wins?.mainLine.filter((step) => step.coachText) ?? [];
    expect(learnerSteps.every((step) => step.mover === 'white')).toBe(true);
  });

  it('adapts a real game into a verified practical-defense capstone', () => {
    const line = course.lines.find((candidate) => candidate.id === 'capablanca-menchik-practical-defense');
    expect(line?.expectedResult).toBe('draw');
    expect(line?.distinctnessNote).toMatch(/Capablanca/);
    const text = line?.mainLine.map((step) => step.coachText ?? '').join(' ') ?? '';
    expect(text).toMatch(/Capablanca/);
    expect(text).toMatch(/Menchik/);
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
