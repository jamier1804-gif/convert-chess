import { asEndgameCategory, type EndgameCategory } from '$lib/endgame/categories';

export type FocusMode = 'safe-or-blunder' | 'endgame-rush' | 'convert-it' | 'hold-the-draw' | 'mate-rush';

const FOCUS_MODES: { id: FocusMode; href: string }[] = [
  { id: 'safe-or-blunder', href: '/safe-or-blunder' },
  { id: 'endgame-rush', href: '/endgame-rush/mixed' },
  { id: 'convert-it', href: '/convert-it' },
  { id: 'hold-the-draw', href: '/hold-the-draw' },
  { id: 'mate-rush', href: '/mate-rush' },
];

export function focusCategoryFromUrl(url: URL): EndgameCategory | null {
  return asEndgameCategory(url.searchParams.get('focus'));
}

export function focusModeHref(category: EndgameCategory, mode: FocusMode = 'safe-or-blunder'): string {
  const item = FOCUS_MODES.find((candidate) => candidate.id === mode) ?? FOCUS_MODES[0];
  return `${item.href}?focus=${encodeURIComponent(category)}`;
}

/** The five real practice modes form a loop; every mode keeps its full UI. */
export function nextFocusModeHref(category: EndgameCategory, current: FocusMode): string {
  const index = FOCUS_MODES.findIndex((mode) => mode.id === current);
  return focusModeHref(category, FOCUS_MODES[(index + 1 + FOCUS_MODES.length) % FOCUS_MODES.length].id);
}
