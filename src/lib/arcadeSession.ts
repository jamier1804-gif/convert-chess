import { supabase } from '$lib/supabase';
import { authedFetch } from '$lib/authedFetch';
import { continueAsGuest, showSignInModal } from '$lib/stores/auth';
import { track } from '$lib/analytics';
import type { GameKey } from '$lib/data/skills';

// Guests get the same daily allowance as a free account (3 runs/mode/day),
// tracked client-side per mode since there's no user_id to key a server
// counter on. UTC day so it lines up with the server-side quota's reset.
const GUEST_DAILY_LIMIT = 3;
const guestRunsInMemory = new Map<string, { day: string; count: number }>();
// Guest runs granted with chargeOnPlay that haven't been played yet.
const unchargedGuestRuns = new Set<GameKey>();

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
  /** Guests: only use up a daily run once markArcadeRunPlayed() is called,
      so a reload or an immediate bounce doesn't burn the allowance. */
  chargeOnPlay?: boolean;
}

/** Counts a chargeOnPlay guest run against today's allowance. Safe to call on
    every answer: only the first call after a granted run charges it. */
export function markArcadeRunPlayed(mode: GameKey): void {
  if (!unchargedGuestRuns.delete(mode)) return;
  const state = readGuestRunState(mode);
  writeGuestRunState(mode, { day: state.day, count: state.count + 1 });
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

  if (options.free) {
    if (!authenticated) continueAsGuest();
    const access = authenticated ? 'authenticated' : 'guest';
    track('activation_started', { ...analyticsProps, kind: 'arcade', mode, access });
    return { allowed: true, token: null, access };
  }

  if (!authenticated) {
    const state = readGuestRunState(mode);

    if (state.count >= GUEST_DAILY_LIMIT) {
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
      body: JSON.stringify({ mode }),
    });
    if (!res.ok) return { allowed: false, token: null, access: 'blocked' };
    const body = await res.json();
    if (!body?.token) return { allowed: false, token: null, access: 'blocked' };
    track('activation_started', { ...analyticsProps, kind: 'arcade', mode, access: 'authenticated' });
    return { allowed: true, token: body.token, access: 'authenticated' };
  } catch {
    return { allowed: false, token: null, access: 'blocked' };
  }
}
