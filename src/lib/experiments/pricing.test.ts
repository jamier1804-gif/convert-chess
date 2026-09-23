import { describe, expect, it } from 'vitest';
import { bucketFor, PRICE_DISPLAY, priceSummary, yearlySavingsPercent } from './pricing';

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
  it('defines copy for both buckets', () => {
    expect(PRICE_DISPLAY.control.monthly.amount).toBeTruthy();
    expect(PRICE_DISPLAY.high.monthly.amount).toBeTruthy();
  });

  it('derives savings and shared price copy from the selected bucket', () => {
    expect(yearlySavingsPercent('control')).toBe(35);
    expect(yearlySavingsPercent('high')).toBe(35);
    expect(priceSummary('high')).toBe('£4.99/month or £39/year');
    expect(priceSummary('control')).toBe('£4.99/month or £39/year');
  });
});
