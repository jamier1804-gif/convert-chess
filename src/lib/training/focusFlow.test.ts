import { describe, expect, it } from 'vitest';
import { focusCategoryFromUrl, focusModeHref, nextFocusModeHref } from './focusFlow';

describe('adaptive focus mode flow', () => {
  it('parses only valid endgame categories', () => {
    expect(focusCategoryFromUrl(new URL('https://example.test/safe-or-blunder?focus=rook'))).toBe('rook');
    expect(focusCategoryFromUrl(new URL('https://example.test/safe-or-blunder?focus=nope'))).toBeNull();
  });

  it('starts in the full Safe or Blunder mode', () => {
    expect(focusModeHref('rook')).toBe('/safe-or-blunder?focus=rook');
  });

  it('cycles through all five full modes and back to the start', () => {
    expect(nextFocusModeHref('rook', 'safe-or-blunder')).toBe('/endgame-rush/mixed?focus=rook');
    expect(nextFocusModeHref('rook', 'endgame-rush')).toBe('/convert-it?focus=rook');
    expect(nextFocusModeHref('rook', 'convert-it')).toBe('/hold-the-draw?focus=rook');
    expect(nextFocusModeHref('rook', 'hold-the-draw')).toBe('/mate-rush?focus=rook');
    expect(nextFocusModeHref('rook', 'mate-rush')).toBe('/safe-or-blunder?focus=rook');
  });
});
