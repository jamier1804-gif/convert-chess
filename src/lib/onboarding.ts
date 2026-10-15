export const ONBOARDING_STORAGE_KEY = 'cc_onboarding_v1';

export type RatingBand = 'under_1000' | '1000_1399' | '1400_1799' | '1800_2199' | '2200_plus' | 'unknown';
export type TrainingFocus = 'pawn' | 'rook' | 'minor' | 'queen' | 'converting' | 'holding' | 'unknown';

export interface OnboardingDraft {
  version: 1;
  ratingBand: RatingBand | null;
  focuses: TrainingFocus[];
  platform: 'lichess' | 'chesscom' | null;
  username: string;
  connectionSkipped: boolean;
  step: number;
}

export const EMPTY_ONBOARDING_DRAFT: OnboardingDraft = {
  version: 1,
  ratingBand: null,
  focuses: [],
  platform: null,
  username: '',
  connectionSkipped: false,
  step: 1,
};

const RATINGS = new Set<RatingBand>(['under_1000', '1000_1399', '1400_1799', '1800_2199', '2200_plus', 'unknown']);
const FOCUSES = new Set<TrainingFocus>(['pawn', 'rook', 'minor', 'queen', 'converting', 'holding', 'unknown']);

export function parseOnboardingDraft(value: string | null): OnboardingDraft {
  try {
    const raw = value ? JSON.parse(value) : null;
    if (!raw || raw.version !== 1) return { ...EMPTY_ONBOARDING_DRAFT };
    const focuses = Array.isArray(raw.focuses) ? raw.focuses.filter((v: unknown): v is TrainingFocus => FOCUSES.has(v as TrainingFocus)) : [];
    return {
      version: 1,
      ratingBand: RATINGS.has(raw.ratingBand) ? raw.ratingBand : null,
      focuses: focuses.includes('unknown') ? ['unknown'] : focuses,
      platform: raw.platform === 'lichess' || raw.platform === 'chesscom' ? raw.platform : null,
      username: typeof raw.username === 'string' ? raw.username.slice(0, 64) : '',
      connectionSkipped: raw.connectionSkipped === true,
      step: Number.isInteger(raw.step) ? Math.max(1, Math.min(4, raw.step)) : 1,
    };
  } catch {
    return { ...EMPTY_ONBOARDING_DRAFT };
  }
}

export function recommendedStart(focuses: TrainingFocus[]): { title: string; body: string; href: string; mode: string } {
  const first = focuses[0] ?? 'unknown';
  if (first === 'converting') return { title: 'Convert winning positions', body: 'Practise finishing an advantage against an engine that fights back.', href: '/convert-it', mode: 'convert-it' };
  if (first === 'holding') return { title: 'Hold difficult draws', body: 'Learn to find the moves that keep a tough endgame alive.', href: '/hold-the-draw', mode: 'hold-the-draw' };
  if (first === 'rook') return { title: 'Start with rook endings', body: 'Learn the essential rook-ending technique, then test it under pressure.', href: '/courses/rook-endgames', mode: 'countdown' };
  if (first === 'pawn') return { title: 'Start with pawn endings', body: 'Build the opposition and promotion-race foundations first.', href: '/courses/pawn-endgame-fundamentals', mode: 'countdown' };
  if (first === 'queen') return { title: 'Start with queen endings', body: 'Train checks, king safety and clean conversion.', href: '/convert-it', mode: 'convert-it' };
  if (first === 'minor') return { title: 'Start with piece endings', body: 'Train the calculation habits that decide bishop and knight endings.', href: '/endgame-rush/mixed?time=120', mode: 'countdown' };
  return { title: 'Start with a quick check-up', body: 'Find the endgame decisions that need the most work.', href: '/safe-or-blunder?onboarding=1', mode: 'safe-or-blunder' };
}
