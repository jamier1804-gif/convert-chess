// The app's top-level destinations, in the order the sidebar and tab bar show them.
import type { IconKey } from '$lib/components/redesign/ShellIcon.svelte';

export interface NavItem {
  id: 'learn' | 'practice' | 'review' | 'games' | 'leagues' | 'progress'; label: string; href: string; icon: IconKey; prefixes: string[];
  /** The phone tab bar's label, where the full one does not fit. */
  short?: string;
}

export const NAV: NavItem[] = [
  { id: 'learn', label: 'Learn', href: '/', icon: 'learn', prefixes: ['/learn'] },
  { id: 'practice', label: 'Practice', href: '/practice', icon: 'practice', prefixes: ['/practice'] },
  { id: 'review', label: 'Coach report', short: 'Report', href: '/review', icon: 'report', prefixes: ['/review'] },
  { id: 'games', label: 'Game review', short: 'Games', href: '/games', icon: 'board', prefixes: ['/games'] },
  // Leagues is a design-only page with no data behind it, so it is left out of
  // the navigation until it is built. The route still exists (see leagues/+page.svelte).
  { id: 'progress', label: 'Progress', href: '/progress', icon: 'progress', prefixes: ['/progress'] },
];

export function activeNav(path: string): NavItem['id'] | null {
  if (path === '/') return 'learn';
  return NAV.find((item) => item.prefixes.some((p) => path === p || path.startsWith(`${p}/`)))?.id ?? null;
}

/** Top-bar title for pages that live in the shell but are not a sidebar destination. */
export function sectionLabel(path: string): string {
  const nav = NAV.find((item) => item.id === activeNav(path));
  if (nav) return nav.label;
  if (path.startsWith('/account')) return 'Account';
  if (path.startsWith('/profile')) return 'Profile';
  return '';
}
