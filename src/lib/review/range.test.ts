import { describe, expect, it } from 'vitest';
import { DEFAULT_RANGE, RANGES, archiveEndsBefore, archiveMonth, isTimeRange, rangeById, rangeStart } from './range';

const DAY = 86_400_000;

describe('ranges', () => {
  it('offers counts of games and stretches of time, with a default that exists', () => {
    expect(RANGES.map((r) => r.id)).toEqual(['15', '30', '60', '3m', '6m', '1y']);
    expect(rangeById(DEFAULT_RANGE)).toBeDefined();
  });

  it('is either a number of games or a number of days, never both', () => {
    for (const r of RANGES) expect([r.games !== undefined, r.days !== undefined].filter(Boolean)).toHaveLength(1);
  });

  it('looks things up by id and rejects anything else', () => {
    expect(rangeById('6m')?.days).toBe(183);
    expect(rangeById('2y')).toBeUndefined();
    expect(rangeById(undefined)).toBeUndefined();
  });

  it('starts a time range that many days back, and a count of games nowhere', () => {
    const now = Date.UTC(2026, 10, 9);
    expect(rangeStart(rangeById('3m')!, now)).toBe(now - 91 * DAY);
    expect(rangeStart(rangeById('30')!, now)).toBeUndefined();
    expect(isTimeRange(rangeById('1y')!)).toBe(true);
    expect(isTimeRange(rangeById('15')!)).toBe(false);
  });
});

describe('Chess.com archives', () => {
  it('reads the month from an archive URL', () => {
    expect(archiveMonth('https://api.chess.com/pub/player/x/games/2026/03')).toEqual({ year: 2026, month: 3 });
    expect(archiveMonth('https://api.chess.com/pub/player/x/games/archives')).toBeNull();
  });

  it('skips a month that finished before the range starts, and keeps the one it starts in', () => {
    const since = Date.UTC(2026, 5, 15); // 15 June
    expect(archiveEndsBefore('https://x/games/2026/05', since)).toBe(true);
    expect(archiveEndsBefore('https://x/games/2026/06', since)).toBe(false);
    expect(archiveEndsBefore('https://x/games/2026/07', since)).toBe(false);
  });

  it('handles December, whose next month is January of the year after', () => {
    expect(archiveEndsBefore('https://x/games/2025/12', Date.UTC(2026, 0, 1))).toBe(true);
    expect(archiveEndsBefore('https://x/games/2025/12', Date.UTC(2025, 11, 31))).toBe(false);
  });
});
