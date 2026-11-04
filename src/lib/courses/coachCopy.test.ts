import { describe, expect, it } from 'vitest';
import { coachPages, coachParagraphs, displayCoachText, splitPlayLine } from './coachCopy';

describe('coachParagraphs', () => {
  it('removes authored emphasis markers from lesson text', () => {
    expect(coachParagraphs('The **Philidor position** is *important*.')).toEqual([
      'The Philidor position is important.',
    ]);
    expect(displayCoachText('It is **Black’s turn**. Play Qa5.', 'Qa5'))
      .toBe('It is Black’s turn.\n\nPlay Qa5.');
  });
  it('preserves blank-line-separated author paragraphs as distinct blocks', () => {
    expect(coachParagraphs('First paragraph.\n\nSecond paragraph.\n\n\nThird paragraph.')).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third paragraph.',
    ]);
  });
});

describe('displayCoachText', () => {
  it('keeps the changed-position context and move-specific reason for a routine move', () => {
    expect(displayCoachText(
      'Use the rook to deny a rank or file. Move the pawn while the defender is tied to stopping it.\n\nPlay e7.',
      'e7',
    )).toBe('Use the rook to deny a rank or file.\n\nMove the pawn while the defender is tied to stopping it.\n\nPlay e7.');
  });

  it('keeps added context for an opening move', () => {
    expect(displayCoachText(
      'This is the Lucena position. Build a bridge before the side checks begin.\n\nPlay Re4.',
      'Re4',
      { isOpeningMove: true },
    )).toBe('This is the Lucena position.\n\nBuild a bridge before the side checks begin.\n\nPlay Re4.');
  });

  it('keeps a complete four-part opening explanation', () => {
    expect(displayCoachText(
      'White has a king and pawn; Black has a lone king. White has a forced win. The plan is to take the opposition. Kd6 reaches a key square. Play Kd6.',
      'Kd6',
      { isOpeningMove: true },
    )).toBe('White has a king and pawn; Black has a lone king.\n\nWhite has a forced win.\n\nThe plan is to take the opposition.\n\nKd6 reaches a key square.\n\nPlay Kd6.');
  });

  it('always repairs the move prompt from verified SAN', () => {
    expect(displayCoachText('Keep the rook active. Play Ra8.', 'Ra7')).toBe('Keep the rook active.\n\nPlay Ra7.');
  });

  it('omits the mechanical SAN prompt when the lesson supplies a natural action', () => {
    expect(displayCoachText(
      'Your King must lead the pawn. Take your time. The whole explanation stays visible. Play Ke2.',
      'Ke2',
      { includeMovePrompt: false },
    )).toBe('Your King must lead the pawn.\n\nTake your time.\n\nThe whole explanation stays visible.');
  });
});

describe('mobile coach pages', () => {
  it('pins the final Play instruction and keeps the rest as the body', () => {
    expect(splitPlayLine(['Why.', 'Because.', 'Play Ke1.'])).toEqual({ body: ['Why.', 'Because.'], play: 'Play Ke1.' });
    expect(splitPlayLine(['Stalemate: a draw.'])).toEqual({ body: ['Stalemate: a draw.'], play: null });
    expect(splitPlayLine(['Promote.', 'Play e8=Q+.']).play).toBe('Play e8=Q+.');
  });

  it('packs whole paragraphs into pages under the size budget', () => {
    const a = 'a'.repeat(120);
    const b = 'b'.repeat(120);
    const c = 'c'.repeat(30);
    expect(coachPages([a, b, c], 200)).toEqual([[a], [b, c]]);
    expect(coachPages(['x'.repeat(500)], 200)).toEqual([['x'.repeat(500)]]);
    expect(coachPages([], 200)).toEqual([]);
  });
});
