import { describe, expect, it } from 'vitest';
import { buildCommunityStats, COMMUNITY_MIN_TESTS, percentileBeaten, versusAverage } from './community';

const spread = (count: number, rating: number) => Array.from({ length: count }, () => rating);

describe('community stats', () => {
  it('returns null until there are enough tests to mean something', () => {
    expect(buildCommunityStats(spread(COMMUNITY_MIN_TESTS - 1, 1200))).toBeNull();
    expect(buildCommunityStats(spread(COMMUNITY_MIN_TESTS, 1200))).not.toBeNull();
  });

  it('averages the ratings and ignores junk values', () => {
    const stats = buildCommunityStats([...spread(50, 1000), ...spread(50, 1400), Number.NaN, 0, -5])!;
    expect(stats.tests).toBe(100);
    expect(stats.average).toBe(1200);
  });

  it('buckets ratings into 50-point bands', () => {
    const stats = buildCommunityStats([...spread(30, 1010), ...spread(30, 1049), ...spread(30, 1050)])!;
    expect(stats.histogram).toEqual({ '1000': 60, '1050': 30 });
  });

  it('gives a rating the share it beats, counting its own band as half', () => {
    const stats = buildCommunityStats([...spread(50, 1000), ...spread(50, 1500)])!;
    expect(percentileBeaten(1700, stats)).toBe(99); // beats everyone, capped
    expect(percentileBeaten(1500, stats)).toBe(75); // all of the lower half + half the tie
    expect(percentileBeaten(1000, stats)).toBe(25);
    expect(percentileBeaten(800, stats)).toBe(1); // beats no one, floored
  });

  it('compares a rating with the average', () => {
    const stats = buildCommunityStats([...spread(50, 1000), ...spread(50, 1400)])!;
    expect(versusAverage(1350, stats)).toEqual({ diff: 150, beats: true });
    expect(versusAverage(1100, stats)).toEqual({ diff: -100, beats: false });
  });
});
