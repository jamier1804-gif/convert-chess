// Global paywall store. Populated by authedFetch when an endpoint returns
// a 429 quota_exceeded response. The PaywallModal component subscribes
// to this and renders whenever a payload is present.
//
// Designed so endpoint callers don't have to do anything special — they
// just see the fetch as a failure and the modal pops up automatically.

import { writable } from 'svelte/store';
import { devForcesPremium } from './tier';

export type Tier = 'free' | 'premium';

export type LimitKind = 'lifetime' | 'daily' | 'weekly' | 'monthly' | 'unlimited';

export interface QuotaExceededPayload {
  error:      'quota_exceeded';
  endpoint:   string;
  tier:       Tier;
  used:       number;
  limit:      number;
  limit_kind: LimitKind;
  reset_at:   string | null;
  upgrade_to: Tier | null;
}

// Null when nothing to show; payload when the modal should be visible.
export const paywall = writable<QuotaExceededPayload | null>(null);

export function dismissPaywall(): void {
  paywall.set(null);
}

export function showPaywall(payload: QuotaExceededPayload): void {
  // DEV OVERRIDE: suppress paywall modal on local dev so quota_exceeded
  // responses don't block testing, unless previewing as free (?as=free, see
  // $lib/stores/tier). Production keeps the real modal.
  if (devForcesPremium()) return;
  paywall.set(payload);
}

// Convenience: trigger the paywall modal client-side (e.g. when a user
// clicks a locked course). Synthesizes a payload that renders the same
// modal as a server 429 would.
//
// Explicit clicks on Premium-only features should show the same offer in
// development and production, so the conversion path can be tested locally.
export function showFeaturePaywall(endpoint: string): void {
  paywall.set({
    error:      'quota_exceeded',
    endpoint,
    tier:       'free',
    used:       0,
    limit:      0,
    limit_kind: 'lifetime',
    reset_at:   null,
    upgrade_to: 'premium',
  });
}
