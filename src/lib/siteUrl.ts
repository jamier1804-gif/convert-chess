// Canonical production origin. Used anywhere a URL needs to be correct for
// an external consumer (social-preview crawlers, canonical links, the
// sitemap) rather than reflecting whatever host actually served the
// request — Render still serves the site on its own onrender.com domain
// alongside convertchess.com, and `$page.url.origin` would happily produce
// og:url/og:image pointing at that instead if that's what a crawler hit.
export const SITE_URL = 'https://convertchess.com';
