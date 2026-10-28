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
  attribution: { aff: 'creator-one', utm_campaign: 'launch' },
};

describe('checkoutCustomData', () => {
  it('sends only strings — Lemon Squeezy rejects the checkout otherwise', () => {
    const custom = checkoutCustomData(args);
    for (const value of Object.values(custom)) expect(typeof value).toBe('string');
    expect(custom).toMatchObject({ aff: 'creator-one', utm_campaign: 'launch' });
    expect(custom).not.toHaveProperty('anonymous_id');
    expect(custom).not.toHaveProperty('analytics_consent');
  });

  it('carries the user id the webhook matches on', () => {
    expect(checkoutCustomData(args).user_id).toBe('user-1');
  });
});
