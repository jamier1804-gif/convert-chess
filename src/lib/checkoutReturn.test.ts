import { describe, expect, it } from 'vitest';
import { checkoutSuccessPath, normalizeCheckoutReturn } from './checkoutReturn';

describe('checkout return paths', () => {
  it('allows the profile product surface', () => {
    expect(normalizeCheckoutReturn('/profile')).toBe('/profile');
  });

  it('rejects external, malformed and unknown destinations', () => {
    expect(normalizeCheckoutReturn('https://attacker.test')).toBe('/profile');
    expect(normalizeCheckoutReturn('//attacker.test')).toBe('/profile');
    expect(normalizeCheckoutReturn('/account')).toBe('/profile');
    expect(normalizeCheckoutReturn(null)).toBe('/profile');
  });

  it('adds the Premium welcome state to a safe destination', () => {
    expect(checkoutSuccessPath('/profile')).toBe('/profile?welcome=premium');
    expect(checkoutSuccessPath('https://attacker.test')).toBe('/profile?welcome=premium');
  });
});
