// Where an opponent is from, as the two sites report it, and how it is shown.
//
//   Chess.com: GET /pub/player/{user} has `country`, a URL ending in the ISO
//     code ("…/pub/country/CZ"). Every account has one; "XX" means International.
//   Lichess: POST /api/users (up to 300 ids) has `profile.flag` for players who
//     chose to set one. Plenty don't, and the flag can also be a non-country
//     picture such as a pirate flag, which is dropped.

const CODE = /^[A-Z]{2}$/;
/** Codes the sites use for "no real country". */
const NOT_A_COUNTRY = new Set(['XX', 'ZZ']);

// Region names, with no fallback: a code the standard does not know gets no name
// at all, which is how Chess.com's own pseudo-regions ("XC" and the like) are told
// apart from places that have a flag and a name.
const regions = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' }) : null;
function isKnownRegion(code: string): boolean {
  try { return regions ? regions.of(code) !== undefined : true; } catch { return false; }
}

/** An ISO 3166-1 alpha-2 code that stands for somewhere real, uppercased; null otherwise. */
export function countryCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  return CODE.test(code) && !NOT_A_COUNTRY.has(code) && isKnownRegion(code) ? code : null;
}

/** The country in a Chess.com player profile. */
export function chesscomCountry(profile: unknown): string | null {
  const url = (profile as { country?: unknown } | null)?.country;
  return typeof url === 'string' ? countryCode(url.split('/').pop()) : null;
}

/** The country in a Lichess user's profile flag, if they set one. */
export function lichessFlag(user: unknown): string | null {
  return countryCode((user as { profile?: { flag?: unknown } } | null)?.profile?.flag);
}

const names = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;

/** "Czechia", "United States". Falls back to the code. */
export function countryName(code: string): string {
  try { return names?.of(code) ?? code; } catch { return code; }
}

/** Hosted flag image (see static/flags). */
export const flagUrl = (code: string) => `/flags/${code.toLowerCase()}.svg`;

/** Usernames the lookups accept; anything else (an anonymous or AI opponent) is skipped. */
export const LOOKUP_NAME = /^[a-z0-9_-]{2,30}$/;
