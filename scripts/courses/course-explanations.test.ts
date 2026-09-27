import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { buildFacts } from './facts.mjs';
import { verifyCoachText } from './verify.mjs';

type Step = {
  ply: number; mover: 'white' | 'black'; moveSan: string; moveUci: string;
  fenBefore: string; fenAfter: string; coachText?: string; checkpointId?: string;
};
type Line = { id: string; expectedResult: 'win' | 'draw'; mainLine: Step[] };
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
    alternatives: [],
  }));
}

describe('course explanation facts', () => {
  it('replays every recorded move to the stored resulting position', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        for (const step of line.mainLine) {
          const game = new Chess(step.fenBefore);
          const move = game.move({
            from: step.moveUci.slice(0, 2),
            to: step.moveUci.slice(2, 4),
            promotion: step.moveUci[4],
          });
          expect(move, `${course.id}/${line.id} ply ${step.ply} is illegal`).not.toBeNull();
          expect(game.fen(), `${course.id}/${line.id} ply ${step.ply} has the wrong fenAfter`).toBe(step.fenAfter);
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
