import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { buildFacts } from './facts.mjs';
import { verifyCoachText } from './verify.mjs';

type AlternativeMove = { san: string; uci: string; category: string; checkmate?: boolean };
type Step = {
  ply: number; mover: 'white' | 'black'; moveSan: string; moveUci: string;
  fenBefore: string; fenAfter: string; coachText?: string; coachPrompt?: string; checkpointId?: string;
  alternatives?: AlternativeMove[];
  acceptedMoves?: string[];
};
type Line = { id: string; startFen: string; expectedResult: 'win' | 'draw'; mainLine: Step[] };
type Course = { id: string; lines: Line[] };

const courseDir = resolve(process.cwd(), 'content/courses');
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
          // A claimable draw (repetition, fifty moves) does not end a lesson line.
          expect(game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial(), `${course.id}/${line.id} continues after the game ended at ply ${stepIndex}`).toBe(false);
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
          if (step.mover !== line.sideToMove) return;
          expect(step.coachText, `${course.id}/${line.id} ply ${step.ply} has no explanation`).toBeTruthy();
          const result = verifyCoachText(step.coachText ?? '', facts[stepIndex], step.coachPrompt);
          expect(result.issues ?? [], `${course.id}/${line.id} ply ${step.ply}: ${step.coachText}`).toEqual([]);
        });
      }
    }
  });

  it('stores a legal, duplicate-free solution set containing every teaching move', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        for (const step of line.mainLine) {
          if (step.mover !== line.sideToMove) continue;
          const accepted = step.acceptedMoves ?? [];
          expect(accepted.length, `${course.id}/${line.id} ply ${step.ply} has no accepted moves`).toBeGreaterThan(0);
          expect(new Set(accepted).size, `${course.id}/${line.id} ply ${step.ply} repeats an accepted move`).toBe(accepted.length);
          expect(accepted.includes(step.moveUci), `${course.id}/${line.id} ply ${step.ply} omits its teaching move`).toBe(true);

          const game = new Chess(step.fenBefore);
          const legalMoves = new Set(game.moves({ verbose: true }).map((move) => move.from + move.to + (move.promotion ?? '')));
          for (const acceptedMove of accepted) {
            expect(legalMoves.has(acceptedMove), `${course.id}/${line.id} ply ${step.ply} has illegal accepted move ${acceptedMove}`).toBe(true);
          }
        }
      }
    }
  }, 15_000);

  it('introduces every course in its first level', () => {
    // These rewritten courses intentionally open on the position and concept
    // instead of using a generic "Welcome to..." sentence.
    const exempt = new Set([
      'basic-checkmates',
      'opposition-key-squares',
      'square-of-the-pawn',
      'triangulation',
      'rook-pawn-exception',
      'breakthrough',
      'cutting-off-the-king',
    ]);
    for (const course of courses) {
      if (exempt.has(course.id)) continue;
      const opening = course.lines[0]?.mainLine.find((step) => step.mover === course.lines[0]?.sideToMove);
      expect(opening?.coachText, `${course.id} has no course introduction`).toMatch(/^Welcome to\b/);
    }
  });
});
