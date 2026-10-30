import { describe, expect, it } from 'vitest';
import { chooseDefenderMove, type DefenderCandidate } from './defender';

// Categories are the learner's point of view after the computer's move:
// 'win' = the learner is winning, i.e. the computer is losing.
const move = (overrides: Partial<DefenderCandidate>): DefenderCandidate => ({
  uci: 'a1a2', category: 'win', dtz: 30, givesCheck: false, ...overrides,
});
const first = () => 0;

describe('chooseDefenderMove', () => {
  it('returns null when there are no candidates', () => {
    expect(chooseDefenderMove([], { consecutiveChecks: 0 })).toBeNull();
  });

  it('never guesses: unknown categories are not candidates', () => {
    expect(chooseDefenderMove([move({ category: 'unknown' })], { consecutiveChecks: 0 })).toBeNull();
    const chosen = chooseDefenderMove(
      [move({ uci: 'a1a8', category: 'unknown' }), move({ uci: 'a1b1', category: 'win' })],
      { consecutiveChecks: 0, random: first },
    );
    expect(chosen?.uci).toBe('a1b1');
  });

  it('takes a draw instead of accepting a loss', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', category: 'win', dtz: 90 }),
      move({ uci: 'a1b1', category: 'draw', dtz: 0 }),
    ], { consecutiveChecks: 0, random: first });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('treats cursed wins as draws for the computer', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', category: 'win' }),
      move({ uci: 'a1b1', category: 'cursed-win' }),
    ], { consecutiveChecks: 0, random: first });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('when losing, prefers the longest DTZ', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', dtz: 12 }),
      move({ uci: 'a1b1', dtz: 41 }),
      move({ uci: 'a1c1', dtz: 25, capture: true }),
    ], { consecutiveChecks: 0, random: first });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('when promotion is close, a rook-hanging move never ties with the best defence', () => {
    // DTZ 1 = the learner captures next move. With DTZs this short, only an exact match is near-equal.
    for (const r of [0, 0.5, 0.99]) {
      const chosen = chooseDefenderMove([
        move({ uci: 'h3h1', dtz: 1 }),
        move({ uci: 'h3h4', dtz: 3 }),
        move({ uci: 'h3h5', dtz: 3 }),
      ], { consecutiveChecks: 0, random: () => r });
      expect(chosen?.uci).not.toBe('h3h1');
    }
  });

  it('when losing, only moves within the DTZ slack are near-equal', () => {
    const picks = new Set<string>();
    for (const r of [0, 0.34, 0.67, 0.99]) {
      picks.add(chooseDefenderMove([
        move({ uci: 'a1a2', dtz: 40 }),
        move({ uci: 'a1b1', dtz: 39 }),
        move({ uci: 'a1c1', dtz: 38 }),
        move({ uci: 'a1d1', dtz: 30 }),
      ], { consecutiveChecks: 0, random: () => r })!.uci);
    }
    expect(picks).toEqual(new Set(['a1a2', 'a1b1', 'a1c1']));
  });

  it('prefers a quiet move after repeated checks, if it keeps the result', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a8', givesCheck: true, dtz: 50 }),
      move({ uci: 'a1b1', givesCheck: false, dtz: 20 }),
    ], { consecutiveChecks: 2, random: first });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('keeps checking when every quiet move would lose more', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a8', givesCheck: true, category: 'draw', dtz: 0 }),
      move({ uci: 'a1b1', givesCheck: false, category: 'win', dtz: 20 }),
    ], { consecutiveChecks: 5, random: first });
    expect(chosen?.uci).toBe('a1a8');
  });

  it('does not filter checks before the limit', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a8', givesCheck: true, dtz: 50 }),
      move({ uci: 'a1b1', givesCheck: false, dtz: 20 }),
    ], { consecutiveChecks: 1, random: first });
    expect(chosen?.uci).toBe('a1a8');
  });

  it('avoids hanging material when another move keeps the same result', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'c4b3', category: 'draw', dtz: 0, hangsMaterial: true, learnerReplies: { total: 14, holding: 1 } }),
      move({ uci: 'c4b4', category: 'draw', dtz: 0, learnerReplies: { total: 14, holding: 6 } }),
    ], { consecutiveChecks: 0, random: first });
    expect(chosen?.uci).toBe('c4b4');
  });

  it('still hangs material when that is the only way to keep the result', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'h2h1', category: 'draw', dtz: 0, hangsMaterial: true }),
      move({ uci: 'h2h3', category: 'win', dtz: 9 }),
    ], { consecutiveChecks: 0, random: first });
    expect(chosen?.uci).toBe('h2h1');
  });

  it('in a draw, prefers the move leaving the learner fewest holding replies', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'e5e6', category: 'draw', dtz: 0, learnerReplies: { total: 16, holding: 3 } }),
      move({ uci: 'a7b7', category: 'draw', dtz: 0, learnerReplies: { total: 16, holding: 12 } }),
    ], { consecutiveChecks: 0, random: () => 0.99 });
    expect(chosen?.uci).toBe('e5e6');
  });

  it('when winning (learner already failed), prefers the shortest DTZ', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', category: 'loss', dtz: -30 }),
      move({ uci: 'a1b1', category: 'loss', dtz: -3 }),
    ], { consecutiveChecks: 0, random: first });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('uses the injected random source to vary near-equal choices', () => {
    const candidates = [move({ uci: 'a1a2' }), move({ uci: 'a1b1' })];
    expect(chooseDefenderMove(candidates, { consecutiveChecks: 0, random: () => 0.1 })?.uci).toBe('a1a2');
    expect(chooseDefenderMove(candidates, { consecutiveChecks: 0, random: () => 0.9 })?.uci).toBe('a1b1');
  });
});

describe('chooseDefenderMove with Maia', () => {
  it('plays the human move among equally good ones', () => {
    const humanProbabilities = new Map([['a1a2', 0.05], ['a1b1', 0.9]]);
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', dtz: 30 }),
      move({ uci: 'a1b1', dtz: 30 }),
    ], { consecutiveChecks: 0, random: () => 0.5, humanProbabilities });
    expect(chosen?.uci).toBe('a1b1');
  });

  it('may give up a little resistance, never a lot', () => {
    // Longest 40: the human band keeps dtz >= 30, the old band dtz >= 36.
    const candidates = [
      move({ uci: 'a1a2', dtz: 40 }),
      move({ uci: 'a1b1', dtz: 31 }),
      move({ uci: 'a1c1', dtz: 8 }),
    ];
    const humanFavours = (uci: string) => new Map([['a1a2', 0.01], ['a1b1', 0.01], ['a1c1', 0.01], [uci, 0.97]]);
    expect(chooseDefenderMove(candidates, { consecutiveChecks: 0, random: () => 0.5, humanProbabilities: humanFavours('a1b1') })?.uci).toBe('a1b1');
    expect(chooseDefenderMove(candidates, { consecutiveChecks: 0, random: () => 0.5, humanProbabilities: humanFavours('a1c1') })?.uci).not.toBe('a1c1');
    expect(chooseDefenderMove(candidates, { consecutiveChecks: 0, random: () => 0.5 })?.uci).toBe('a1a2');
  });

  it('never trades its result for a human-looking move', () => {
    const chosen = chooseDefenderMove([
      move({ uci: 'a1a2', category: 'win', dtz: 90 }),
      move({ uci: 'a1b1', category: 'draw', dtz: 0 }),
    ], { consecutiveChecks: 0, random: () => 0.5, humanProbabilities: new Map([['a1a2', 0.99], ['a1b1', 0.01]]) });
    expect(chosen?.uci).toBe('a1b1');
  });
});
