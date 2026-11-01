// Opens the sign-up box for a guest at the moments they've just got
// something worth keeping: a finished lesson or Mastery Test, an Arcade run
// (always a cleared level), a rating result, a return visit with progress.
// Visitors rarely clicked a "save" button they could skip, so the box comes
// to them, paced so it never nags: at most once every few minutes and a few
// times a visit, and never over another open box.

import { get } from 'svelte/store';
import { authLoading, authModalRequested, currentUser, showSignInModal, type AuthPromptReason } from '$lib/stores/auth';
import { track } from '$lib/analytics';

const LAST_KEY = 'cc_signup_prompt_last';
const COUNT_KEY = 'cc_signup_prompt_count';
/** Minimum gap between two automatic prompts. */
export const PROMPT_GAP_MS = 3 * 60_000;
/** Automatic prompts per visit (browser tab session). */
export const PROMPTS_PER_VISIT = 4;

export interface PromptOptions {
  /** Ignore the gap (still within the per-visit cap): a moment big enough to ask again, e.g. a level cleared. */
  urgent?: boolean;
  /** Wait this long first, so the moment itself lands before the box opens. */
  delayMs?: number;
}

/** Whether an automatic prompt may open now (pure, for tests). */
export function mayPrompt(now: number, last: number | null, count: number, urgent = false): boolean {
  if (count >= PROMPTS_PER_VISIT) return false;
  return urgent || last === null || now - last >= PROMPT_GAP_MS;
}

function read(key: string): number | null {
  try {
    const value = Number(sessionStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Ask a signed-out visitor to save their progress, if the pacing allows.
 * `trigger` names the moment in analytics. Returns whether it opened.
 */
export function promptSignup(reason: AuthPromptReason, trigger: string, options: PromptOptions = {}): void {
  if (typeof window === 'undefined') return;
  const open = () => {
    if (get(authLoading) || get(currentUser) !== null || get(authModalRequested)) return;
    const now = Date.now();
    const count = read(COUNT_KEY) ?? 0;
    if (!mayPrompt(now, read(LAST_KEY), count, options.urgent)) return;
    try {
      sessionStorage.setItem(LAST_KEY, String(now));
      sessionStorage.setItem(COUNT_KEY, String(count + 1));
    } catch { /* storage unavailable: still ask this once */ }
    track('signup_prompt_shown', { trigger });
    showSignInModal(reason);
  };
  if (options.delayMs) window.setTimeout(open, options.delayMs);
  else open();
}
