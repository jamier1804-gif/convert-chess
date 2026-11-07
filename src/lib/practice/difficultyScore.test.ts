import { describe, expect, it } from 'vitest';
import {
  assignBands,
  positionHardness,
  sobHardness,
} from './difficultyScore';

describe('offline difficulty proxies', () => {
  it('a narrower win is harder than a wide one, and a late decisive eval is harder', () => {
    const wide = positionHardness({
      retainingMoves: 12, legalMoves: 14, decisiveDepth: 2, engineMatePly: 4, margin: 800, goal: 'win',
    });
    const narrow = positionHardness({
      retainingMoves: 1, legalMoves: 14, decisiveDepth: 2, engineMatePly: 4, margin: 800, goal: 'win',
    });
    const late = positionHardness({
      retainingMoves: 12, legalMoves: 14, decisiveDepth: 12, engineMatePly: null, margin: 40, goal: 'win',
    });
    expect(narrow).toBeGreaterThan(wide);
    expect(late).toBeGreaterThan(wide);
  });

  it('a large blunder drop is easier, and a safe move with no drop is not the hardest', () => {
    const obviousBlunder = sobHardness({ isSafe: false, swing: -1800, plausible: 1, bestGap: 1800 });
    const quietBlunder = sobHardness({ isSafe: false, swing: -40, plausible: 4, bestGap: 40 });
    const obviousSafe = sobHardness({ isSafe: true, swing: 0, plausible: 1, bestGap: 900 });
    const ambiguousSafe = sobHardness({ isSafe: true, swing: 0, plausible: 3, bestGap: 0 });
    expect(obviousBlunder).toBeLessThan(quietBlunder);
    expect(obviousSafe).toBeLessThan(ambiguousSafe);
    expect(ambiguousSafe).toBeLessThan(quietBlunder);
  });

  it('bands the lowest raw score as the easiest inside one theme', () => {
    const bands = assignBands([
      { id: 'hard', theme: 'opposition', raw: 50 },
      { id: 'easy', theme: 'opposition', raw: 1 },
      { id: 'mid', theme: 'opposition', raw: 20 },
      { id: 'other', theme: 'square', raw: 0 },
    ]);
    expect(bands.get('easy')).toBe(0);
    expect(bands.get('hard')).toBeGreaterThan(bands.get('mid')!);
    expect(bands.get('other')).toBe(0);
  });
});
