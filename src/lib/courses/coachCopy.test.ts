import { describe, expect, it } from 'vitest';
import { displayCoachText } from './coachCopy';

describe('displayCoachText', () => {
  it('keeps only the move-specific sentence for a routine move', () => {
    expect(displayCoachText(
      'Use the rook to deny a rank or file. Move the pawn while the defender is tied to stopping it.\n\nPlay e7.',
      'e7',
    )).toBe('Move the pawn while the defender is tied to stopping it.\n\nPlay e7.');
  });

  it('keeps added context for an opening move', () => {
    expect(displayCoachText(
      'This is the Lucena position. Build a bridge before the side checks begin.\n\nPlay Re4.',
      'Re4',
      { isOpeningMove: true },
    )).toBe('This is the Lucena position. Build a bridge before the side checks begin.\n\nPlay Re4.');
  });

  it('always repairs the move prompt from verified SAN', () => {
    expect(displayCoachText('Keep the rook active. Play Ra8.', 'Ra7')).toBe('Keep the rook active.\n\nPlay Ra7.');
  });
});
