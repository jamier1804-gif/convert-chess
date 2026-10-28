// Retired identified-event endpoint. Keeping a no-content response prevents
// older cached clients from retrying while ensuring they cannot create new
// per-visitor rows. Current clients use /api/metrics/event instead.
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async () => new Response(null, { status: 204 });
