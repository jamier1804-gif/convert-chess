// Client-side tier store. Mirrors the server-side getEffectiveTier() logic
// so the UI can show the right CTA (upgrade vs manage) without having to
// hit the server on every page render.
//
// Loaded once on auth-ready and after a successful checkout (the LS success
// redirect bounces through /profile, which calls loadUserTier).

import { writable, derived } from 'svelte/store';
import { supabase } from '$lib/supabase';

export type Tier = 'free' | 'premium';

export interface TierState {
  loaded:                  boolean;
  tier:                    Tier;
  trial_ends_at:           string | null;
  subscription_renews_at:  string | null;
  subscription_status:     string | null;  // 'active' | 'past_due' | 'cancelled' | 'expired' | null
  subscription_ends_at:    string | null;  // set on cancellation; Premium holds until this date
}

const initial: TierState = {
  loaded: false,
  tier: 'free',
  trial_ends_at: null,
  subscription_renews_at: null,
  subscription_status: null,
  subscription_ends_at: null,
};

export const tierState = writable<TierState>(initial);

// True iff the user currently has Premium access (paid OR mid-trial).
// Matches the server's getEffectiveTier() exactly (quotas.ts) — including
// the past_due grace period and the cancelled-but-still-paid-through-
// subscription_ends_at case, so a cancelled user isn't shown Free/upgrade
// messaging while the server still grants them Premium.
//
// DEV OVERRIDE: in `vite dev` builds we always return true so local testing
// can hit Premium-gated screens without a paid account. Production builds
// (import.meta.env.DEV === false) keep the real check.
export const isPremium = derived(tierState, ($s): boolean => {
  if (import.meta.env.DEV) return true;
  if (!$s.loaded) return false;
  if ($s.tier === 'premium' && ($s.subscription_status === 'active' || $s.subscription_status === 'past_due')) return true;
  if ($s.subscription_status === 'cancelled' && $s.subscription_ends_at && Date.parse($s.subscription_ends_at) > Date.now()) return true;
  if ($s.trial_ends_at && Date.parse($s.trial_ends_at) > Date.now()) return true;
  return false;
});

// True iff the user is currently in their 7-day trial window. Useful for
// banners like "Trial ends in 3 days".
export const isInTrial = derived(tierState, ($s): boolean => {
  if (!$s.loaded || !$s.trial_ends_at) return false;
  if ($s.subscription_status === 'active') return false;
  return Date.parse($s.trial_ends_at) > Date.now();
});

export async function loadUserTier(userId: string | null): Promise<void> {
  if (!userId) {
    tierState.set({ ...initial, loaded: true });
    return;
  }
  const { data } = await supabase
    .from('profiles')
    .select('tier, trial_ends_at, subscription_renews_at, subscription_status, subscription_ends_at')
    .eq('user_id', userId)
    .maybeSingle<Pick<TierState, 'tier' | 'trial_ends_at' | 'subscription_renews_at' | 'subscription_status' | 'subscription_ends_at'>>();
  tierState.set({
    loaded: true,
    tier:                   data?.tier ?? 'free',
    trial_ends_at:          data?.trial_ends_at ?? null,
    subscription_renews_at: data?.subscription_renews_at ?? null,
    subscription_status:    data?.subscription_status ?? null,
    subscription_ends_at:   data?.subscription_ends_at ?? null,
  });
}

export function clearUserTier(): void {
  tierState.set({ ...initial, loaded: true });
}
