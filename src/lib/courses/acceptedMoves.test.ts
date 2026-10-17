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

// Experiment-scene step with every verdict kind wired in, to pin the
// precedence order: teaching-line > correct-alternative > better-move >
// refuted > wrong. e1e2 and e1f1 are deliberately listed twice (once in
// betterMoves, and also in acceptedMoves / refutations respectively) so the
// earlier-checked kind must win.
const betterStep: MainLineStep = {
  ply: 1,
  mover: 'white',
  moveSan: 'Kd2',
  moveUci: 'e1d2',
  fenBefore: '8/8/8/3kp3/8/8/8/4K3 w - - 0 1',
  fenAfter: '8/8/8/3kp3/8/8/3K4/8 b - - 1 1',
  acceptedMoves: ['e1e2'],
  betterMoves: {
    e1e2: 'Should never surface: e1e2 is also a correct-alternative, which is checked first.',
    e1d1: 'Kd1 keeps the draw.',
    e1f1: 'Should win over the refutation below: better-move is checked first.',
  },
  refutations: {
    e1f1: 'Kf1 loses.',
    e1f2: 'Kf2 loses.',
  },
};

describe('classifyLearnMove with better-move', () => {
  it('reports a better move with its explanation (promotion-free)', () => {
    expect(classifyLearnMove(betterStep, 'e1', 'd1')).toEqual({ kind: 'better-move', text: 'Kd1 keeps the draw.' });
  });

  it('keeps the teaching line on top of the precedence order', () => {
    expect(classifyLearnMove(betterStep, 'e1', 'd2')).toEqual({ kind: 'teaching-line' });
  });

  it('prefers correct-alternative over a better-move entry for the same move', () => {
    expect(classifyLearnMove(betterStep, 'e1', 'e2')).toEqual({ kind: 'correct-alternative', uci: 'e1e2' });
  });

  it('prefers better-move over a refutation listed under the same move', () => {
    expect(classifyLearnMove(betterStep, 'e1', 'f1')).toEqual({ kind: 'better-move', text: 'Should win over the refutation below: better-move is checked first.' });
  });

  it('still reports refuted for a move with no better-move entry', () => {
    expect(classifyLearnMove(betterStep, 'e1', 'f2')).toEqual({ kind: 'refuted', text: 'Kf2 loses.' });
  });

  it('falls back to wrong for a move in none of the lists', () => {
    expect(classifyLearnMove(betterStep, 'e1', 'c1')).toEqual({ kind: 'wrong' });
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
