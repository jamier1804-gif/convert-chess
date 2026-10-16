import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { localTablebaseAvailable, localTablebaseProber, probeLocalTablebase } from '$lib/server/localTablebase';

// GET /api/levels/health — is our own tablebase answering? Exams fall back to
// the rate-limited Lichess API when it isn't, so check this after a deploy.
const SAMPLE = '2K5/2P2k2/8/8/8/7r/R7/8 w - - 0 1'; // Lucena: White to move wins

export const GET: RequestHandler = async () => {
  const files = localTablebaseAvailable();
  let probe: 'ok' | 'wrong' | 'failed' | 'skipped' = 'skipped';
  let ms: number | null = null;
  if (files) {
    const started = Date.now();
    try {
      probe = (await probeLocalTablebase(SAMPLE)).category === 'win' ? 'ok' : 'wrong';
    } catch {
      probe = 'failed';
    }
    ms = Date.now() - started;
  }
  return json({ localTablebase: { files, probe, ms, prober: localTablebaseProber() } }, { status: files && probe === 'ok' ? 200 : 503, headers: { 'cache-control': 'no-store' } });
};
