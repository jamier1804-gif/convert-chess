import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { buildFacts } from './facts.mjs';
import { verifyCoachText } from './verify.mjs';

type AlternativeMove = { san: string; uci: string; category: string; checkmate?: boolean };
type Step = {
  ply: number; mover: 'white' | 'black'; moveSan: string; moveUci: string;
  fenBefore: string; fenAfter: string; coachText?: string; checkpointId?: string;
  alternatives?: AlternativeMove[];
};
type Line = { id: string; startFen: string; expectedResult: 'win' | 'draw'; mainLine: Step[] };
type Course = { id: string; lines: Line[] };

const courseDir = resolve(process.cwd(), 'static/courses');
const courses: Course[] = readdirSync(courseDir)
  .filter((filename) => filename.endsWith('.json'))
  .sort()
  .map((filename) => JSON.parse(readFileSync(resolve(courseDir, filename), 'utf8')) as Course);

function generatorSteps(course: Course, lineIndex: number) {
  return course.lines[lineIndex].mainLine.map((step) => ({
    ply: step.ply,
    mover: step.mover,
    san: step.moveSan,
    uci: step.moveUci,
    fenBefore: step.fenBefore,
    fenAfter: step.fenAfter,
    checkpointId: step.checkpointId,
    alternatives: step.alternatives ?? [],
  }));
}

describe('course explanation facts', () => {
  it('replays every recorded move to the stored resulting position', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        const game = new Chess(line.startFen);
        for (let stepIndex = 0; stepIndex < line.mainLine.length; stepIndex += 1) {
          const step = line.mainLine[stepIndex];
          expect(game.isGameOver(), `${course.id}/${line.id} continues after the game ended at ply ${stepIndex}`).toBe(false);
          expect(game.fen(), `${course.id}/${line.id} ply ${step.ply} has the wrong fenBefore`).toBe(step.fenBefore);
          const move = game.move({
            from: step.moveUci.slice(0, 2),
            to: step.moveUci.slice(2, 4),
            promotion: step.moveUci[4],
          });
          expect(move, `${course.id}/${line.id} ply ${step.ply} is illegal`).not.toBeNull();
          expect(game.fen(), `${course.id}/${line.id} ply ${step.ply} has the wrong fenAfter`).toBe(step.fenAfter);
        }
        if (line.expectedResult === 'win' && game.isGameOver()) {
          expect(game.isCheckmate(), `${course.id}/${line.id} is labelled a win but ends in a draw`).toBe(true);
        }
      }
    }
  });

  it('gives every player move a fact-checked explanation with the correct prompt', () => {
    for (const course of courses) {
      for (let lineIndex = 0; lineIndex < course.lines.length; lineIndex += 1) {
        const line = course.lines[lineIndex];
        const facts = buildFacts(generatorSteps(course, lineIndex), line.expectedResult);
        line.mainLine.forEach((step, stepIndex) => {
          if (step.mover !== 'white') return;
          expect(step.coachText, `${course.id}/${line.id} ply ${step.ply} has no explanation`).toBeTruthy();
          const result = verifyCoachText(step.coachText ?? '', facts[stepIndex]);
          expect(result.issues ?? [], `${course.id}/${line.id} ply ${step.ply}: ${step.coachText}`).toEqual([]);
        });
      }
    }
  });

  it('introduces every course in its first level', () => {
    for (const course of courses) {
      const opening = course.lines[0]?.mainLine.find((step) => step.mover === 'white');
      expect(opening?.coachText, `${course.id} has no course introduction`).toMatch(/^Welcome to\b/);
    }
  });
});
