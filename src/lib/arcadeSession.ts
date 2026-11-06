import { supabase } from '$lib/supabase';
import { authedFetch } from '$lib/authedFetch';
import { continueAsGuest, showSignInModal } from '$lib/stores/auth';
import { track } from '$lib/analytics';
import { countStep } from '$lib/funnelCount';
import type { GameKey } from '$lib/data/skills';
import { freeArcadeDailyLimit } from '$lib/limits';
import { get } from 'svelte/store';
import { isPremium, tierState } from '$lib/stores/tier';
import { showFeaturePaywall } from '$lib/stores/paywall';

/** Whether the player has Premium, waiting a moment for the tier to load. */
export async function premiumNow(): Promise<boolean> {
  for (let i = 0; i < 20 && !get(tierState).loaded; i++) await new Promise((r) => setTimeout(r, 200));
  return get(isPremium);
}

// Guests get the same daily allowance as a free account (3 runs/mode/day),
// tracked client-side per mode since there's no user_id to key a server
// counter on. UTC day so it lines up with the server-side quota's reset.
/** Daily guest allowance for a mode. */
export function guestDailyLimit(mode: GameKey): number {
  return freeArcadeDailyLimit(mode);
}
const guestRunsInMemory = new Map<string, { day: string; count: number }>();
// Guest runs granted with chargeOnPlay that haven't been played yet.
const unchargedGuestRuns = new Set<GameKey>();
// Signed-in Safe or Blunder runs are preflighted at Start and charged only
// when the first real answer is submitted. The server still atomically
// enforces the daily cap when issuing the score token.
const unchargedAuthenticatedRuns = new Set<GameKey>();
const activatingAuthenticatedRuns = new Map<GameKey, Promise<ArcadeRunAccess>>();

function todayKey(): string { return new Date().toISOString().slice(0, 10); }
function guestRunsStorageKey(mode: GameKey): string { return `cc_guest_arcade_runs:${mode}`; }

function readGuestRunState(mode: GameKey): { day: string; count: number } {
  const fallback = guestRunsInMemory.get(mode) ?? { day: todayKey(), count: 0 };
  try {
    const raw = localStorage.getItem(guestRunsStorageKey(mode));
    if (raw) {
      const parsed = JSON.parse(raw) as { day: string; count: number };
      if (parsed && parsed.day === todayKey()) return parsed;
    }
  } catch { /* storage unavailable — fall back to in-memory guard */ }
  return fallback.day === todayKey() ? fallback : { day: todayKey(), count: 0 };
}

function writeGuestRunState(mode: GameKey, state: { day: string; count: number }): void {
  guestRunsInMemory.set(mode, state);
  try { localStorage.setItem(guestRunsStorageKey(mode), JSON.stringify(state)); } catch { /* in-memory guard still applies */ }
}

export interface ArcadeRunAccess {
  allowed: boolean;
  /** Guests deliberately receive no token and therefore cannot post a leaderboard score. */
  token: string | null;
  access: 'guest' | 'authenticated' | 'blocked';
}

export interface ArcadeRunOptions {
  /** A practice run that uses no allowance and gets no leaderboard token
      (e.g. the Safe or Blunder first-visit check-up). */
  free?: boolean;
  /** Charge when the first real answer is made, not simply when a run starts.
      Supported for guests and signed-in users; the signed-in charge is still
      enforced by the server before the game records its first answer. */
  chargeOnPlay?: boolean;
  /** A game on a Premium course: Premium only, no free allowance. */
  premiumOnly?: boolean;
}

/** Guest count for the shared pre-game allowance display (UTC day reset). */
export function getGuestRunsRemaining(mode: GameKey): number {
  return Math.max(0, guestDailyLimit(mode) - readGuestRunState(mode).count);
}

/**
 * First real answer for a chargeOnPlay run. No-op after the first charge.
 * Authenticated activation issues a fresh signed leaderboard token only after
 * an atomic quota increment. All callers must await the result before scoring
 * the answer; the server may reject it if another tab used the last free run.
 */
