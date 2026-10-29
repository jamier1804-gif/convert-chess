import { describe, expect, it } from 'vitest';
import { dailyIndex, dailyNumber, dailyShareText, dailyStreak, formatCountdown, msUntilNextDaily } from './daily';

describe('daily numbering', () => {
  it('counts days from the launch date', () => {
    expect(dailyNumber('2026-10-29')).toBe(1);
    expect(dailyNumber('2026-11-01')).toBe(4);
    expect(dailyNumber('2027-01-01')).toBe(65);
  });

  it('counts down to the next UTC midnight', () => {
    expect(msUntilNextDaily(new Date('2026-10-30T23:00:00Z'))).toBe(3_600_000);
    expect(formatCountdown(3_600_000 * 5 + 12 * 60_000)).toBe('5h 12m');
    expect(formatCountdown(42 * 60_000)).toBe('42m');
  });
});

describe('dailyIndex', () => {
  it('visits every candidate before repeating one', () => {
    for (const count of [1, 2, 5, 7, 10, 12, 35]) {
      const seen = new Set(Array.from({ length: count }, (_, i) => dailyIndex(i + 1, count)));
      expect(seen.size).toBe(count);
    }
  });

  it('is stable for a given day', () => {
    expect(dailyIndex(42, 12)).toBe(dailyIndex(42, 12));
    expect(dailyIndex(1, 0)).toBe(0);
  });

  it('gives each of a day’s puzzles a different skill', () => {
    for (const count of [3, 4, 9, 12, 21]) {
      for (const day of [1, 2, 17, 90]) {
        const slots = [0, 1, 2].map((slot) => dailyIndex((day - 1) * 3 + slot + 1, count));
        expect(new Set(slots).size).toBe(3);
      }
    }
  });
});

describe('dailyStreak', () => {
  it('counts consecutive days ending today', () => {
    expect(dailyStreak(['2026-11-01', '2026-11-02', '2026-11-03'], '2026-11-03')).toEqual({ current: 3, longest: 3, doneToday: true });
  });

  it('keeps yesterday’s streak alive until today is missed', () => {
    expect(dailyStreak(['2026-11-01', '2026-11-02'], '2026-11-03')).toEqual({ current: 2, longest: 2, doneToday: false });
  });

  it('resets after a missed day, remembering the longest run', () => {
    expect(dailyStreak(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-06'], '2026-11-06')).toEqual({ current: 1, longest: 3, doneToday: true });
    expect(dailyStreak(['2026-11-01', '2026-11-02'], '2026-11-05')).toEqual({ current: 0, longest: 2, doneToday: false });
  });

  it('ignores duplicates and handles no history', () => {
    expect(dailyStreak(['2026-11-03', '2026-11-03'], '2026-11-03').current).toBe(1);
    expect(dailyStreak([], '2026-11-03')).toEqual({ current: 0, longest: 0, doneToday: false });
  });
});

describe('dailyShareText', () => {
  it('says how many were solved, and a streak only when there is one', () => {
    expect(dailyShareText({ number: 12, results: [true, true, false], streak: 4 })).toBe('ConvertChess Daily #12: 2/3 solved, 4-day streak. Can you beat it?');
    expect(dailyShareText({ number: 12, results: [false, false, false], streak: 1 })).toBe('ConvertChess Daily #12: 0/3 solved. Can you beat it?');
  });

  it('describes a personalised daily instead of challenging others to the same one', () => {
    expect(dailyShareText({ number: 3, results: [true, true, true], streak: 1, personal: true })).toBe('ConvertChess Daily #3: 3/3 solved. Built from my weakest endgames.');
  });

  it('never uses emoji', () => {
    expect(dailyShareText({ number: 3, results: [true, false, true], streak: 5 })).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
