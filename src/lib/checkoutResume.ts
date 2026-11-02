// Pure decision logic for resuming a checkout after sign-in, used by
// src/routes/pricing/+page.svelte. Split out of the Svelte $effect so the
// race it exists to close — $currentUser resolving before the tier store
// ($lib/stores/tier.ts) has loaded for THAT SPECIFIC user — can be tested
// without mounting a component.
//
// Trusting `tier` as soon as it's merely `loaded` isn't enough: at the
// moment sign-in resolves, the store can still hold the previous session's
// state (signed-out guest, or an earlier account) because loadUserTier(uid)
// hasn't finished yet. Resuming on that stale data sent already-Premium
// members into /api/checkout/create, which the server correctly rejects
// with 409 — surfacing as an error instead of their plan (seen in prod as
// checkout_resumed_after_auth with no following checkout_created, 2 Nov 2026).

import { resolveTier, type ProfileTierRow } from './tierLogic';

export type CheckoutPlan = 'monthly' | 'yearly';
export type CheckoutResumeDecision = 'wait' | 'skip' | CheckoutPlan;

export interface ResumeTierState extends ProfileTierRow {
  loaded: boolean;
  userId: string | null;
}

export interface ShouldResumeCheckoutArgs {
  pending: string | null;
  userId:  string | null;
  tier:    ResumeTierState;
}

export function shouldResumeCheckout({ pending, userId, tier }: ShouldResumeCheckoutArgs): CheckoutResumeDecision {
  if (pending !== 'monthly' && pending !== 'yearly') return 'skip';
  if (!userId) return 'skip';
  // Not loaded yet, or loaded for someone else (a guest, or the previous
  // account) — wait rather than act on data that isn't this user's.
  if (!tier.loaded || tier.userId !== userId) return 'wait';
  if (resolveTier(tier) === 'premium') return 'skip';
  return pending;
}
