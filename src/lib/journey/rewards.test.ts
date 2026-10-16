import { describe, expect, it } from 'vitest';
import { acceptLocalDate, streakFrom } from './rewards';

describe('streakFrom', () => {
  it('counts consecutive days ending today', () => {
    expect(streakFrom(['2026-10-14', '2026-10-15', '2026-10-16'], '2026-10-16')).toEqual({ current: 3, longest: 3, activeToday: true });
  });

  it('keeps yesterday’s streak alive until today ends', () => {
    expect(streakFrom(['2026-10-14', '2026-10-15'], '2026-10-16')).toEqual({ current: 2, longest: 2, activeToday: false });
  });

  it('breaks after a missed day but remembers the longest run', () => {
    expect(streakFrom(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-14'], '2026-10-16')).toEqual({ current: 0, longest: 3, activeToday: false });
  });

  it('a day counted twice is still one day', () => {
    expect(streakFrom(['2026-10-16', '2026-10-16'], '2026-10-16').current).toBe(1);
  });

  it('handles month boundaries', () => {
    expect(streakFrom(['2026-09-30', '2026-10-01'], '2026-10-01').current).toBe(2);
  });
});

describe('acceptLocalDate', () => {
  const now = Date.parse('2026-10-16T12:00:00Z');
  it('accepts the device date either side of UTC', () => {
    expect(acceptLocalDate('2026-10-16', now)).toBe('2026-10-16');
    expect(acceptLocalDate('2026-10-15', now)).toBe('2026-10-15');
    expect(acceptLocalDate('2026-10-17', now)).toBe('2026-10-17');
  });
  it('rejects backfilled or malformed dates', () => {
    expect(acceptLocalDate('2026-10-13', now)).toBeNull();
    expect(acceptLocalDate('16/10/2026', now)).toBeNull();
    expect(acceptLocalDate(null, now)).toBeNull();
  });
});
