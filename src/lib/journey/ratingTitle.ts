/**
 * A joke title for an endgame Elo, shown with the rating test result in the
 * funny voice. Bands follow the course tiers (1000, 1200 … 2000+), lowest
 * rating first.
 */
const TITLES: readonly (readonly [number, string])[] = [
  [2000, 'Endgame Final Boss'],
  [1800, 'Rook Endgame Menace'],
  [1600, 'Lucena Landlord'],
  [1400, 'Opposition Enjoyer'],
  [1200, 'Pawn Push Apprentice'],
  [1000, 'King Shuffler'],
];

export function ratingTitle(rating: number): string {
  return TITLES.find(([floor]) => rating >= floor)?.[1] ?? 'Promotion Pending';
}
