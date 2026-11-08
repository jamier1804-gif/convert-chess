import { describe, expect, it } from 'vitest';
import map from './worldMap.json';

const { width, height, paths } = map as { width: number; height: number; paths: Record<string, string> };

describe('world map data', () => {
  it('has the countries people play against', () => {
    for (const code of ['US', 'GB', 'DE', 'IN', 'BR', 'RU', 'CN', 'AU', 'CZ', 'NO', 'TR', 'FJ']) expect(paths[code], code).toBeTruthy();
  });

  it('is drawn on a wide canvas that matches the generator', () => {
    expect(width).toBe(1000);
    expect(height).toBeGreaterThan(400);
    expect(height).toBeLessThan(600);
  });

  // A shape that crosses the antimeridian without being cut draws a streak
  // across the whole map. No single step in any outline may be that long.
  it('has no outline that jumps across the map (the antimeridian bug)', () => {
    const streaks: string[] = [];
    for (const [code, d] of Object.entries(paths)) {
      for (const ring of d.split('Z')) {
        const xs = [...ring.matchAll(/[ML]([-\d.]+) [-\d.]+/g)].map((m) => Number(m[1]));
        if (xs.some((x, i) => i > 0 && Math.abs(x - xs[i - 1]) > width / 2)) streaks.push(code);
      }
    }
    expect([...new Set(streaks)]).toEqual([]);
  });
});
