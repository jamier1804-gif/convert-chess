import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import type { Course } from './types';

type TablebaseMove = {
  uci: string;
  san: string;
  category: 'win' | 'loss' | 'draw';
  dtz: number;
  dtm: number;
};

type TablebasePosition = {
  category: 'win' | 'loss' | 'draw';
  dtz: number;
  dtm: number;
  moves: TablebaseMove[];
};

type TablebaseFixture = {
  positions: Record<string, TablebasePosition>;
};

const course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'content/courses/pawn-endgame-fundamentals.json'), 'utf8'),
) as Course;

const fixture = JSON.parse(
  readFileSync(
    resolve(process.cwd(), 'src/lib/courses/fixtures/opposition-black-to-move.tablebase.json'),
    'utf8',
  ),
) as TablebaseFixture;

const line = course.lines.find((candidate) => candidate.id === 'opposition-black-to-move');

describe('opposition-black-to-move (learner plays White)', () => {
  it('exists with the expected metadata', () => {
    expect(line).toBeDefined();
    expect(line?.sideToMove).toBe('white');
    expect(line?.startFen).toBe('8/5k2/8/5K2/5P2/8/8/8 b - - 0 1');
    expect(line?.expectedResult).toBe('win');
    expect(line?.sequenceId).toBe('opposition-white-to-move');
    expect(line?.sequenceIndex).toBe(2);
  });

  it('replays legally from startFen through chess.js', () => {
    if (!line) throw new Error('line not found');
    const game = new Chess(line.startFen);
    line.mainLine.forEach((step, index) => {
      expect(step.ply).toBe(index + 1);
      expect(step.fenBefore).toBe(game.fen());
      expect(step.mover).toBe(game.turn() === 'w' ? 'white' : 'black');
      const move = game.move({
        from: step.moveUci.slice(0, 2),
        to: step.moveUci.slice(2, 4),
        promotion: step.moveUci[4],
      });
      expect(move, `${step.moveUci} should be legal at ply ${step.ply}`).toBeTruthy();
      expect(move?.san).toBe(step.moveSan);
      expect(game.fen()).toBe(step.fenAfter);
    });
  });

  it('gives Black steps no acceptedMoves/coachText, and White steps both', () => {
    if (!line) throw new Error('line not found');
    for (const step of line.mainLine) {
      if (step.mover === 'black') {
        expect(step.acceptedMoves).toBeUndefined();
        expect(step.coachText).toBeUndefined();
        continue;
      }
      expect(step.coachText, `ply ${step.ply}`).toBeTruthy();
      expect(step.coachText).toContain(`Play ${step.moveSan}.`);
      expect(step.coachText?.trim().endsWith(`Play ${step.moveSan}.`)).toBe(true);
      expect(step.acceptedMoves?.[0]).toBe(step.moveUci);
    }
  });

  it('covers every position in the fixture, with the right tablebase categories', () => {
    if (!line) throw new Error('line not found');
    const fens = [line.startFen, ...line.mainLine.map((step) => step.fenAfter)];
    for (const fen of fens) {
      expect(fixture.positions[fen], `missing fixture entry for ${fen}`).toBeDefined();
    }
    const finalFen = line.mainLine[line.mainLine.length - 1].fenAfter;
    expect(fixture.positions[finalFen].category).toBe('loss');
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      expect(fixture.positions[step.fenBefore].category).toBe('win');
    }
  });

  it('accepts exactly the tablebase-winning White moves at each White step', () => {
    if (!line) throw new Error('line not found');
    const game = new Chess(line.startFen);
    for (const step of line.mainLine) {
      const fenBefore = game.fen();
      if (step.mover === 'white') {
        const winningMoves = fixture.positions[fenBefore].moves
          .filter((move) => move.category === 'loss')
          .map((move) => move.uci)
          .sort();
        expect([...(step.acceptedMoves ?? [])].sort()).toEqual(winningMoves);
        const probe = new Chess(fenBefore);
        for (const uci of step.acceptedMoves ?? []) {
          const legal = probe.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
          expect(legal, `${uci} should be legal at ${fenBefore}`).toBeTruthy();
          probe.load(fenBefore);
        }
      }
      game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
    }
  });

  it('plays the tablebase longest-resistance move for every Black step', () => {
    if (!line) throw new Error('line not found');
    for (const step of line.mainLine) {
      if (step.mover !== 'black') continue;
      const position = fixture.positions[step.fenBefore];
      expect(position.moves.every((move) => move.category === 'win')).toBe(true);
      const maxDtm = Math.max(...position.moves.map((move) => move.dtm));
      const longest = position.moves.filter((move) => move.dtm === maxDtm).map((move) => move.uci);
      expect(longest).toContain(step.moveUci);
    }
  });

  it('writes coach and completion text from White\'s point of view', () => {
    if (!line) throw new Error('line not found');
    for (const step of line.mainLine) {
      if (step.coachText) expect(step.coachText.toLowerCase()).not.toContain('resist');
    }
    expect(line.completionText?.toLowerCase()).not.toContain('resist');
    expect(line.completionText).toContain('Well done');
    expect(line.completionText).toContain('opposition');
  });

  it('has no ambiguous tablebase categories in the fixture', () => {
    const allowed = new Set(['win', 'loss', 'draw']);
    for (const position of Object.values(fixture.positions)) {
      expect(allowed.has(position.category)).toBe(true);
      for (const move of position.moves) {
        expect(allowed.has(move.category)).toBe(true);
      }
    }
  });
});
