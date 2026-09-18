const ALLOWED_CHECKOUT_RETURNS = new Set(['/plan', '/profile']);

/** Keep Lemon Squeezy redirects on known first-party product surfaces. */
export function normalizeCheckoutReturn(value: unknown): '/plan' | '/profile' {
  return typeof value === 'string' && ALLOWED_CHECKOUT_RETURNS.has(value)
    ? value as '/plan' | '/profile'
    : '/profile';
}

export function checkoutSuccessPath(value: unknown): string {
  return `${normalizeCheckoutReturn(value)}?welcome=premium`;
}
