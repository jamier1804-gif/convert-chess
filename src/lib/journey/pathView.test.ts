import { describe, it, expect } from 'vitest';
import { journeyPathHref, isPathView } from './pathView';

describe('journeyPathHref', () => {
  it('includes the tier anchor when a tier is given', () => {
    expect(journeyPathHref(1400)).toBe('/?path=1#chapter-1400');
  });

  it('omits the anchor when there is no tier', () => {
    expect(journeyPathHref(null)).toBe('/?path=1');
  });
});

describe('isPathView', () => {
  it('is true when path=1 is present', () => {
    expect(isPathView('?path=1')).toBe(true);
  });

  it('is false when the path param is absent', () => {
    expect(isPathView('?from=onboarding')).toBe(false);
  });

  it('is false for any other value', () => {
    expect(isPathView('?path=0')).toBe(false);
    expect(isPathView('?path=true')).toBe(false);
  });
});
