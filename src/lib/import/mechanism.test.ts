import { describe, expect, it } from 'vitest';
import { diagnoseMechanism, dominantMechanism } from './mechanism';
import type { ReplayableEndgame, UnexplainedLoss } from './types';

function position(overrides: Partial<ReplayableEndgame>): ReplayableEndgame {
  return {
    fen: '8/8/8/8/8/8/8/8 w - - 0 1',
    fenBefore: '8/8/8/8/8/8/8/8 w - - 0 1',
    lastMoveUci: 'e2e4',
    lastMoveSan: 'e4',
    moveNumber: 30,
    ply: 60,
    platform: 'lichess',
    category: 'rook',
    playerColor: 'white',
    originalResult: 'loss',
    originalPlies: 10,
    tier: 'lost',
    sourceUrl: 'https://lichess.org/x',
    speed: 'rapid',
    playedAt: null,
    ...overrides,
  };
}

function unexplained(reason: UnexplainedLoss['reason']): UnexplainedLoss {
  return {
    category: 'rook', reason, originalResult: 'loss',
    sourceUrl: 'https://lichess.org/y', speed: 'rapid', playedAt: null,
  };
}

describe('diagnoseMechanism', () => {
  it('returns nothing when there is no signal at all', () => {
    expect(diagnoseMechanism([], [])).toEqual([]);
  });

  it('splits conversion vs defence failures by target, worst first', () => {
    const positions = [
      position({ target: 'win' }),
      position({ target: 'win' }),
      position({ target: 'win' }),
      position({ target: 'draw' }),
    ];
    const breakdown = diagnoseMechanism(positions, []);
    expect(breakdown[0]).toMatchObject({ mechanism: 'conversion', count: 3, pct: 75 });
    expect(breakdown[1]).toMatchObject({ mechanism: 'defence', count: 1, pct: 25 });
    expect(dominantMechanism(breakdown)).toBe('conversion');
  });

  it('ignores long-win filler positions — only real losses count', () => {
    const positions = [
      position({ target: 'win', tier: 'lost' }),
      position({ target: 'draw', tier: 'long-win' }),
    ];
    const breakdown = diagnoseMechanism(positions, []);
    expect(breakdown).toEqual([
      expect.objectContaining({ mechanism: 'conversion', count: 1, pct: 100 }),
    ]);
  });

  it('folds in unexplained losses as their own mechanisms', () => {
    const breakdown = diagnoseMechanism([], [unexplained('already_behind'), unexplained('already_behind'), unexplained('slow_bleed')]);
    expect(breakdown[0]).toMatchObject({ mechanism: 'already_behind', count: 2 });
    expect(breakdown[1]).toMatchObject({ mechanism: 'slow_bleed', count: 1 });
  });

  it('has no dominant mechanism when the breakdown is empty', () => {
    expect(dominantMechanism([])).toBeNull();
  });
});
