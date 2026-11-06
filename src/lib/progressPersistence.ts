import { browser } from '$app/environment';

// False until Supabase Auth confirms a real user. Guest progress may exist in
// component state while a screen is open, but must never survive navigation or
// a later visit.
let enabled = false;

const LEGACY_GUEST_PROGRESS_KEYS = [
  'cc-course-progress',
  'cc-last-course-href',
  'cc-journey-profile',
  'cc-journey-focus',
  'cc-endgame-estimate-history',
  'cc-tier-celebrated',
  'cc-course-games',
];

export function progressPersistenceEnabled(): boolean {
  return browser && enabled;
}

export function setProgressPersistenceEnabled(value: boolean): void {
  enabled = value;
  if (!browser || value) return;
  try {
    for (const key of LEGACY_GUEST_PROGRESS_KEYS) localStorage.removeItem(key);
  } catch { /* storage unavailable */ }
}
