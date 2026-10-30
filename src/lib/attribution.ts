export const ATTRIBUTION_KEYS = ['aff', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

export type AttributionKey = typeof ATTRIBUTION_KEYS[number];
export type CheckoutAttribution = Partial<Record<AttributionKey, string>>;

function clean(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 128) return null;
  return /^[a-z0-9][a-z0-9._~+-]{0,127}$/.test(normalized) ? normalized : null;
}

export function sanitizeAttribution(value: unknown): CheckoutAttribution {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const result: CheckoutAttribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const cleaned = clean(input[key]);
    if (cleaned) result[key] = cleaned;
  }
  return result;
}

export function attributionFromSearch(search: string): CheckoutAttribution {
  const params = new URLSearchParams(search);
  return sanitizeAttribution(Object.fromEntries(ATTRIBUTION_KEYS.map((key) => [key, params.get(key)])));
}

export function mergeAttribution(...items: CheckoutAttribution[]): CheckoutAttribution {
  return sanitizeAttribution(Object.assign({}, ...items));
}

export function addAttribution(params: URLSearchParams, attribution: CheckoutAttribution): void {
  for (const key of ATTRIBUTION_KEYS) {
    const value = attribution[key];
    if (value) params.set(key, value);
  }
}

// Google Ads appends these on landing: kw = the keyword that matched, mt =
// its match type (e.g. 'e', 'p', 'b'). Free text, not a slug like the utm_*
// values above — a keyword is a real search term ("chess lessons"), so the
// strict ATTRIBUTION_KEYS validator (no spaces) would reject it outright.
export const KEYWORD_KEYS = ['kw', 'mt'] as const;
export type KeywordKey = typeof KEYWORD_KEYS[number];
export type LandingAttribution = CheckoutAttribution & Partial<Record<KeywordKey, string>>;

function cleanKeyword(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const normalized = value.trim().toLowerCase().replace(/[\x00-\x1f\x7f]/g, '').slice(0, 128);
  return normalized || null;
}

export function sanitizeLanding(value: unknown): LandingAttribution {
  const base = sanitizeAttribution(value);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const input = value as Record<string, unknown>;
  const result: LandingAttribution = { ...base };
  for (const key of KEYWORD_KEYS) {
    const cleaned = cleanKeyword(input[key]);
    if (cleaned) result[key] = cleaned;
  }
  return result;
}

export function landingAttributionFromSearch(search: string): LandingAttribution {
  const params = new URLSearchParams(search);
  const raw: Record<string, string | null> = {};
  for (const key of ATTRIBUTION_KEYS) raw[key] = params.get(key);
  for (const key of KEYWORD_KEYS) raw[key] = params.get(key);
  return sanitizeLanding(raw);
}

const LANDING_STORAGE_KEY = 'cc_landing_attribution';

/**
 * The attribution (utm_*, aff, kw, mt) this tab's session first landed with.
 * Captured once from the entry URL and cached in sessionStorage — unlike the
 * in-memory-only ENTRY (see $lib/entryUrl), this survives a hard reload,
 * such as the round trip through Google OAuth during sign-up, so a keyword
 * is never lost between landing and the sign_up/checkout_created events
 * that matter most for judging it. Anonymous: nothing here is sent anywhere
 * until an event fires, and it holds no visitor identifier.
 */
export function landingAttribution(): LandingAttribution {
  if (typeof window === 'undefined') return {};
  try {
    const stored = sessionStorage.getItem(LANDING_STORAGE_KEY);
    if (stored) return JSON.parse(stored) as LandingAttribution;
  } catch {
    /* optional browser storage */
  }
  const captured = landingAttributionFromSearch(location.search);
  try {
    sessionStorage.setItem(LANDING_STORAGE_KEY, JSON.stringify(captured));
  } catch {
    /* optional browser storage */
  }
  return captured;
}
