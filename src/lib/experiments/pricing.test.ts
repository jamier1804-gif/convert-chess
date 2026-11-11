import { describe, expect, it } from 'vitest';
import { bucketFor, PRICE_DISPLAY, priceSummary } from './pricing';

describe('bucketFor', () => {
  it('is deterministic for the same anonymous id', () => {
    const a = bucketFor('some-stable-anon-id');
    const b = bucketFor('some-stable-anon-id');
    expect(a).toBe(b);
  });

  it('splits a spread of ids roughly evenly between control and high', () => {
    // Real anonymous_ids are crypto.randomUUID() output, not sequential —
    // a sequential fixture (`anon-0`, `anon-1`, …) barely perturbs this
    // polynomial hash's low-order bits and would wrongly look degenerate.
    const ids = Array.from({ length: 500 }, () => Math.random().toString(36).slice(2) + Date.now());
    const highCount = ids.filter((id) => bucketFor(id) === 'high').length;
    // Not a strict 50/50 requirement — just checks the hash isn't degenerate
    // (e.g. everyone landing in one bucket).
    expect(highCount).toBeGreaterThan(150);
    expect(highCount).toBeLessThan(350);
  });

  it('only ever returns a known variant', () => {
    for (const id of ['', 'x', 'a-very-long-id-1234567890']) {
      expect(['control', 'high']).toContain(bucketFor(id));
    }
  });
});

describe('PRICE_DISPLAY', () => {
  it('sells a monthly and a yearly plan, at the same prices in both buckets', () => {
    for (const bucket of ['control', 'high'] as const) {
      expect(PRICE_DISPLAY[bucket].monthly.amount).toBe('£4.99');
      expect(PRICE_DISPLAY[bucket].yearly.amount).toBe('£29');
      expect(priceSummary(bucket)).toBe('£4.99 a month, or £29 a year');
    }
  });

  it('keeps the amounts and their numbers in step, and the yearly saving honest', () => {
    const { monthly, yearly } = PRICE_DISPLAY.control;
    expect(yearly.amount).toBe(`£${yearly.value}`);
    expect(monthly.amount).toBe(`£${monthly.value.toFixed(2)}`);
    expect(yearly.effective).toContain(`£${(yearly.value / 12).toFixed(2)}`);
    // The pricing page says "Save 50%" on yearly.
    expect(1 - yearly.value / (monthly.value * 12)).toBeGreaterThanOrEqual(0.5);
  });
});
