// Pure checks used by /api/analytics, kept here so they can be unit-tested.

// Crawlers and automation that announce themselves in their user agent:
// "Googlebot/2.1", "bingbot/2.0", "AhrefsBot/7.0", "HeadlessChrome/…",
// Lighthouse, etc. Deliberately narrow — it matches a declared name followed
// by a version slash, so a phone model such as "CUBOT P50" isn't caught. It
// says nothing about how long a visit lasted or how many events it had: a
// real person who bounces after one page is still a real person.
const DECLARED_CRAWLER = /(?:[a-z]bot|crawler|spider)\/|headlesschrome|chrome-lighthouse|google-inspectiontool|bingpreview|facebookexternalhit|slurp/i;

export function isDeclaredCrawler(userAgent: string | null | undefined): boolean {
  return !!userAgent && DECLARED_CRAWLER.test(userAgent);
}

/** The client's per-event id (a UUID, or our short fallback id), else null. */
export function validEventId(v: unknown): string | null {
  return typeof v === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null;
}
