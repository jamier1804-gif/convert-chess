import { supabase } from '$lib/supabase';
import { authedFetch } from '$lib/authedFetch';
import { continueAsGuest, showSignInModal } from '$lib/stores/auth';
import { track } from '$lib/analytics';
import type { GameKey } from '$lib/data/skills';

const GUEST_RUN_KEY = 'cc_guest_arcade_run_used';
let guestRunUsedInMemory = false;

export interface ArcadeRunAccess {
  allowed: boolean;
  /** Guests deliberately receive no token and therefore cannot post a leaderboard score. */
  token: string | null;
  access: 'guest' | 'authenticated' | 'blocked';
}

/**
 * Opens an arcade run without putting an auth wall in front of first value.
 *
 * A browser gets one complete guest run across the arcade. After that, the
 * existing free-account allowance (five runs per mode/day) takes over. This is
 * an activation affordance, not an entitlement boundary: localStorage can be
 * cleared, but guest runs never receive a signed leaderboard token or write a
 * public score. Authenticated quotas remain server-authoritative.
 */
export async function requestArcadeRun(mode: GameKey): Promise<ArcadeRunAccess> {
  let authenticated = false;
  try {
    const { data } = await supabase.auth.getSession();
    authenticated = !!data.session?.access_token;
  } catch { /* offline/failed auth lookup behaves as a guest experience */ }

  if (!authenticated) {
    let alreadyUsed = guestRunUsedInMemory;
    try { alreadyUsed ||= localStorage.getItem(GUEST_RUN_KEY) === '1'; } catch { /* storage unavailable */ }

    if (alreadyUsed) {
      track('authentication_prompted', { trigger: 'guest_arcade_replay', mode });
      showSignInModal();
      return { allowed: false, token: null, access: 'blocked' };
    }

    guestRunUsedInMemory = true;
    try { localStorage.setItem(GUEST_RUN_KEY, '1'); } catch { /* in-memory guard still prevents replay */ }
    continueAsGuest();
    track('activation_started', { kind: 'arcade', mode, access: 'guest' });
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
    track('activation_started', { kind: 'arcade', mode, access: 'authenticated' });
    return { allowed: true, token: body.token, access: 'authenticated' };
  } catch {
    return { allowed: false, token: null, access: 'blocked' };
  }
}
