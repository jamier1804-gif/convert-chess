import { describe, expect, it } from 'vitest';
import { beatPercent, countdownText, dailyNumber, dayKey, longestStreakFromDays, moveSquares, msUntilNextDay, shareText, squaresOf, streakFromDays } from './dailyEndgame';

describe('dailyNumber', () => {
  it('numbers the launch day #1 and counts up by UTC day', () => {
    expect(dailyNumber('2026-11-02')).toBe(1);
    expect(dailyNumber('2026-11-03')).toBe(2);
    expect(dailyNumber('2026-12-02')).toBe(31);
    expect(dailyNumber('2026-11-01')).toBe(1);
  });
  it('keys a date by its UTC day', () => {
    expect(dayKey(new Date('2026-11-02T23:59:59Z'))).toBe('2026-11-02');
    expect(dayKey(new Date('2026-11-03T00:00:00Z'))).toBe('2026-11-03');
  });
  it('counts down to the next UTC midnight', () => {
    expect(msUntilNextDay(Date.parse('2026-11-02T23:00:00Z'))).toBe(3_600_000);
    expect(countdownText(3_600_000 * 5 + 12 * 60_000)).toBe('5h 12m');
    expect(countdownText(42 * 60_000)).toBe('42m');
    expect(countdownText(10_000)).toBe('under a minute');
  });
});

describe('beatPercent', () => {
  const crowd = [
    { won: true, moves: 4 }, { won: true, moves: 6 }, { won: true, moves: 6 }, { won: true, moves: 9 },
    { won: false, moves: 3 }, { won: false, moves: 7 },
  ];
  it('says nothing until enough people have played', () => {
    expect(beatPercent([{ won: true, moves: 5 }], { won: true, moves: 5 })).toBeNull();
  });
  it('counts only strictly worse results, wins ahead of losses', () => {
    // Mine (6 moves, won): worse are the 9-move win and the two losses = 3 of 7.
    expect(beatPercent(crowd, { won: true, moves: 6 })).toBe(43);
    // A loss only beats other losses of equal rank: none are strictly worse.
    expect(beatPercent(crowd, { won: false, moves: 5 })).toBe(0);
    // The best result beats everyone else.
    expect(beatPercent(crowd, { won: true, moves: 4 })).toBe(Math.round((100 * 5) / 7));
  });
});

describe('streakFromDays', () => {
  it('counts back from today when today is played', () => {
    expect(streakFromDays(['2026-11-04', '2026-11-03', '2026-11-02'], '2026-11-04')).toBe(3);
  });
  it('keeps the streak alive through today until the day ends', () => {
    expect(streakFromDays(['2026-11-03', '2026-11-02'], '2026-11-04')).toBe(2);
  });
  it('breaks on a missed day', () => {
    expect(streakFromDays(['2026-11-04', '2026-11-02'], '2026-11-04')).toBe(1);
    expect(streakFromDays(['2026-11-02'], '2026-11-04')).toBe(0);
    expect(streakFromDays([], '2026-11-04')).toBe(0);
  });
});

describe('longestStreakFromDays', () => {
  it('finds the longest completed Daily run and ignores duplicate days', () => {
    expect(longestStreakFromDays(['2026-11-02', '2026-11-03', '2026-11-03', '2026-11-06', '2026-11-07', '2026-11-08'])).toBe(3);
  });

  it('returns zero with no completed Dailies', () => {
    expect(longestStreakFromDays([])).toBe(0);
  });
});

describe('share text', () => {
  const url = 'convertchess.com/daily';
  it('shows a perfect conversion with green squares only', () => {
    expect(moveSquares({ won: true, moves: 5, best: 5 })).toBe('■■■■■');
    expect(shareText({ number: 14, outcome: { won: true, moves: 5, best: 5 }, beat: 91, streak: 4, url })).toBe(
      'ConvertChess Daily #14\nConverted in 5 moves: perfect. Zero notes.\n■■■■■\nBeat 91% of players · 4-day streak\nconvertchess.com/daily',
    );
  });
  it('marks extra moves yellow and names the best', () => {
    expect(moveSquares({ won: true, moves: 7, best: 5 })).toBe('■■■■■□□');
    expect(shareText({ number: 3, outcome: { won: true, moves: 7, best: 5 }, beat: null, streak: 1, url })).toBe(
      'ConvertChess Daily #3\nConverted in 7 moves (best: 5). Scenic route, still counts.\n■■■■■□□\nconvertchess.com/daily',
    );
    expect(squaresOf({ won: true, moves: 7, best: 5 })).toEqual(['perfect', 'perfect', 'perfect', 'perfect', 'perfect', 'extra', 'extra']);
  });
  it('shows a loss without spoiling anything', () => {
    const text = shareText({ number: 9, outcome: { won: false, moves: 3, best: 6 }, beat: 12, streak: 0, url });
    expect(text).toBe('ConvertChess Daily #9\nThe king had plot armor: the win slipped\n×××\nBeat 12% of players\nconvertchess.com/daily');
    expect(squaresOf({ won: false, moves: 3, best: 6 })).toEqual(['miss', 'miss', 'miss']);
  });
  it('contains no emoji at all', () => {
    const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
    for (const outcome of [{ won: true, moves: 5, best: 5 }, { won: true, moves: 8, best: 5 }, { won: false, moves: 4, best: 5 }]) {
      expect(shareText({ number: 5, outcome, beat: 50, streak: 7, url })).not.toMatch(emoji);
    }
  });
});
