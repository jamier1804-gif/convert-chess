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
