import { describe, expect, it } from 'vitest';
import { acceptedMoveSan, classifyLearnMove } from './acceptedMoves';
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
