import { describe, expect, it } from 'vitest';
import { REVIEW_PACK_SIZE, reviewPackBox } from './spacedRepetition';

describe('review packs', () => {
  it('contain a small, finite set of drills', () => {
    expect(REVIEW_PACK_SIZE).toBe(4);
  });

  it('advance once after a strong pack and reset once after a weak pack', () => {
    expect(reviewPackBox(1, 3, 4)).toBe(2);
    expect(reviewPackBox(3, 2, 4)).toBe(0);
    expect(reviewPackBox(5, 4, 4)).toBe(5);
  });
});
