import { describe, expect, it } from 'vitest';
import { backIn, dayKey, doneThisWeek, doneToday, emptyDaily, finishDay, liveStreak, nextBox, pickDaily, readDaily, weekStart } from './daily';

const pool = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
const T = '2026-11-11';

describe('the daily plan', () => {
  it('brings back what is due, least learned first, then new positions, and skips ones not due yet', () => {
    const s = { ...emptyDaily(), boxes: { a: { b: 2, due: '2026-11-20' }, b: { b: 3, due: T }, c: { b: 0, due: '2026-11-10' } } };
    expect(pickDaily(pool, s, 4, T).map((p) => p.id)).toEqual(['c', 'b', 'd']);
  });

  it('serves the soonest due once nothing is due or new', () => {
    const s = { ...emptyDaily(), boxes: { a: { b: 2, due: '2026-11-20' }, b: { b: 1, due: '2026-11-13' }, c: { b: 1, due: '2026-11-14' }, d: { b: 4, due: '2026-12-30' } } };
    expect(pickDaily(pool, s, 2, T).map((p) => p.id)).toEqual(['b', 'c']);
  });

  it('spaces a position out each time it is found first try, and starts it over when missed', () => {
    let box = nextBox(undefined, true, T);
    expect(box).toEqual({ b: 1, due: '2026-11-14' });
    box = nextBox(box, true, T);
    expect(box).toEqual({ b: 2, due: '2026-11-18' });
    expect(nextBox(box, false, T)).toEqual({ b: 0, due: '2026-11-12' });
    expect(nextBox({ b: 5, due: T }, true, T).b).toBe(5);
  });

  it('records each answer', () => {
    const s = finishDay({ ...emptyDaily(), boxes: { b: { b: 0, due: T } } }, { a: true, b: true, c: false }, T);
    expect(s.boxes).toEqual({ a: { b: 1, due: '2026-11-14' }, b: { b: 1, due: '2026-11-14' }, c: { b: 0, due: '2026-11-12' } });
  });

  it('reads a plan saved before the schedule', () => {
    const s = readDaily({ solved: ['a'], missed: ['c'], lastDay: '2026-11-10', streak: 3 }, T);
    expect(s.boxes).toEqual({ a: { b: 1, due: '2026-11-14' }, c: { b: 0, due: T } });
    expect(s.streak).toBe(3);
    expect(readDaily(null, T)).toEqual(emptyDaily());
  });

  it('counts days in a row, and lets the streak lapse', () => {
    let s = finishDay(emptyDaily(), {}, '2026-11-11');
    expect(s.streak).toBe(1);
    s = finishDay(s, {}, '2026-11-11');
    expect(s.streak).toBe(1);
    s = finishDay(s, {}, '2026-11-12');
    expect(s.streak).toBe(2);
    expect(liveStreak(s, '2026-11-13')).toBe(2);
    expect(liveStreak(s, '2026-11-14')).toBe(0);
    expect(finishDay(s, {}, '2026-11-20').streak).toBe(1);
    expect(doneToday(s, '2026-11-12')).toBe(true);
    expect(doneToday(s, '2026-11-13')).toBe(false);
  });

  it('says when a position comes back', () => {
    expect(backIn({ b: 0, due: '2026-11-12' }, T)).toBe('tomorrow');
    expect(backIn({ b: 2, due: '2026-11-18' }, T)).toBe('in 7 days');
    expect(backIn({ b: 4, due: '2026-12-16' }, T)).toBe('in 5 weeks');
  });

  it('writes a local day', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('the week', () => {
  it('starts on Monday', () => {
    expect(weekStart('2026-11-11')).toBe('2026-11-09');
    expect(weekStart('2026-11-09')).toBe('2026-11-09');
    expect(weekStart('2026-11-15')).toBe('2026-11-09');
  });
  it('counts a plan finished since Monday as this week\'s', () => {
    expect(doneThisWeek({ ...emptyDaily(), lastDay: '2026-11-09' }, '2026-11-11')).toBe(true);
    expect(doneThisWeek({ ...emptyDaily(), lastDay: '2026-11-08' }, '2026-11-11')).toBe(false);
    expect(doneThisWeek(emptyDaily(), '2026-11-11')).toBe(false);
  });
});
