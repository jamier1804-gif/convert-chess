// What onboarding needs to remember across a sign-in redirect: the game
// account a player arrived with from a public scan, so the scan can be
// saved to their new account. Their rating and starting level live in the
// journey profile ($lib/journey/profileStore).
export const ONBOARDING_STORAGE_KEY = 'cc_onboarding_v2';

export interface OnboardingDraft {
  version: 2;
  platform: 'lichess' | 'chesscom' | null;
  username: string;
}

export const EMPTY_ONBOARDING_DRAFT: OnboardingDraft = { version: 2, platform: null, username: '' };

export function parseOnboardingDraft(value: string | null): OnboardingDraft {
  try {
    const raw = value ? JSON.parse(value) : null;
    if (!raw || raw.version !== 2) return { ...EMPTY_ONBOARDING_DRAFT };
    return {
      version: 2,
      platform: raw.platform === 'lichess' || raw.platform === 'chesscom' ? raw.platform : null,
      username: typeof raw.username === 'string' ? raw.username.slice(0, 64) : '',
    };
  } catch {
    return { ...EMPTY_ONBOARDING_DRAFT };
  }
}
