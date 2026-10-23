import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Coordinates are styled chess.com-style: rank numbers in the top-left
// corner of the left-column squares, file letters in the bottom-right
// corner of the bottom-row squares, scaled with the board via a container
// query on cg-container (which is absolutely positioned at 100% x 100%, so
// making it a size container doesn't affect layout).
const theme = readFileSync(new URL('./board-theme.css', import.meta.url), 'utf8');

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm'));
  return match?.[1] ?? '';
}

describe('board coordinates', () => {
  it('makes cg-container a size container for the coordinate clamp', () => {
    const container = rule(theme, '.cg-wrap cg-container');
    expect(container).not.toBe('');
    expect(container).toMatch(/container-type:\s*inline-size/);
  });

  it('sizes coordinates with a px fallback then a clamp using cqw', () => {
    const coords = rule(theme, '.cg-wrap coords');
    expect(coords).not.toBe('');

    const fallback = coords.match(/font-size:\s*(\d+(?:\.\d+)?)px\s*!important/);
    expect(fallback).not.toBeNull();

    const clamp = coords.match(
      /font-size:\s*clamp\(\s*(\d+(?:\.\d+)?)px\s*,\s*[^,]*cqw[^,]*,\s*\d+(?:\.\d+)?px\s*\)\s*!important/
    );
    expect(clamp).not.toBeNull();
    expect(Number(clamp![1])).toBeGreaterThanOrEqual(9);

    expect(coords).toMatch(/text-transform:\s*none\s*!important/);
  });

  it('anchors file letters to the bottom-right corner of the bottom-row squares', () => {
    const files = rule(theme, '.cg-wrap coords.files');
    expect(files).not.toBe('');
    expect(files).toMatch(/bottom:\s*0\s*!important/);

    const filesCoord = rule(theme, '.cg-wrap coords.files coord');
    expect(filesCoord).not.toBe('');
    expect(filesCoord).toMatch(/justify-content:\s*flex-end\s*!important/);
    expect(filesCoord).toMatch(/align-items:\s*flex-end\s*!important/);
  });

  it('anchors rank numbers to the top-left corner of the left-column squares', () => {
    const ranks = rule(theme, '.cg-wrap coords.ranks');
    expect(ranks).not.toBe('');
    expect(ranks).toMatch(/top:\s*0\s*!important/);
    expect(ranks).toMatch(/left:\s*0\s*!important/);

    const ranksCoord = rule(theme, '.cg-wrap coords.ranks coord');
    expect(ranksCoord).not.toBe('');
    expect(ranksCoord).toMatch(/transform:\s*none\s*!important/);
    expect(ranksCoord).toMatch(/align-items:\s*flex-start\s*!important/);
    expect(ranksCoord).toMatch(/justify-content:\s*flex-start\s*!important/);
  });

  it('still uses the opposite tone from the square beneath in both orientations', () => {
    expect(theme).toMatch(
      /\.orientation-white \.ranks :nth-child\(odd\),\s*\n\.orientation-white \.files :nth-child\(odd\),\s*\n\.orientation-black \.ranks :nth-child\(even\),\s*\n\.orientation-black \.files :nth-child\(even\) \{/
    );
    expect(theme).toMatch(
      /\.orientation-white \.ranks :nth-child\(even\),\s*\n\.orientation-white \.files :nth-child\(even\),\s*\n\.orientation-black \.ranks :nth-child\(odd\),\s*\n\.orientation-black \.files :nth-child\(odd\) \{/
    );
  });
});
