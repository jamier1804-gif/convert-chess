import { describe, expect, it } from 'vitest';
import { acceptedMoveSan, classifyLearnMove, isPromotionMove } from './acceptedMoves';
import type { MainLineStep } from './types';

const step: MainLineStep = {
  ply: 1,
  mover: 'white',
  moveSan: 'Kd6',
  moveUci: 'e5d6',
  fenBefore: '8/8/8/4K3/4P1k1/8/8/8 w - - 0 1',
  fenAfter: '8/8/3K4/8/4P1k1/8/8/8 b - - 1 1',
  acceptedMoves: ['e5d6', 'e5e6'],
};

describe('classifyLearnMove', () => {
  it('continues on the scripted teaching move', () => {
    expect(classifyLearnMove(step, 'e5', 'd6')).toEqual({ kind: 'teaching-line' });
  });

  it('acknowledges another result-preserving move', () => {
    expect(classifyLearnMove(step, 'e5', 'e6')).toEqual({ kind: 'correct-alternative', uci: 'e5e6' });
    expect(acceptedMoveSan(step, 'e5e6')).toBe('Ke6');
  });

  it('rejects a move outside the verified solution set', () => {
    expect(classifyLearnMove(step, 'e5', 'd5')).toEqual({ kind: 'wrong' });
  });
});

// Saavedra: c8=R is the lesson answer, c8=Q is an instructive refutation.
const promotion: MainLineStep = {
  ply: 11,
  mover: 'white',
  moveSan: 'c8=R',
  moveUci: 'c7c8r',
  fenBefore: '8/2P5/1K6/3r4/8/8/8/k7 w - - 0 1',
  fenAfter: '2R5/8/1K6/3r4/8/8/8/k7 b - - 0 1',
  acceptedMoves: ['c7c8r'],
  refutations: { c7c8q: 'Queen is the natural choice, and it draws.' },
};

describe('classifyLearnMove with promotion', () => {
  it('requires the promotion piece in the teaching line', () => {
    expect(classifyLearnMove(promotion, 'c7', 'c8', 'r')).toEqual({ kind: 'teaching-line' });
    expect(classifyLearnMove(promotion, 'c7', 'c8', 'q')).toEqual({ kind: 'refuted', text: 'Queen is the natural choice, and it draws.' });
  });

  it('treats an unlisted promotion piece as wrong', () => {
    expect(classifyLearnMove(promotion, 'c7', 'c8', 'n')).toEqual({ kind: 'wrong' });
  });

  it('detects a pawn reaching the last rank', () => {
    expect(isPromotionMove(promotion, 'c7', 'c8')).toBe(true);
    expect(isPromotionMove(step, 'e5', 'd6')).toBe(false);
  });
});
