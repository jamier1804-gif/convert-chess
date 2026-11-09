import { describe, expect, it } from 'vitest';
import { bestLine, feelAfterRound, freshFeel, isComboMilestone, streakFlame, streakRowLabel } from './arcadeFeel';

describe('bestLine', () => {
  it('has nothing to chase on a first run', () => {
    expect(bestLine(120, 0).state).toBe('first');
  });

  it('counts down to the record, then flags a tie and a new best', () => {
    expect(bestLine(300, 500)).toEqual({ state: 'chasing', text: 'Best: 500' });
    expect(bestLine(500, 500)).toEqual({ state: 'tied', text: 'Best: 500' });
    expect(bestLine(540, 500)).toEqual({ state: 'beaten', text: 'Best: 540' });
  });
});

describe('streak display', () => {
  it('names a run from two correct answers and lights the flame from three', () => {
    expect(streakRowLabel(0)).toBeNull();
    expect(streakRowLabel(1)).toBeNull();
    expect(streakRowLabel(2)).toBe('2 in a row');
    expect(streakRowLabel(4)).toBe('4 in a row');
    expect([0, 1, 2, 3].map(streakFlame)).toEqual([false, false, false, true]);
  });
});

describe('combo milestones', () => {
  it('calls out 3, 5, 7, 10 and then every fifth', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 15, 20].filter(isComboMilestone)).toEqual([3, 5, 7, 10, 15, 20]);
  });
});

describe('feelAfterRound', () => {
  it('builds a combo on wins and resets it on a loss, keeping the longest', () => {
    let state = freshFeel();
    for (let i = 0; i < 4; i += 1) state = feelAfterRound(state, { won: true, score: 100, bestAtStart: 0 }).state;
    expect(state).toMatchObject({ combo: 4, longest: 4 });
    state = feelAfterRound(state, { won: false, score: 0, bestAtStart: 0 }).state;
    expect(state).toMatchObject({ combo: 0, longest: 4 });
  });

  it('pops a callout on a milestone but not on a loss', () => {
    let state = { combo: 2, longest: 2, beatAnnounced: false };
    const win = feelAfterRound(state, { won: true, score: 100, bestAtStart: 0 });
    expect(win.pops.map((p) => p.text)).toEqual(['3 in a row!']);
    state = win.state;
    expect(feelAfterRound(state, { won: false, score: 100, bestAtStart: 0 }).pops).toEqual([]);
  });

  it('announces a new best once, the first time the record is passed', () => {
    const first = feelAfterRound(freshFeel(), { won: true, score: 600, bestAtStart: 500 });
    expect(first.pops.map((p) => p.text)).toEqual(['New best!']);
    const again = feelAfterRound(first.state, { won: true, score: 700, bestAtStart: 500 });
    expect(again.pops).toEqual([]);
  });

  it('never announces a best on a first-ever run', () => {
    expect(feelAfterRound(freshFeel(), { won: true, score: 600, bestAtStart: 0 }).pops).toEqual([]);
  });
});
