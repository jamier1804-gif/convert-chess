// Pure logic for which state the "Scan your games" card shows on the
// profile page. Premium keeps the existing GameScanCard flow; Free accounts
// are steered through the one-sample flow (see myGames/client.ts) instead
// of the locked pitch that gameScanAccess.ts still drives elsewhere.

export type ProfileScanState =
  | 'loading'
  | 'guest'
  | 'free-get-sample'
  | 'free-has-sample'
  | 'free-used'
  | 'premium';

export interface ProfileScanStateInput {
  /** True until Supabase has resolved whether anyone is signed in. */
  authLoading: boolean;
  /** Whether a user is currently signed in (ignored while authLoading). */
  signedIn: boolean;
  /** True once tierState has loaded for the signed-in user. */
  tierLoaded: boolean;
  /** Derived from $isPremium — only meaningful once signedIn && tierLoaded. */
  isPremium: boolean;
  /** True once fetchMyGamesState() has resolved for this user. Irrelevant for Premium. */
  myGamesLoaded: boolean;
  /** From MyGamesState.canScan — Free accounts until the one sample is claimed. */
  canScan: boolean;
  /** Whether games.positions[0] exists (the sample to show/play). */
  hasSample: boolean;
}

export function profileScanState({
  authLoading,
  signedIn,
  tierLoaded,
  isPremium,
  myGamesLoaded,
  canScan,
  hasSample,
}: ProfileScanStateInput): ProfileScanState {
  if (authLoading) return 'loading';
  if (!signedIn) return 'guest';
  if (!tierLoaded) return 'loading';
  if (isPremium) return 'premium';
  if (!myGamesLoaded) return 'loading';
  if (hasSample) return 'free-has-sample';
  return canScan ? 'free-get-sample' : 'free-used';
}
