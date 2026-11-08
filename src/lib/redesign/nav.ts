// The app's top-level destinations, in the order the sidebar and tab bar show them.
import type { IconKey } from '$lib/components/redesign/ShellIcon.svelte';

export interface NavItem { id: 'learn' | 'practice' | 'review' | 'test' | 'leagues' | 'progress'; label: string; href: string; icon: IconKey; prefixes: string[] }

export const NAV: NavItem[] = [
  { id: 'learn', label: 'Learn', href: '/', icon: 'learn', prefixes: ['/learn'] },
  { id: 'practice', label: 'Practice', href: '/practice', icon: 'practice', prefixes: ['/practice'] },
  { id: 'review', label: 'Review your games', href: '/review', icon: 'search', prefixes: ['/review'] },
  { id: 'test', label: 'Endgame level', href: '/rating-test', icon: 'test', prefixes: ['/rating-test'] },
  { id: 'leagues', label: 'Leagues', href: '/leagues', icon: 'trophy', prefixes: ['/leagues', '/leaderboard'] },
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
