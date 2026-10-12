import { describe, expect, it } from 'vitest';
import { firstPageLocation, sanitizePageUrl } from './googleAnalytics';

describe('sanitizePageUrl', () => {
  it('keeps only utm_* parameters and drops the fragment', () => {
    expect(sanitizePageUrl('https://convertchess.com/?code=SECRET&utm_source=reddit&utm_campaign=oct#access_token=T'))
      .toBe('https://convertchess.com/?utm_source=reddit&utm_campaign=oct');
    expect(sanitizePageUrl('https://convertchess.com/pricing?checkout=success&email=a%40b.com'))
      .toBe('https://convertchess.com/pricing');
  });
});

describe('firstPageLocation', () => {
  const entry = '?utm_source=reddit&utm_medium=paid&utm_campaign=safe_or_blunder_01&code=SECRET';

  it('carries the landing URL’s utm tags to a later page when consent comes mid-visit', () => {
    expect(firstPageLocation('https://convertchess.com/pricing?checkout=monthly#x', entry))
      .toBe('https://convertchess.com/pricing?utm_source=reddit&utm_medium=paid&utm_campaign=safe_or_blunder_01');
  });

  it('keeps the current page’s own tags when it has them', () => {
    expect(firstPageLocation('https://convertchess.com/?utm_source=newsletter', entry))
      .toBe('https://convertchess.com/?utm_source=newsletter');
  });

  it('adds nothing when the visitor landed without tags', () => {
    expect(firstPageLocation('https://convertchess.com/pricing?signin=1', '?signin=1'))
      .toBe('https://convertchess.com/pricing');
  });
});
