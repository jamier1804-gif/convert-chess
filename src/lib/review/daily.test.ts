import { describe, expect, it } from 'vitest';
import { dayKey, doneToday, emptyDaily, finishDay, liveStreak, pickDaily } from './daily';

const pool = ['a', 'b', 'c', 'd'].map((id) => ({ id }));

describe('the daily plan', () => {
  it('brings missed positions back first, and skips ones already found', () => {
    const s = { ...emptyDaily(), solved: ['a'], missed: ['c'] };
    expect(pickDaily(pool, s, 3).map((p) => p.id)).toEqual(['c', 'b', 'd']);
  });

  it('starts over once every position has been found', () => {
    const s = { ...emptyDaily(), solved: ['a', 'b', 'c', 'd'] };
    expect(pickDaily(pool, s, 2).map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('records what was found and missed', () => {
    const s = finishDay({ ...emptyDaily(), missed: ['b'] }, { a: true, b: true, c: false }, '2026-11-11');
    expect(s.solved.sort()).toEqual(['a', 'b']);
    expect(s.missed).toEqual(['c']);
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

  it('writes a local day', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
