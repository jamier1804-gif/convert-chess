import type { EndgameCategory } from '$lib/endgame/categories';

export interface TrainingLink { label: string; href: string }

export const TRAINING_BY_CATEGORY: Record<EndgameCategory, TrainingLink[]> = {
  rook: [
    { label: 'Lucena lesson', href: '/courses/rook-endgames/rook-lucena-1/learn' },
    { label: 'Convert It rounds', href: '/convert-it' },
  ],
  pawn: [
    { label: 'Pawn endgame fundamentals', href: '/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn' },
    { label: 'Convert It rounds', href: '/convert-it' },
  ],
  queen: [
    { label: 'Queen vs pawn lesson', href: '/courses/queen-vs-pawn-endgames/queen-pawn-1/learn' },
    { label: 'Convert It rounds', href: '/convert-it' },
  ],
  minor: [{ label: 'Endgame Puzzle Rush', href: '/endgame-rush/mixed?time=120' }],
  other: [{ label: 'Convert It rounds', href: '/convert-it' }],
};
