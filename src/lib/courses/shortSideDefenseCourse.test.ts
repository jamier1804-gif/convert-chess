import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';

const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/short-side-defense.json'), 'utf8')) as Course;

describe('Short-Side Defence curriculum', () => {
  it('teaches the verified eight-line progression in order', () => {
    expect(course.title).toBe('Short-Side Defence');
    expect(course.description).toContain('king on the short side');
    expect(course.description).toContain('rook from the long side');
    expect(course.lines.map((line) => line.id)).toEqual([
      'choosing-your-side',
      'the-textbook-position',
      'whose-move-is-it',
      'one-file-too-close',
      'keres-one-square-exception',
      'a-real-game-ward-arkell',
      'the-near-miss',
      'the-save',
    ]);
  });

  it('keeps both rooks on every starting board, declares sideToMove accurately, and never opens with a capture', () => {
    for (const line of course.lines) {
      const game = new Chess(line.startFen);
      const pieces = game.board().flat().filter(Boolean);
      expect(pieces.filter((piece) => piece?.type === 'k')).toHaveLength(2);
      expect(pieces.filter((piece) => piece?.type === 'r')).toHaveLength(2);
      expect(game.isGameOver(), line.id).toBe(false);
      expect(game.inCheck(), line.id).toBe(false);
      // sideToMove must match the FEN's own w/b token — this is the exact
      // invariant T003b's census (stm_mismatch) checks for; the app doesn't
      // read sideToMove at runtime today, but it should never be allowed to
      // silently drift from the position it describes.
      const fenSideToMove = line.startFen.split(' ')[1] === 'w' ? 'white' : 'black';
      expect(line.sideToMove, line.id).toBe(fenSideToMove);
      expect(line.mainLine[0]?.moveSan, line.id).not.toContain('x');
    }
  });

  it('mixes drawing (defence) and winning (attack/conversion) lines without mislabeling either', () => {
    expect(course.lines.map((line) => line.expectedResult)).toEqual([
      'draw',
      'draw',
      'win',
      'win',
      'win',
      'draw',
      'win',
      'draw',
    ]);
    const tooClose = course.lines.find((line) => line.id === 'one-file-too-close');
    expect(tooClose?.techniqueSummary).toContain('enough room to check');
  });
});
