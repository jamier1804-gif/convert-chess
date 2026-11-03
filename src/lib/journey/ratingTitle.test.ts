import { describe, expect, it } from 'vitest';
import { ratingTitle } from './ratingTitle';

describe('ratingTitle', () => {
  it('maps each tier band to its title', () => {
    expect(ratingTitle(600)).toBe('Promotion Pending');
    expect(ratingTitle(999)).toBe('Promotion Pending');
    expect(ratingTitle(1000)).toBe('King Shuffler');
    expect(ratingTitle(1399)).toBe('Pawn Push Apprentice');
    expect(ratingTitle(1400)).toBe('Opposition Enjoyer');
    expect(ratingTitle(1650)).toBe('Lucena Landlord');
    expect(ratingTitle(1999)).toBe('Rook Endgame Menace');
    expect(ratingTitle(2150)).toBe('Endgame Final Boss');
  });
});
