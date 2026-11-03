import { describe, expect, it } from 'vitest';
import { judgeMissLine, maiaLine, maiaThinking, mateRushLine, retryLine, rightLine, wrongLine } from './voice';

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
  it('keeps Safe or Blunder headlines plain on Classic', () => {
    expect(judgeMissLine('classic', true)).toBe('This move is safe!');
    expect(judgeMissLine('classic', false)).toBe("It's a blunder!");
    expect(judgeMissLine('funny', true)).toContain('safe');
    expect(judgeMissLine('funny', false)).toContain('blunder');
  });

  it('only adds a Mate Rush line in the funny voice', () => {
    expect(mateRushLine('classic', 'mated', 0)).toBeNull();
    expect(mateRushLine('funny', 'stalemate', 1)).toBeTruthy();
  });
});
