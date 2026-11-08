import { describe, expect, it } from 'vitest';
import { judgeReaction, maiaLine, maiaThinking, mateRushLine, reactionSeed, retryLine, rightLine, wrongLine } from './voice';

describe('voice', () => {
  it('names the wrong move when it is known', () => {
    expect(wrongLine(3, 'Kd5')).toBe('Kd5 isn’t the move here.');
    expect(wrongLine(3)).toBeTruthy();
    expect(retryLine()).toBe('Have another look at the idea above and try again.');
  });

  it('picks the same line for the same seed', () => {
    expect(wrongLine(5)).toBe(wrongLine(5));
    expect(rightLine(-2)).toBe(rightLine(-2));
  });
});

describe('maia', () => {
  it('reacts to every round outcome and ignores unknown ones', () => {
    for (const outcome of ['converted', 'blundered', 'mated', 'timeout', 'held', 'moveCap', 'cracked']) {
      expect(maiaLine(outcome, 0), outcome).toBeTruthy();
    }
    expect(maiaLine('not-an-outcome', 0)).toBeNull();
  });

  it('says what Maia is doing while she thinks', () => {
    expect(maiaThinking('defending')).toBe('Maia is defending…');
    expect(maiaThinking('pressing')).toBe('Maia is pressing…');
  });
});

describe('arcade lines', () => {
  it('picks a reaction that matches the answer and the verdict', () => {
    expect(judgeReaction(true, true, 0)).toMatch(/safe|holds|nothing goes wrong/i);
    expect(judgeReaction(false, true, 0)).toMatch(/blunder|loses|gives it away/i);
    // A safe position called a blunder, and a blunder called safe.
    expect(judgeReaction(true, false, 0)).toMatch(/safe|holds|fine/i);
    expect(judgeReaction(false, false, 0)).toMatch(/blunder|loses|isn’t safe|refutation/i);
  });

  it('adds a Mate Rush line for every outcome', () => {
    for (const outcome of ['mated', 'capped', 'drawn', 'stalemate']) expect(mateRushLine(outcome, 1), outcome).toBeTruthy();
    expect(mateRushLine('nope', 0)).toBeNull();
  });

  it('uses stable seeds', () => {
    expect(reactionSeed('position-1')).toBe(reactionSeed('position-1'));
  });
});
