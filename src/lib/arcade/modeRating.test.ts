import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_POINTS, PROVISIONAL_RUNS, expectedScore, levelDifficulty, levelForRating, mergeModeRatings, ratingOf, recordMaiaGame, recordRatedRun, runDelta, seedRating, type ModeRatings } from './modeRating';

const fakeStorage = (): Storage => {
  const data = new Map<string, string>();
  return { get length() { return data.size; }, clear: () => data.clear(), getItem: (k) => data.get(k) ?? null, key: (i) => [...data.keys()][i] ?? null, removeItem: (k) => { data.delete(k); }, setItem: (k, v) => { data.set(k, String(v)); } };
};
beforeEach(() => { vi.stubGlobal('localStorage', fakeStorage()); });

describe('expectations', () => {
  it('expects a coin flip against an equal level, and more against an easier one', () => {
    expect(expectedScore(1200, 1200)).toBeCloseTo(0.5);
    expect(expectedScore(1400, 1000)).toBeGreaterThan(0.85);
    expect(expectedScore(1000, 1400)).toBeLessThan(0.15);
  });
  it('grades a level as the middle of its band', () => {
    expect(levelDifficulty(1000)).toBe(1100);
    expect(levelDifficulty(1400)).toBe(1500);
    expect(levelDifficulty(2000)).toBe(2150);
  });
});

describe('which level a run is dealt from', () => {
  it('follows the rating', () => {
    expect(levelForRating(800, true)).toBe(1000);
    expect(levelForRating(1000, true)).toBe(1000);
    expect(levelForRating(1290, true)).toBe(1200);
    expect(levelForRating(1399, true)).toBe(1200);
    expect(levelForRating(1700, true)).toBe(1600);
    expect(levelForRating(2600, true)).toBe(2000);
  });
  it('keeps a free player at or below 1400, and does not mind Premium', () => {
    expect(levelForRating(1900, false)).toBe(1400);
    expect(levelForRating(1900, true)).toBe(1800);
  });
});

describe('a run moves the rating', () => {
  it('raises it for a clean run at its level, and drops it for a poor one', () => {
    expect(runDelta(1100, 1100, 5, 5, false)).toBeGreaterThan(0);
    expect(runDelta(1100, 1100, 0, 5, false)).toBeLessThan(0);
    expect(runDelta(1100, 1100, 2.5, 5, false)).toBe(0);
  });
  it('rewards a run against harder positions more, and punishes a miss on easy ones more', () => {
    expect(runDelta(1000, 1500, 4, 5, false)).toBeGreaterThan(runDelta(1000, 1000, 4, 5, false));
    expect(runDelta(1500, 1000, 3, 5, false)).toBeLessThan(runDelta(1500, 1500, 3, 5, false));
  });
  it('moves faster at first', () => {
    expect(Math.abs(runDelta(1000, 1100, 5, 5, true))).toBeGreaterThan(Math.abs(runDelta(1000, 1100, 5, 5, false)));
  });
});

describe('recording runs', () => {
  const at = (n: number) => new Date(Date.UTC(2026, 10, 1, 0, n));
  it('starts from the seed, saves each run, and reports the change', () => {
    const first = recordRatedRun('safe-or-blunder', 1000, 5, 5, 1100, {}, at(1));
    expect(first.before).toBe(1100);
    expect(first.after).toBeGreaterThan(1100);
    expect(first.provisional).toBe(true);
    expect(first.runs).toBe(1);
    const saved = JSON.parse(localStorage.getItem('arcade-ratings')!) as ModeRatings;
    expect(saved['safe-or-blunder']!.points).toHaveLength(1);
    expect(ratingOf(saved, 'safe-or-blunder')).toBe(first.after);
    const second = recordRatedRun('safe-or-blunder', 1000, 0, 5, 1100, saved, at(2));
    expect(second.before).toBe(first.after);
    expect(second.after).toBeLessThan(second.before);
    expect(second.runs).toBe(2);
  });
  it('keeps each mode on its own', () => {
    recordRatedRun('convert-it', 1000, 3, 3, 1000, {}, at(1));
    const saved = JSON.parse(localStorage.getItem('arcade-ratings')!) as ModeRatings;
    expect(ratingOf(saved, 'hold-the-draw')).toBe(1200);
    expect(saved['convert-it']).toBeTruthy();
  });
  it('settles after the provisional runs', () => {
    let ratings: ModeRatings = {};
    for (let i = 0; i < PROVISIONAL_RUNS; i++) {
      recordRatedRun('countdown', 1000, 5, 10, 1000, ratings, at(i));
      ratings = JSON.parse(localStorage.getItem('arcade-ratings')!);
    }
    expect(recordRatedRun('countdown', 1000, 5, 10, 1000, ratings, at(99)).provisional).toBe(false);
  });
  it('never keeps more than the newest points', () => {
    let ratings: ModeRatings = {};
    for (let i = 0; i < MAX_POINTS + 20; i++) {
      recordRatedRun('hold-the-draw', 1200, i % 2 ? 3 : 0, 3, 1200, ratings, at(i));
      ratings = JSON.parse(localStorage.getItem('arcade-ratings')!);
    }
    expect(ratings['hold-the-draw']!.points).toHaveLength(MAX_POINTS);
  });
  it('rates a game against Maia by her level: a win over a stronger Maia is worth more', () => {
    const strong = recordMaiaGame(1800, 1, 1200, {}, at(1));
    const weak = recordMaiaGame(800, 1, 1200, {}, at(2));
    expect(strong.change).toBeGreaterThan(weak.change);
    expect(recordMaiaGame(1200, 0, 1200, {}, at(3)).change).toBeLessThan(0);
    expect(recordMaiaGame(1200, 0.5, 1200, {}, at(4)).change).toBe(0);
  });
});

describe('starting rating', () => {
  it('begins near the rating test, within reason', () => {
    expect(seedRating(null)).toBe(1200);
    expect(seedRating(1350)).toBe(1350);
    expect(seedRating(400)).toBe(600);
    expect(seedRating(2400)).toBe(2000);
  });
});

describe('joining two devices', () => {
  const p = (t: number, r: number) => ({ t: new Date(Date.UTC(2026, 10, 1, 0, t)).toISOString(), r, d: 5 });
  it('keeps every point once, oldest first, and the rating is the latest', () => {
    const phone: ModeRatings = { 'convert-it': { points: [p(1, 1010), p(3, 1030)] } };
    const laptop: ModeRatings = { 'convert-it': { points: [p(1, 1010), p(2, 1020)] }, countdown: { points: [p(5, 990)] } };
    const merged = mergeModeRatings(phone, laptop);
    expect(merged['convert-it']!.points.map((x) => x.r)).toEqual([1010, 1020, 1030]);
    expect(ratingOf(merged, 'convert-it')).toBe(1030);
    expect(ratingOf(merged, 'countdown')).toBe(990);
  });
  it('copes with nothing, and with junk', () => {
    expect(mergeModeRatings(null, undefined)).toEqual({});
    expect(mergeModeRatings({ 'convert-it': { points: [{ t: 5, r: 'x', d: 1 } as never] } }, null)).toEqual({});
  });
});
