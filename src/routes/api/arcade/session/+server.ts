import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createArcadeSession, VALID_ARCADE_MODES } from '$lib/server/arcadeToken';
import { requireUser } from '$lib/server/auth';
import { enforceQuota } from '$lib/server/quotas';

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { mode } = await request.json();

  if (!VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }

  // Free tier gets a per-mode daily run cap; Premium is effectively unlimited.
  // The cap is charged here, at token issuance — requesting a session and
  // abandoning the run still burns one, which is acceptable for a soft cap.
  // A block throws a structured 429 that authedFetch surfaces as the paywall.
  await enforceQuota({ userId: user.id, endpoint: 'arcade_run', subKey: mode });

  return json({ token: await createArcadeSession(mode, user.id) });
};
