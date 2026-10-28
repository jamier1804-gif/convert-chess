import { describe, expect, it } from 'vitest';
import { shareResultText } from './resultShare';

describe('shareable rating result', () => {
  it('shares the estimated endgame Elo without comparing it to another rating', () => {
    expect(shareResultText({ rating: 1340, solved: 4, total: 10 }))
      .toBe('My estimated endgame Elo is 1340. Can you beat it?');
  });
});
