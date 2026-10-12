import { describe, expect, it } from 'vitest';
import { isDeclaredCrawler, validEventId } from './analyticsIngest';

describe('isDeclaredCrawler', () => {
  it('matches crawlers and headless tools that name themselves', () => {
    for (const ua of [
      'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/126.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/126 Safari/537.36 Chrome-Lighthouse',
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    ]) expect(isDeclaredCrawler(ua)).toBe(true);
  });

  it('leaves real browsers alone, including in-app browsers and look-alike phone names', () => {
    for (const ua of [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Reddit/Version 2024.20.0/Build 1/iOS Version 17.5',
      'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Linux; Android 12; CUBOT P50 Build/SP1A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    ]) expect(isDeclaredCrawler(ua)).toBe(false);
    expect(isDeclaredCrawler(null)).toBe(false);
  });
});

describe('validEventId', () => {
  it('accepts UUIDs and the short fallback id, nothing else', () => {
    expect(validEventId('5f0c2b8e-8a7e-4c55-9d0b-1f3a2e4d5c6b')).toBe('5f0c2b8e-8a7e-4c55-9d0b-1f3a2e4d5c6b');
    expect(validEventId('id-abc123xyz')).toBe('id-abc123xyz');
    expect(validEventId("x'); drop table")).toBeNull();
    expect(validEventId(42)).toBeNull();
    expect(validEventId('a'.repeat(65))).toBeNull();
  });
});
