import { describe, expect, it } from 'vitest';
import { hasSensitiveAuthData, validRedditPixelId } from './redditPixel';

describe('validRedditPixelId', () => {
  it('accepts Reddit pixel ids and surrounding whitespace', () => {
    expect(validRedditPixelId('t2_abcdefghijk')).toBe(true);
    expect(validRedditPixelId('  a2_ABC123def456  ')).toBe(true);
  });

  it('rejects placeholders and malformed ids', () => {
    expect(validRedditPixelId(undefined)).toBe(false);
    expect(validRedditPixelId('')).toBe(false);
    expect(validRedditPixelId('{{Pixel ID}}')).toBe(false);
    expect(validRedditPixelId('x2_abcdefghijk')).toBe(false);
  });
});

describe('hasSensitiveAuthData', () => {
  it('blocks OAuth, magic-link and error callback data', () => {
    expect(hasSensitiveAuthData('?code=secret&utm_source=reddit', '')).toBe(true);
    expect(hasSensitiveAuthData('', '#access_token=secret')).toBe(true);
    expect(hasSensitiveAuthData('?error_description=nope', '')).toBe(true);
  });

  it('allows campaign and ordinary product parameters', () => {
    expect(hasSensitiveAuthData('?utm_source=reddit&rdt_cid=click&from=checkup', '')).toBe(false);
    expect(hasSensitiveAuthData('?checkout=yearly&signin=1', '')).toBe(false);
  });
});
