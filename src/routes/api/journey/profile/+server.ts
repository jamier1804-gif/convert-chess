import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUser } from '$lib/server/auth';
import { getJourneyProfile, saveJourneyProfile } from '$lib/server/journeyProfile';
import { parseJourneyProfilePatch } from '$lib/journey/profile';

// GET  /api/journey/profile — the signed-in player's starting point and focus.
// POST /api/journey/profile — update any of those fields (validated; null clears).
export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const profile = await getJourneyProfile(user.id).catch((cause) => {
    throw error(503, `journey profile read: ${cause instanceof Error ? cause.message : cause}`);
  });
  return json(profile, { headers: { 'cache-control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const patch = parseJourneyProfilePatch(await request.json().catch(() => null));
  if (!Object.keys(patch).length) throw error(400, 'nothing to save');
  const profile = await saveJourneyProfile(user.id, patch).catch((cause) => {
    throw error(503, `journey profile save: ${cause instanceof Error ? cause.message : cause}`);
  });
  return json(profile, { headers: { 'cache-control': 'no-store' } });
};
