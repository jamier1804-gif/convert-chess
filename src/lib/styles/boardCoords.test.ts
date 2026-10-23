import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The file letters (a–h) must sit inside the bottom-rank squares on every
// board. Chessground's base CSS hangs the strip 4px below the board, which only
// works for its 9px labels; our board theme enlarges them, so the theme has to
// pull the strip back inside the board.
const theme = readFileSync(new URL('./board-theme.css', import.meta.url), 'utf8');

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm'));
  return match?.[1] ?? '';
}

describe('board coordinates', () => {
  it('keeps the file letters inside the board', () => {
    const files = rule(theme, '.cg-wrap coords.files');
    expect(files).not.toBe('');
    const bottom = files.match(/bottom:\s*(-?\d+(?:\.\d+)?)px/);
    expect(bottom).not.toBeNull();
    expect(Number(bottom![1])).toBeGreaterThanOrEqual(0);
    // A fixed 16px strip plus a 13px bold label overflows; let it size to the text.
    expect(files).toMatch(/height:\s*auto/);
    expect(files).toMatch(/line-height:\s*1\b/);
  });

  it('still enlarges the labels (the reason the override is needed)', () => {
    expect(rule(theme, '.cg-wrap coords')).toMatch(/font-size:\s*13px/);
  });
});
