// Per-user "I've already analyzed this game" tracker + analysis cache.
//
// GET  /api/my-blunders/analyzed                  → { hashes: string[] }
// GET  /api/my-blunders/analyzed?hash=…&v=…       → { blob, version } | { blob: null }
// POST /api/my-blunders/analyzed { gameHash, analysisBlob?, analysisVersion? }
//                                                 → { ok: true }
//
// All variants require auth. POST is idempotent — re-sending the same
// hash is an upsert. The optional analysisBlob caches the Stockfish +
// heuristic output so re-opens skip the 1–3 minute analyse pass entirely.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MAX_HASH_LEN = 128;
// Hard cap on JSONB payload to prevent a runaway blob from filling the
// table. 256 KB is comfortably more than any realistic analysis output
// (the largest games top out at ~50–80 KB).
const MAX_BLOB_BYTES = 256_000;

export const GET: RequestHandler = async ({ request, url }) => {
  const user = await requireUser(request);

  // Single-game blob fetch when ?hash=… is present. Used by the client
  // to short-circuit re-analysis on a game it's already reviewed.
  const hash = url.searchParams.get('hash');
  if (hash) {
    if (hash.length === 0 || hash.length > MAX_HASH_LEN) {
      throw error(400, 'hash too long or empty');
    }
    const wantedVersion = url.searchParams.get('v');
    const { data, error: readErr } = await supabase
      .from('analyzed_games')
      .select('analysis_blob, analysis_version')
      .eq('user_id', user.id)
      .eq('game_hash', hash)
      .maybeSingle();
    if (readErr) throw error(500, `cache read: ${readErr.message}`);
    if (!data?.analysis_blob) return json({ blob: null });
    // Version mismatch — the client knows its current analysis shape; if
    // the cached row is from an older pipeline, treat it as a miss so the
    // next run overwrites with a fresh blob.
    if (wantedVersion != null && String(data.analysis_version) !== wantedVersion) {
      return json({ blob: null });
    }
    return json({ blob: data.analysis_blob, version: data.analysis_version });
  }

  // Otherwise — list mode for the gamelist badge. Hashes only.
  const { data, error: readErr } = await supabase
    .from('analyzed_games')
    .select('game_hash')
    .eq('user_id', user.id)
    .order('analyzed_at', { ascending: false })
    .limit(500);
  if (readErr) throw error(500, `analyzed read: ${readErr.message}`);
  return json({ hashes: (data ?? []).map(r => r.game_hash as string) });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const gameHash = body?.gameHash as string | undefined;
  if (!gameHash || typeof gameHash !== 'string' || gameHash.length === 0 || gameHash.length > MAX_HASH_LEN) {
    throw error(400, 'gameHash (non-empty string) required');
  }

  // The analysis blob is optional — older clients (and the existing
  // "mark as analyzed" flow) just want to set the row.
  const analysisBlob = body?.analysisBlob ?? null;
  const analysisVersion = body?.analysisVersion ?? null;

  if (analysisBlob !== null) {
    // Cheap size guard — JSON.stringify-ing in the DB layer would be
    // expensive, so we estimate by serialising client-side state once.
    const approxBytes = JSON.stringify(analysisBlob).length;
    if (approxBytes > MAX_BLOB_BYTES) {
      throw error(413, `analysis blob too large (${approxBytes} bytes, max ${MAX_BLOB_BYTES})`);
    }
  }

  const row: Record<string, unknown> = {
    user_id: user.id,
    game_hash: gameHash,
  };
  // Only include cache fields when a blob is provided — preserves the
  // existing "just mark as done" idempotent upsert when no blob is sent.
  if (analysisBlob !== null) {
    row.analysis_blob = analysisBlob;
    row.analysis_version = analysisVersion;
    row.cached_at = new Date().toISOString();
  }

  const { error: insErr } = await supabase
    .from('analyzed_games')
    .upsert(row, { onConflict: 'user_id,game_hash' });
  if (insErr) throw error(500, `analyzed insert: ${insErr.message}`);

  return json({ ok: true });
};
