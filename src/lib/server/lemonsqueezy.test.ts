import { describe, it, expect, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: {} }));

import { checkoutCustomData, type CheckoutArgs } from './lemonsqueezy';

const args: CheckoutArgs = {
  userId: 'user-1',
  userEmail: 'a@example.com',
  variantId: '123',
  successUrl: 'https://convertchess.com/account',
  cadence: 'monthly',
  priceVariant: 'control',
  anonymousId: 'anon-1',
  analyticsConsent: true,
};

describe('checkoutCustomData', () => {
  it('sends only strings — Lemon Squeezy rejects the checkout otherwise', () => {
    for (const consent of [true, false]) {
      const custom = checkoutCustomData({ ...args, analyticsConsent: consent });
      for (const value of Object.values(custom)) expect(typeof value).toBe('string');
      expect(custom.analytics_consent).toBe(String(consent));
    }
  });

  it('carries the user id the webhook matches on', () => {
    expect(checkoutCustomData(args).user_id).toBe('user-1');
  });
});
