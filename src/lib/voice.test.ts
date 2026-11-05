import { describe, expect, it } from 'vitest';
import { dailyReaction, judgeReaction, maiaLine, maiaThinking, mateRushLine, puzzleRushReaction, reactionSeed, retryLine, rightLine, wrongLine } from './voice';

describe('voice', () => {
  it('keeps the plain wording on Classic', () => {
    expect(wrongLine('classic', 3, 'Kd5')).toBe('Kd5 isn’t the move here.');
    expect(wrongLine('classic', 3)).toBe('Not quite.');
    expect(rightLine('classic', 3)).toBe('Correct!');
    expect(retryLine('classic')).toBe('Reread the idea above and try again.');
  });

  it('names the wrong move in the funny voice too', () => {
    for (let seed = 0; seed < 8; seed++) expect(wrongLine('funny', seed, 'Kd5')).toContain('Kd5');
  });

  it('picks the same line for the same seed', () => {
    expect(wrongLine('funny', 5)).toBe(wrongLine('funny', 5));
    expect(rightLine('funny', -2)).toBe(rightLine('funny', -2));
  });
});

describe('maia', () => {
  it('only reacts in the funny voice', () => {
    expect(maiaLine('classic', 'converted', 0)).toBeNull();
    expect(maiaLine('funny', 'cracked', 0)).toContain('Maia');
    expect(maiaLine('funny', 'not-an-outcome', 0)).toBeNull();
  });

  it('keeps the plain thinking text on Classic', () => {
    expect(maiaThinking('classic', 'defending')).toBe('Maia is defending…');
    expect(maiaThinking('classic', 'pressing')).toBe('Maia is pressing…');
  });
});

describe('arcade lines', () => {
  it('selects all 50 prewritten reactions from the matching answer and verdict', () => {
    expect(judgeReaction('classic', false, false, 0)).toBeNull();
    expect(judgeReaction('funny', false, false, 0)?.lead).toContain('confidently incorrect');
    expect(judgeReaction('funny', true, false, 0)?.lead).toContain('scared of absolutely nothing');
    expect(judgeReaction('funny', true, true, 0)?.lead).toContain('MOVE IS SAFE');
    expect(judgeReaction('funny', false, true, 0)?.lead).toContain('BLUNDER SPOTTED');
    for (const safe of [true, false]) for (const correct of [true, false]) {
      const count = correct ? 50 : 100;
      const lines = Array.from({ length: count }, (_, i) => judgeReaction('funny', safe, correct, i));
      expect(new Set(lines.map((line) => line?.lead)).size).toBe(count);
      expect(lines.every((line) => !!line?.lead && (!correct || !!line.detail))).toBe(true);
      expect(lines.every((line) => !/ratioed/i.test(line?.lead ?? ''))).toBe(true);
    }
  });

  it('shows Daily quips only in Funny and varies by day', () => {
    expect(dailyReaction('classic', 'missed', 0)).toBeNull();
    expect(dailyReaction('funny', 'missed', 0)).not.toBe(dailyReaction('funny', 'missed', 1));
  });

  it('only adds a Mate Rush line in the funny voice', () => {
    expect(mateRushLine('classic', 'mated', 0)).toBeNull();
    expect(mateRushLine('funny', 'stalemate', 1)).toBeTruthy();
  });
});

 describe('Puzzle Rush reactions', () => {
  it('uses the actual run outcome and keeps Classic plain', () => {
    expect(puzzleRushReaction('classic', true, 10, 0)).toBeNull();
    expect(puzzleRushReaction('funny', true, 10, 0)).toContain('Level cleared');
    expect(puzzleRushReaction('funny', false, 3, 0)).toContain('puzzles down');
    expect(puzzleRushReaction('funny', false, 0, 0)).toContain('survived');
  });

  it('uses stable seeds and varies reactions across positions', () => {
    expect(reactionSeed('position-1')).toBe(reactionSeed('position-1'));
    const lines = new Set(Array.from({ length: 30 }, (_, i) =>
      puzzleRushReaction('funny', false, 3, reactionSeed(`position-${i}`))));
    expect(lines.size).toBeGreaterThan(1);
  });
});
