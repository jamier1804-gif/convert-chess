import { describe, expect, it } from 'vitest';
import { capRating, difficultyOf, fitRating, nextTestSlot, rateTest, ratingPrior, testableTiers, RATING_MAX } from './rating';

const prior = ratingPrior(null);

describe('rating model', () => {
  it('rates a player who solves everything up to 1400 and nothing above it near 1400', () => {
    const graded = [
      ...['queen-mate', 'rook-mate', 'square', 'opposition', 'kp-draws', 'pawn-play'].map((skillId) => ({ skillId, passed: true })),
      ...['lucena', 'philidor', 'rook-activity', 'corresponding-squares'].map((skillId) => ({ skillId, passed: false })),
    ];
    const { rating } = rateTest(graded, prior);
    expect(rating).toBeGreaterThanOrEqual(1300);
    expect(rating).toBeLessThanOrEqual(1500);
  });

  it('never claims more than 200 above the hardest position solved', () => {
    const results = Array.from({ length: 10 }, () => ({ difficulty: difficultyOf(1000), passed: true, weight: 1 }));
    const fit = fitRating(results, prior);
    expect(capRating(fit.rating, results)).toBeLessThanOrEqual(1100);
  });

  it('sits at the bottom of the ladder when nothing is solved', () => {
    const { rating } = rateTest(['queen-mate', 'rook-mate', 'ladder-mates'].map((skillId) => ({ skillId, passed: false })), prior);
    expect(rating).toBe(800);
  });

  it('gets more certain with more results', () => {
    const few = fitRating([{ difficulty: 1100, passed: true, weight: 1 }], prior);
    const many = fitRating(Array.from({ length: 10 }, (_, i) => ({ difficulty: 1100, passed: i % 2 === 0, weight: 1 })), prior);
    expect(many.sd).toBeLessThan(few.sd);
  });
});

describe('adaptive test', () => {
  it('asks the tier nearest the current rating', () => {
    expect(nextTestSlot(900, [], () => 0).tier).toBe(1000);
    expect(nextTestSlot(1500, [], () => 0).tier).toBe(1600);
    expect(nextTestSlot(2400, [], () => 0).tier).toBe(testableTiers().at(-1)!.id);
  });

  it('picks a technique not yet used in this test', () => {
    const first = nextTestSlot(900, [], () => 0);
    const second = nextTestSlot(900, [first.skillId], () => 0);
    expect(second.skillId).not.toBe(first.skillId);
    expect(second.tier).toBe(1000);
  });
});

describe('the top of the scale', () => {
  it('is what solving the hardest tested tier can show, so it is reachable', () => {
    expect(RATING_MAX).toBe(1900);
    const allSolved = Array.from({ length: 10 }, () => ({ skillId: 'corresponding-squares', passed: true }));
    expect(rateTest(allSolved, ratingPrior(2400)).rating).toBe(RATING_MAX);
  });
});
