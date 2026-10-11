import { describe, expect, it } from 'vitest';
import { sanitizePageUrl } from './googleAnalytics';

describe('sanitizePageUrl', () => {
  it('keeps only utm_* parameters and drops the fragment', () => {
    expect(sanitizePageUrl('https://convertchess.com/?code=SECRET&utm_source=reddit&utm_campaign=oct#access_token=T'))
      .toBe('https://convertchess.com/?utm_source=reddit&utm_campaign=oct');
    expect(sanitizePageUrl('https://convertchess.com/pricing?checkout=success&email=a%40b.com'))
      .toBe('https://convertchess.com/pricing');
  });
});
