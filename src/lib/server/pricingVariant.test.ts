import { describe, expect, it } from 'vitest';
import { asPricingBucket, resolveVariantId, type VariantIdsByBucket } from './pricingVariant';

describe('asPricingBucket', () => {
  it('only recognises "high" — everything else is control', () => {
    expect(asPricingBucket('high')).toBe('high');
    expect(asPricingBucket('control')).toBe('control');
    expect(asPricingBucket(undefined)).toBe('control');
    expect(asPricingBucket('nonsense')).toBe('control');
    expect(asPricingBucket(null)).toBe('control');
  });
});

describe('resolveVariantId', () => {
  const full: VariantIdsByBucket = {
    control: { monthly: 'ctl-m', yearly: 'ctl-y' },
    high: { monthly: 'high-m', yearly: 'high-y' },
  };

  it('picks the requested bucket when fully configured', () => {
    expect(resolveVariantId(full, 'high', 'monthly')).toBe('high-m');
    expect(resolveVariantId(full, 'high', 'yearly')).toBe('high-y');
    expect(resolveVariantId(full, 'control', 'monthly')).toBe('ctl-m');
  });

  it('falls back to control when the high bucket is missing that cadence', () => {
    const partial: VariantIdsByBucket = {
      control: { monthly: 'ctl-m', yearly: 'ctl-y' },
      high: { monthly: 'high-m' }, // yearly 'high' variant not created yet
    };
    expect(resolveVariantId(partial, 'high', 'yearly')).toBe('ctl-y');
    expect(resolveVariantId(partial, 'high', 'monthly')).toBe('high-m');
  });

  it('is undefined when neither the bucket nor control has an id', () => {
    const empty: VariantIdsByBucket = { control: {}, high: {} };
    expect(resolveVariantId(empty, 'high', 'monthly')).toBeUndefined();
  });
});
