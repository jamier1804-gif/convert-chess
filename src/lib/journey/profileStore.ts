import { browser } from '$app/environment';
import { authedFetch } from '$lib/authedFetch';
import { EMPTY_JOURNEY_PROFILE, parseJourneyProfilePatch, type JourneyProfile } from './profile';

// The journey profile in the browser. Guests keep it here only; signed-in
// players' copy lives on the server and this is a cache of it. When a guest
// signs in, what they chose as a guest fills any gaps on the server.

const KEY = 'cc-journey-profile';
// Stage-one builds kept only the focus level, under its own key.
const LEGACY_FOCUS_KEY = 'cc-journey-focus';

export function readLocalProfile(): JourneyProfile {
  if (!browser) return { ...EMPTY_JOURNEY_PROFILE };
  try {
    const stored = parseJourneyProfilePatch(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    const legacyFocus = parseJourneyProfilePatch({ focusLevel: Number(localStorage.getItem(LEGACY_FOCUS_KEY)) }).focusLevel;
    return { ...EMPTY_JOURNEY_PROFILE, ...(legacyFocus ? { focusLevel: legacyFocus } : {}), ...stored };
  } catch {
    return { ...EMPTY_JOURNEY_PROFILE };
  }
}

function writeLocal(profile: JourneyProfile): void {
  if (!browser) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
    localStorage.removeItem(LEGACY_FOCUS_KEY);
  } catch { /* storage disabled */ }
}

/** Fields set locally that the server copy is missing. */
function gapsToFill(server: JourneyProfile, local: JourneyProfile): Partial<JourneyProfile> {
  const patch: Partial<JourneyProfile> = {};
  for (const key of Object.keys(local) as (keyof JourneyProfile)[]) {
    if (local[key] != null && server[key] == null) (patch as Record<string, unknown>)[key] = local[key];
  }
  return patch;
}

/**
 * The profile to use now. Signed in: the server's, after filling its gaps
 * from this browser. Falls back to the local copy if the server can't be
 * reached, so the journey still works offline.
 */
export async function loadJourneyProfile(signedIn: boolean): Promise<JourneyProfile> {
  const local = readLocalProfile();
  if (!signedIn) return local;
  const response = await authedFetch('/api/journey/profile', { cache: 'no-store' }).catch(() => null);
  if (!response?.ok) return local;
  let server = { ...EMPTY_JOURNEY_PROFILE, ...parseJourneyProfilePatch(await response.json()) };
  const gaps = gapsToFill(server, local);
  if (Object.keys(gaps).length) server = await pushPatch(gaps) ?? { ...server, ...gaps };
  writeLocal(server);
  return server;
}

async function pushPatch(patch: Partial<JourneyProfile>): Promise<JourneyProfile | null> {
  const response = await authedFetch('/api/journey/profile', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch),
  }).catch(() => null);
  if (!response?.ok) return null;
  return { ...EMPTY_JOURNEY_PROFILE, ...parseJourneyProfilePatch(await response.json()) };
}

/** Save fields locally at once, and to the server when signed in. */
export async function updateJourneyProfile(patch: Partial<JourneyProfile>, signedIn: boolean): Promise<JourneyProfile> {
  const next = { ...readLocalProfile(), ...patch };
  writeLocal(next);
  if (!signedIn) return next;
  const saved = await pushPatch(patch);
  if (saved) writeLocal(saved);
  return saved ?? next;
}
