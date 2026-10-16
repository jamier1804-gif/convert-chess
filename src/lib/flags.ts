// Feature flags shared by server and browser. Values are read from the
// environment on the server (src/lib/server/flags.ts) and handed to pages
// through the root layout, so they can change on Render without a rebuild.

export interface SiteFlags {
  /** Endgame levels (/levels, practice play-outs). Default on. */
  levels: boolean;
  /** Username scan + shareable report. Default off; code and data are kept. */
  report: boolean;
}

export const DEFAULT_FLAGS: SiteFlags = { levels: true, report: false };

/** "1/true/yes/on" → true, "0/false/no/off" → false, anything else → fallback. */
export function parseFlag(value: string | undefined | null, fallback: boolean): boolean {
  const normalised = (value ?? '').trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalised)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalised)) return false;
  return fallback;
}

/** Paths that belong to the username scan / report and 404 while it is off. */
export function isReportPath(pathname: string): boolean {
  return pathname === '/report' || pathname.startsWith('/report/') || pathname === '/api/public-scan';
}

/** Paths that belong to the levels feature and 404 while it is off. */
export function isLevelsPath(pathname: string): boolean {
  return (
    pathname === '/levels' ||
    pathname.startsWith('/levels/') ||
    pathname.startsWith('/api/practice/') ||
    /^\/courses\/[^/]+\/[^/]+\/practise\/?$/.test(pathname)
  );
}