export async function markArcadeRunPlayed(mode: GameKey): Promise<ArcadeRunAccess> {
  if (unchargedGuestRuns.delete(mode)) {
    const state = readGuestRunState(mode);
    writeGuestRunState(mode, { day: state.day, count: state.count + 1 });
    return { allowed: true, token: null, access: 'guest' };
  }
  if (unchargedAuthenticatedRuns.has(mode)) {
    const inFlight = activatingAuthenticatedRuns.get(mode);
    if (inFlight) return inFlight;

    const activation = (async (): Promise<ArcadeRunAccess> => {
      try {
        const res = await authedFetch('/api/arcade/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode }),
        });
        if (!res.ok) return { allowed: false, token: null, access: 'blocked' };
        const body = await res.json();
        if (!body?.token) return { allowed: false, token: null, access: 'blocked' };
        unchargedAuthenticatedRuns.delete(mode);
        return { allowed: true, token: body.token, access: 'authenticated' };
      } catch {
        return { allowed: false, token: null, access: 'blocked' };
      } finally {
        activatingAuthenticatedRuns.delete(mode);
      }
    })();
    activatingAuthenticatedRuns.set(mode, activation);
    return activation;
  }
  return { allowed: true, token: null, access: 'guest' };
}

/**
 * Opens an arcade run without putting an auth wall in front of first value.
 *
 * A browser gets the same free-tier allowance (three runs per mode per UTC
 * day) as a signed-in free account, tracked client-side since guests have no
 * user_id. This is an activation affordance, not an entitlement boundary:
 * localStorage can be cleared, but guest runs never receive a signed
 * leaderboard token or write a public score. Authenticated quotas remain
 * server-authoritative.
 */
export async function requestArcadeRun(
  mode: GameKey,
  analyticsProps: Record<string, unknown> = {},
  options: ArcadeRunOptions = {},
): Promise<ArcadeRunAccess> {
  let authenticated = false;
  try {
    const { data } = await supabase.auth.getSession();
    authenticated = !!data.session?.access_token;
  } catch { /* offline/failed auth lookup behaves as a guest experience */ }

  unchargedGuestRuns.delete(mode);
  unchargedAuthenticatedRuns.delete(mode);

  if (options.premiumOnly && !(await premiumNow())) {
    showFeaturePaywall('premium_course');
    return { allowed: false, token: null, access: 'blocked' };
  }

  if (options.free) {
    if (!authenticated) continueAsGuest();
    const access = authenticated ? 'authenticated' : 'guest';
    track('activation_started', { ...analyticsProps, kind: 'arcade', mode, access });
    return { allowed: true, token: null, access };
  }

  if (!authenticated) {
    const state = readGuestRunState(mode);

    if (state.count >= guestDailyLimit(mode)) {
      countStep('guest_limit_hit');
      track('authentication_prompted', { trigger: 'guest_arcade_replay', mode });
      showSignInModal('guest-limit');
      return { allowed: false, token: null, access: 'blocked' };
    }

    if (options.chargeOnPlay) unchargedGuestRuns.add(mode);
    else writeGuestRunState(mode, { day: state.day, count: state.count + 1 });
    continueAsGuest();
    track('activation_started', { ...analyticsProps, kind: 'arcade', mode, access: 'guest' });
    return { allowed: true, token: null, access: 'guest' };
  }

  try {
    const res = await authedFetch('/api/arcade/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, preflight: options.chargeOnPlay === true }),
    });
    if (!res.ok) return { allowed: false, token: null, access: 'blocked' };
    const body = await res.json();
    if (options.chargeOnPlay) {
      if (body?.deferred !== true || body?.allowed !== true) return { allowed: false, token: null, access: 'blocked' };
      unchargedAuthenticatedRuns.add(mode);
    } else if (!body?.token) {
      return { allowed: false, token: null, access: 'blocked' };
    }
    track('activation_started', { ...analyticsProps, kind: 'arcade', mode, access: 'authenticated' });
    return { allowed: true, token: body?.token ?? null, access: 'authenticated' };
  } catch {
    return { allowed: false, token: null, access: 'blocked' };
  }
}
