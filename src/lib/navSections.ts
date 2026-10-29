// The app's four destinations, and which routes belong to each. The
// header links and the mobile tab bar both read from here.

const PRACTICE_PREFIXES = ['/practice', '/mate-rush', '/endgame-rush', '/convert-it', '/safe-or-blunder', '/hold-the-draw'];

const startsWithAny = (path: string, prefixes: string[]) =>
  prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

export function isJourneyPath(path: string): boolean {
  return path === '/' || startsWithAny(path, ['/journey', '/levels', '/courses']);
}

export function isPracticePath(path: string): boolean {
  return path === '/arcade' || startsWithAny(path, PRACTICE_PREFIXES);
}

export function isDailyPath(path: string): boolean {
  return startsWithAny(path, ['/daily']);
}

export function isLeaderboardPath(path: string): boolean {
  return startsWithAny(path, ['/leaderboard']);
}

export function isProfilePath(path: string): boolean {
  return startsWithAny(path, ['/profile', '/account']);
}

/**
 * Pages that show the mobile tab bar: hubs and lists, never a board screen,
 * where the bar would cover the controls.
 */
export function showsTabBar(path: string): boolean {
  if (['/', '/arcade', '/journey', '/practice', '/profile', '/levels', '/leaderboard', '/account'].includes(path)) return true;
  return /^\/courses\/[^/]+$/.test(path) || /^\/profile\/stats\/[^/]+$/.test(path);
}
