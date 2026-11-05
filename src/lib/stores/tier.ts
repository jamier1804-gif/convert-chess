// Client-side tier store. Mirrors the server-side getEffectiveTier() logic
// so the UI can show the right CTA (upgrade vs manage) without having to
// hit the server on every page render.
//
// Loaded once on auth-ready and after a successful checkout (the LS success
// redirect bounces through /profile, which calls loadUserTier).

import { writable, derived } from 'svelte/store';
import { supabase } from '$lib/supabase';
import { resolveTier, type Tier } from '$lib/tierLogic';

export type { Tier };

export interface TierState {
  loaded:                  boolean;
  userId:                  string | null;  // who `loaded` describes — lets callers tell "loaded for ME" from "loaded for the previous user/guest" apart. See $lib/checkoutResume.ts.
  tier:                    Tier;
  trial_ends_at:           string | null;
  subscription_renews_at:  string | null;
  subscription_status:     string | null;  // 'active' | 'past_due' | 'cancelled' | 'expired' | null
  subscription_ends_at:    string | null;  // set on cancellation; Premium holds until this date
}

const initial: TierState = {
  loaded: false,
  userId: null,
  tier: 'free',
  trial_ends_at: null,
  subscription_renews_at: null,
  subscription_status: null,
  subscription_ends_at: null,
};

export const tierState = writable<TierState>(initial);

// True iff the user currently has Premium access (paid OR mid-trial). Uses
// the SAME resolveTier() the server's getEffectiveTier() calls (quotas.ts)
// — a shared implementation, not a hand-copied mirror, so this can't drift
// out of sync the way it previously did (a cancelled-but-still-paid user
// was shown Free/upgrade UI because this store didn't know about
// subscription_ends_at or past_due at all).
//
// DEV OVERRIDE: in `vite dev` builds we return true so local testing can hit
// Premium-gated screens without a paid account. To see the free experience
// locally, open any page with ?as=free (?as=premium switches back); the
// choice is remembered in this browser. Production builds
// (import.meta.env.DEV === false) keep the real check and ignore all of this.
const DEV_AS_FREE_KEY = 'cc-dev-as-free';
export function devForcesPremium(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return true;
  try {
    const as = new URLSearchParams(window.location.search).get('as');
    if (as === 'free') localStorage.setItem(DEV_AS_FREE_KEY, '1');
    if (as === 'premium') localStorage.removeItem(DEV_AS_FREE_KEY);
    return localStorage.getItem(DEV_AS_FREE_KEY) !== '1';
  } catch {
    return true;
  }
}

export const isPremium = derived(tierState, ($s): boolean => {
  if (devForcesPremium()) return true;
  if (!$s.loaded) return false;
  return resolveTier($s) === 'premium';
});

// True iff the user is currently in their 7-day trial window. Useful for
// banners like "Trial ends in 3 days".
//
// A lapsed subscription can carry a leftover trial_ends_at value from
// earlier in its history (LS's subscription payload includes it even after
// the trial has long since converted to a paid period) — without excluding
// 'cancelled'/'expired' here too, a cancelled paying customer got mislabeled
// "Trial ends [date]" instead of anything reflecting they'd actually paid.
export const isInTrial = derived(tierState, ($s): boolean => {
  if (!$s.loaded || !$s.trial_ends_at) return false;
  if ($s.subscription_status === 'active') return false;
  if ($s.subscription_status === 'cancelled') return false;
  if ($s.subscription_status === 'expired') return false;
  return Date.parse($s.trial_ends_at) > Date.now();
});

export async function loadUserTier(userId: string | null): Promise<void> {
  if (!userId) {
    tierState.set({ ...initial, loaded: true, userId: null });
    return;
  }
  const { data } = await supabase
    .from('profiles')
    .select('tier, trial_ends_at, subscription_renews_at, subscription_status, subscription_ends_at')
    .eq('user_id', userId)
    .maybeSingle<Pick<TierState, 'tier' | 'trial_ends_at' | 'subscription_renews_at' | 'subscription_status' | 'subscription_ends_at'>>();
  tierState.set({
    loaded: true,
    userId,
    tier:                   data?.tier ?? 'free',
    trial_ends_at:          data?.trial_ends_at ?? null,
    subscription_renews_at: data?.subscription_renews_at ?? null,
    subscription_status:    data?.subscription_status ?? null,
    subscription_ends_at:   data?.subscription_ends_at ?? null,
  });
}

export function clearUserTier(): void {
  tierState.set({ ...initial, loaded: true, userId: null });
}
