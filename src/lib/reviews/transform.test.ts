import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { lessonReviewScenes, reviewableLessonIds } from './schedule';
import type { Course, Line } from '$lib/courses/types';
import {
  reviewTransformFor,
  transformFen,
  transformLine,
  transformSquare,
  transformUci,
  type BoardTransform,
} from './transform';

const TRANSFORMS: BoardTransform[] = ['files', 'colours', 'both'];

describe('squares and moves', () => {
  it('flips files, ranks, or both', () => {
    expect(transformSquare('a1', 'files')).toBe('h1');
    expect(transformSquare('a1', 'colours')).toBe('a8');
    expect(transformSquare('a1', 'both')).toBe('h8');
    expect(transformSquare('e4', 'none')).toBe('e4');
  });

  it('keeps the promotion piece', () => {
    expect(transformUci('b7b8q', 'colours')).toBe('b2b1q');
  });
});

describe('transformFen', () => {
  const fen = '8/5k2/8/5K2/5P2/8/8/8 w - - 0 1';

  it('mirrors files without changing the side to move', () => {
    expect(transformFen(fen, 'files')).toBe('8/2k5/8/2K5/2P5/8/8/8 w - - 0 1');
  });

  it('swaps colours, flips ranks and hands the move over', () => {
    expect(transformFen(fen, 'colours')).toBe('8/8/8/5p2/5k2/8/5K2/8 b - - 0 1');
  });

  it('is its own inverse', () => {
    for (const t of TRANSFORMS) expect(transformFen(transformFen(fen, t)!, t)).toBe(fen);
  });

  it('carries the en-passant square across', () => {
    expect(transformFen('8/8/8/3pP3/8/8/8/K6k w - d6 0 1', 'colours')).toBe('k6K/8/8/8/3Pp3/8/8/8 b - d3 0 1');
  });

  it('refuses positions with castling rights', () => {
    expect(transformFen('r3k3/8/8/8/8/8/8/4K3 b q - 0 1', 'files')).toBeNull();
  });
});

describe('reviewTransformFor', () => {
  it('shows the original position until the lesson is established', () => {
    expect(reviewTransformFor(0, 5)).toBe('none');
    expect(reviewTransformFor(1, 5)).toBe('none');
  });

  it('rotates transforms from box 2', () => {
    expect([0, 1, 2, 3].map((reps) => reviewTransformFor(2, reps))).toEqual(['files', 'colours', 'both', 'files']);
  });
});

// Every scene of every shipped course must survive every transform: the
// same moves replay legally, the result markers on SAN carry over, and
// every tablebase-accepted alternative is still a legal move.
const coursesDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../../static/courses');
const courses: Course[] = readdirSync(coursesDir)
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(readFileSync(resolve(coursesDir, file), 'utf-8')));

function suffix(san: string): string {
  return san.match(/[+#]$/)?.[0] ?? '';
}

function pieceLetter(san: string): string {
  return /^[KQRBN]/.test(san) ? san[0] : san.startsWith('O-O') ? 'O' : 'P';
}

describe('every course scene transforms exactly', () => {
  const lines: [string, Line][] = courses.flatMap((c) => c.lines.map((l) => [`${c.id}/${l.id}`, l] as [string, Line]));

  it('finds course scenes to check', () => {
    expect(lines.length).toBeGreaterThan(50);
  });

  for (const t of TRANSFORMS) {
    it(`${t}: replays every scene`, () => {
      const failures: string[] = [];
      for (const [name, line] of lines) {
        const out = transformLine(line, t);
        if (!out) { failures.push(`${name}: did not transform`); continue; }
        if (out.mainLine.length !== line.mainLine.length) { failures.push(`${name}: length`); continue; }
        out.mainLine.forEach((step, i) => {
          const orig = line.mainLine[i];
          if (suffix(step.moveSan) !== suffix(orig.moveSan)) failures.push(`${name} ply ${orig.ply}: ${orig.moveSan} → ${step.moveSan}`);
          if (pieceLetter(step.moveSan) !== pieceLetter(orig.moveSan)) failures.push(`${name} ply ${orig.ply}: piece`);
          for (const uci of step.acceptedMoves ?? []) {
            const game = new Chess(step.fenBefore);
            try {
              game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
            } catch {
              failures.push(`${name} ply ${orig.ply}: accepted ${uci} illegal`);
            }
          }
        });
      }
      expect(failures).toEqual([]);
    });
  }
});

describe('shipped courses only review test scenes', () => {
  it('no review scene is an experiment, a loss, or a chained intro', () => {
    const offenders: string[] = [];
    for (const course of courses) {
      for (const lessonId of reviewableLessonIds(course)) {
        for (const scene of lessonReviewScenes(course, lessonId)) {
          if (scene.sceneRole === 'experiment' || scene.expectedResult === 'loss') offenders.push(`${course.id}/${scene.id}`);
          if (scene.sequenceId && !scene.practiceEligible) offenders.push(`${course.id}/${scene.id} (not marked for practice)`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
