// Pure gating logic for the "scan your own games" card (profile page).
// Kept separate from the component so it's trivially unit-testable and so
// the component only has to read one derived value instead of juggling
// auth-loading / tier-loading / sign-in state itself.
//
// Reuses the existing tier resolution ($lib/stores/tier.ts, which itself
// builds on $lib/tierLogic.ts) — this module does not re-decide what
// "Premium" means, only what to show while that answer is still loading.

export type GameScanAccess = 'loading' | 'locked' | 'open';

export interface GameScanAccessInput {
  /** True until Supabase has resolved whether anyone is signed in. */
  authLoading: boolean;
  /** Whether a user is currently signed in (ignored while authLoading). */
  signedIn: boolean;
  /** True once tierState has loaded for the signed-in user. */
  tierLoaded: boolean;
  /** Derived from $isPremium — only meaningful once signedIn && tierLoaded. */
  isPremium: boolean;
}

// Guests and non-Premium users are shown the same locked card, so there's
// no separate 'guest' state — 'locked' covers both. Render nothing (or a
// neutral placeholder) for 'loading' rather than flashing the locked card
// at a Premium user whose tier hasn't loaded yet.
export function gameScanAccess({ authLoading, signedIn, tierLoaded, isPremium }: GameScanAccessInput): GameScanAccess {
  if (authLoading) return 'loading';
  if (!signedIn) return 'locked';
  if (!tierLoaded) return 'loading';
  return isPremium ? 'open' : 'locked';
}
