import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';

const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/short-side-defense.json'), 'utf8')) as Course;

describe('Short-Side Defence curriculum', () => {
  it('teaches the verified seven-step progression in order', () => {
    expect(course.title).toBe('Short-Side Defence');
    expect(course.description).toContain('king on the short side');
    expect(course.description).toContain('rook from the long side');
    expect(course.lines.map((line) => line.id)).toEqual([
      'two-sides-two-jobs',
      'start-the-side-checks',
      'three-file-rule',
      'check-before-shelter',
      'switch-behind-the-pawn',
      'why-two-files-fail',
      'full-defense-opposite-wing',
    ]);
  });

  it('keeps both rooks on every starting board and never opens with a capture', () => {
    for (const line of course.lines) {
      const game = new Chess(line.startFen);
      const pieces = game.board().flat().filter(Boolean);
      expect(pieces.filter((piece) => piece?.type === 'k')).toHaveLength(2);
      expect(pieces.filter((piece) => piece?.type === 'r')).toHaveLength(2);
      expect(game.isGameOver(), line.id).toBe(false);
      expect(game.inCheck(), line.id).toBe(false);
      expect(line.sideToMove, line.id).toBe('white');
      expect(line.mainLine[0]?.moveSan, line.id).not.toContain('x');
    }
  });

  it('contains an explicit two-file failure contrast without changing the other lessons into wins', () => {
    expect(course.lines.map((line) => line.expectedResult)).toEqual(['draw', 'draw', 'draw', 'draw', 'draw', 'win', 'draw']);
    expect(course.lines[5].techniqueSummary).toContain('too close');
  });
});
