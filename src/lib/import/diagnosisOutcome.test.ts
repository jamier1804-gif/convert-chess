import { describe, expect, it } from 'vitest';
import { diagnosisOutcome } from './diagnosisOutcome';
import type { ReplayableEndgame, UnexplainedLoss } from './types';

function position(i: number): ReplayableEndgame {
  return {
    fen: '7k/8/8/8/8/5K2/4P3/R7 w - - 0 1', fenBefore: '', lastMoveUci: '', lastMoveSan: '',
    moveNumber: 40, ply: 78 + i, platform: 'lichess', category: 'rook', playerColor: 'white',
    originalResult: 'loss', originalPlies: 20, tier: 'lost', sourceUrl: `https://lichess.org/${i}`,
    speed: 'rapid', playedAt: null, target: 'win', bandBefore: 'winning', cpBefore: 240,
    blunderUci: 'e2e3', blunderSan: 'e3', bestMoveUci: 'f3f4', bestMoveSan: 'Kf4',
  };
}

function unexplained(reason: UnexplainedLoss['reason'], i: number): UnexplainedLoss {
  return { category: 'rook', reason, originalResult: 'loss', sourceUrl: `https://lichess.org/u${i}`, speed: 'rapid', playedAt: null };
}

describe('diagnosisOutcome', () => {
  it('prescribes when multiple games support the same habit', () => {
    expect(diagnosisOutcome([position(1), position(2)], [], 'Rook endings')).toMatchObject({
      kind: 'recurring_habit', canPrescribe: true,
    });
  });

  it('does not turn one verified moment into a recurring programme', () => {
    expect(diagnosisOutcome([position(1)], [], 'Rook endings')).toMatchObject({
      kind: 'single_turning_point', canPrescribe: false,
    });
  });

  it('refuses an endgame prescription when most games were already worse', () => {
    const losses = [0, 1, 2, 3].map((i) => unexplained('already_behind', i));
    losses.push(unexplained('slow_bleed', 4));
    const result = diagnosisOutcome([], losses, 'Rook endings');
    expect(result).toMatchObject({ kind: 'decided_earlier', canPrescribe: false });
    expect(result.headline).toBe('Your rook endings are not the real problem');
  });

  it('can prescribe for repeated gradual endgame drift', () => {
    expect(diagnosisOutcome([], [unexplained('slow_bleed', 1), unexplained('slow_bleed', 2)], 'Rook endings')).toMatchObject({
      kind: 'gradual_drift', canPrescribe: true,
    });
  });
});
