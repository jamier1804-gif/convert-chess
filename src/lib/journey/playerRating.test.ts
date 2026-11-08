import { describe, expect, it } from 'vitest';
import { HISTORY_POINTS, finishedTests, levelHistory, playerRating } from './playerRating';

const NOW = '2026-11-09T10:00:00.000Z';
const row = (score: number | null, over: Record<string, unknown> = {}) => ({ kind: 'rating', score, finished_at: NOW, ...over });

describe('player rating', () => {
  it('ignores unfinished tests, other session kinds and rows with no score', () => {
    expect(finishedTests([row(1200, { finished_at: null }), row(1300, { kind: 'exam' }), row(null)])).toEqual([]);
  });

  it('is one level whatever the tests drew from, so a stray subject on a row changes nothing', () => {
    const rating = playerRating([row(1200), row(1400, { subject: 'tactics' })]);
    expect(rating).toMatchObject({ tests: 2, lastAt: NOW });
    expect(rating.rating).toBe(1300);
  });

  it('is empty before any test', () => {
    expect(playerRating([])).toEqual({ rating: null, tests: 0, lastAt: null, history: [] });
  });

  it('comes with its history', () => {
    expect(playerRating([row(1400)]).history).toHaveLength(1);
  });
});

describe('levelHistory', () => {
  it('is capped, newest kept', () => {
    const many = Array.from({ length: HISTORY_POINTS + 10 }, (_, i) => ({ at: new Date(Date.UTC(2026, 0, 1 + i, 10)).toISOString(), rating: 1200 }));
    const points = levelHistory(many);
    expect(points).toHaveLength(HISTORY_POINTS);
    expect(points.at(-1)?.date).toBe(many.at(-1)!.at.slice(0, 10));
  });
});
