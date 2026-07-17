// Maps an XP level into one of 7 visual tiers, used everywhere a level
// badge appears (profile, leaderboard, future share cards). Centralised
// here so the tier-band edges live in exactly one place — change the
// thresholds and every UI updates together.

export type BadgeTier = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function badgeTier(level: number): BadgeTier {
  if (level >= 100) return 7;   // Champion (rainbow)
  if (level >= 81)  return 6;   // Ruby
  if (level >= 61)  return 5;   // Sapphire
  if (level >= 41)  return 4;   // Emerald
  if (level >= 26)  return 3;   // Gold
  if (level >= 11)  return 2;   // Silver
  return 1;                      // Bronze
}
