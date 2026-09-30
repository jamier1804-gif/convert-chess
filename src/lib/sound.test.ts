import { describe, expect, it } from 'vitest';
import { soundForMove } from './sound';

describe('soundForMove', () => {
  it('classifies a quiet move', () => {
    expect(soundForMove('8/8/8/8/8/8/4P3/4K2k w - - 0 1', 'e2', 'e3')).toBe('move');
  });

  it('classifies a normal capture', () => {
    expect(soundForMove('8/8/8/8/3p4/4P3/8/4K2k w - - 0 1', 'e3', 'd4')).toBe('capture');
  });

  it('classifies en passant as a capture', () => {
    expect(soundForMove('8/8/8/3pP3/8/8/8/4K2k w - d6 0 1', 'e5', 'd6')).toBe('capture');
  });

  it('falls back safely for an invalid move', () => {
    expect(soundForMove('not a fen', 'e2', 'e4')).toBe('move');
  });
});
