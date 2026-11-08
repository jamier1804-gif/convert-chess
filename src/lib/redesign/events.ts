// Aggregate product events for the app shell. They carry a name and the page
// path and nothing else (see $lib/analytics), so anything worth splitting on,
// such as which subject or step, goes into the name itself.

import { track } from '$lib/analytics';

const NAME_RE = /^[a-z][a-z0-9_]{1,63}$/;

/** `shellEventName('nav_click', 'find-level')` is `nav_click_find_level`; null if it cannot be a valid name. */
export function shellEventName(...parts: string[]): string | null {
  const name = parts.join('_').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64);
  return NAME_RE.test(name) ? name : null;
}

/** Record `shellEvent('subject_viewed', 'tactics')`. A name that is not valid is dropped, never thrown. */
export function shellEvent(...parts: string[]): void {
  const name = shellEventName(...parts);
  if (name) track(name);
}
