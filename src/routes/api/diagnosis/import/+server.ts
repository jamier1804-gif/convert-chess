// POST /api/diagnosis/import — bulk-fetch a user's game history from Lichess
// (Chess.com support to follow) and insert rows into diagnosis_games with
// analysed_at = null. The lite-scan worker picks them up later.
//
// Body: { userId, platform: 'lichess', username, maxGames? }
// Response: { fetched, inserted, alreadyHad, skipped, errors }
//
// Auth model matches existing routes (anon key + userId in body). RLS is
// expected to be tightened separately when Supabase Auth is fully wired.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { parseGame, type ParsedGame } from '$lib/server/diagnosisGames';

// Service-role client bypasses RLS. We enforce user_id from the request body
// ourselves. Never expose this key or client to the browser.
const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEFAULT_MAX = 200;
const HARD_CEILING = 500; // protect against accidental DoS-style imports

type LichessPerfType = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence';
const LICHESS_PERF_TYPES: LichessPerfType[] = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence'];

interface ImportRequest {
  userId: string;
  platform: 'lichess' | 'chesscom';
  username: string;
  maxGames?: number;
  perfType?: LichessPerfType;
}

export const POST: RequestHandler = async ({ request }) => {
  let body: ImportRequest;
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON');
  }

  if (!body.userId) throw error(400, 'userId required');
  if (!body.username || !body.username.trim()) throw error(400, 'username required');
  if (body.platform !== 'lichess' && body.platform !== 'chesscom') {
    throw error(400, `platform must be 'lichess' or 'chesscom' (got ${body.platform})`);
  }

  const maxGames = Math.min(HARD_CEILING, Math.max(1, body.maxGames ?? DEFAULT_MAX));
  const username = body.username.trim();

  // Validate perfType against Lichess's known set, ignore anything else.
  const perfType: LichessPerfType | undefined =
    body.perfType && LICHESS_PERF_TYPES.includes(body.perfType) ? body.perfType : undefined;

  // Fetch PGNs from the platform.
  let pgns: string[];
  try {
    if (body.platform === 'lichess') {
      pgns = await fetchLichessPgns(username, maxGames, perfType);
    } else {
      pgns = await fetchChessComPgns(username, maxGames, perfType);
    }
  } catch (e: any) {
    if (e?.status) throw e; // re-throw HttpError
    throw error(502, `Platform fetch failed: ${e?.message ?? 'unknown'}`);
  }

  if (pgns.length === 0) {
    return json({ fetched: 0, inserted: 0, alreadyHad: 0, skipped: 0, errors: [] });
  }

  // Parse each PGN's headers + count moves. Drop ones we can't parse.
  const parsed: ParsedGame[] = [];
  const parseErrors: string[] = [];
  for (const pgn of pgns) {
    try {
      const g = parseGame(pgn, username);
      if (g) parsed.push(g);
    } catch (e: any) {
      parseErrors.push(e?.message ?? String(e));
    }
  }

  // Dedupe against existing rows for this user+platform.
  const ids = parsed.map(p => p.platform_game_id);
  const existing = new Set<string>();
  if (ids.length > 0) {
    const { data } = await supabase
      .from('diagnosis_games')
      .select('platform_game_id')
      .eq('user_id', body.userId)
      .eq('platform', body.platform)
      .in('platform_game_id', ids);
    for (const row of data ?? []) existing.add(row.platform_game_id);
  }

  const toInsert = parsed
    .filter(p => !existing.has(p.platform_game_id))
    .map(p => ({
      user_id: body.userId,
      platform: body.platform,
      platform_game_id: p.platform_game_id,
      pgn: p.pgn,
      white_username: p.white_username,
      black_username: p.black_username,
      white_rating: p.white_rating,
      black_rating: p.black_rating,
      result: p.result,
      time_control: p.time_control,
      start_time_secs: p.start_time_secs,
      increment_secs: p.increment_secs,
      opening_name: p.opening_name,
      player_color: p.player_color ?? 'white', // fallback; should always be set
      total_moves: p.total_moves,
      played_at: p.played_at,
    }));

  let inserted = 0;
  const insertErrors: string[] = [];
  if (toInsert.length > 0) {
    // Insert in batches of 100 to stay well under Supabase's payload limits.
    const BATCH = 100;
    for (let i = 0; i < toInsert.length; i += BATCH) {
      const slice = toInsert.slice(i, i + BATCH);
      const { error: insertErr, count } = await supabase
        .from('diagnosis_games')
        .insert(slice, { count: 'exact' });
      if (insertErr) {
        insertErrors.push(insertErr.message);
        console.error('[diagnosis/import] insert error:', insertErr);
      } else {
        inserted += count ?? slice.length;
      }
    }
  }

  return json({
    fetched: pgns.length,
    parsed: parsed.length,
    alreadyHad: existing.size,
    inserted,
    skipped: parsed.length - existing.size - inserted,
    errors: [...parseErrors, ...insertErrors],
  });
};

// ── Lichess fetcher ────────────────────────────────────────────────────────
// API: GET https://lichess.org/api/games/user/{username}
//   ?max=N&rated=true&opening=true&clocks=false&evals=false&literate=false
//   Accept: application/x-chess-pgn  → stream of concatenated PGNs

async function fetchLichessPgns(
  username: string,
  maxGames: number,
  perfType?: LichessPerfType,
): Promise<string[]> {
  const url = new URL(`https://lichess.org/api/games/user/${encodeURIComponent(username)}`);
  url.searchParams.set('max', String(maxGames));
  url.searchParams.set('rated', 'true');
  url.searchParams.set('opening', 'true');
  url.searchParams.set('clocks', 'true');
  url.searchParams.set('evals', 'false');
  url.searchParams.set('literate', 'false');
  if (perfType) url.searchParams.set('perfType', perfType);

  const res = await fetch(url, {
    headers: { Accept: 'application/x-chess-pgn' },
  });
  if (!res.ok) {
    if (res.status === 404) throw error(404, `Lichess user '${username}' not found`);
    throw error(502, `Lichess returned ${res.status}`);
  }
  const text = await res.text();
  return text.split(/(?=\[Event\s)/g).map(s => s.trim()).filter(Boolean);
}

// ── Chess.com fetcher ──────────────────────────────────────────────────────
// The chess.com public API does NOT support per-perfType filtering or game
// caps — you fetch monthly archives and filter client-side. We walk archives
// newest-first, pull each month's games, keep ones matching perfType (where
// time_class lines up directly with our bucket), and stop once we have
// enough. PGNs are extracted from each game object's `pgn` field.
//
// API surface:
//   GET /pub/player/{username}/games/archives  → { archives: ["url1", ...] }
//   GET each archive URL                       → { games: [{ pgn, time_class, rules, end_time, ... }] }

const CHESS_COM_UA = 'ConvertChess/1.0 (https://convertchess.com)';

async function fetchChessComPgns(
  username: string,
  maxGames: number,
  perfType?: LichessPerfType,
): Promise<string[]> {
  const lowered = username.toLowerCase();
  const archivesUrl = `https://api.chess.com/pub/player/${encodeURIComponent(lowered)}/games/archives`;

  const archivesRes = await fetch(archivesUrl, { headers: { 'User-Agent': CHESS_COM_UA } });
  if (!archivesRes.ok) {
    if (archivesRes.status === 404) throw error(404, `Chess.com user '${username}' not found`);
    throw error(502, `Chess.com returned ${archivesRes.status} listing archives`);
  }
  const { archives } = (await archivesRes.json()) as { archives: string[] };
  if (!archives || archives.length === 0) return [];

  // chess.com `time_class` values: 'bullet' | 'blitz' | 'rapid' | 'daily'.
  // Map our perfType to that vocabulary. 'classical' on Lichess ≈ 'daily'
  // on chess.com (correspondence). We skip variants (`rules !== 'chess'`).
  const wantTimeClass: string | null =
    !perfType                       ? null
    : perfType === 'classical'      ? 'daily'
    : perfType === 'correspondence' ? 'daily'
    : perfType; // bullet/blitz/rapid map 1:1

  const pgns: string[] = [];
  // Walk newest-first. Each archive URL ends in /YYYY/MM — they sort lexically
  // so descending alpha = descending chronologically.
  for (const archiveUrl of [...archives].reverse()) {
    if (pgns.length >= maxGames) break;
    const monthRes = await fetch(archiveUrl, { headers: { 'User-Agent': CHESS_COM_UA } });
    if (!monthRes.ok) continue; // skip a month if it 5xxs; don't fail the whole import
    const monthBody = (await monthRes.json()) as {
      games?: Array<{ pgn?: string; time_class?: string; rules?: string; end_time?: number }>;
    };
    const games = monthBody.games ?? [];
    // Latest-first within the month, since chess.com returns oldest-first.
    games.sort((a, b) => (b.end_time ?? 0) - (a.end_time ?? 0));
    for (const g of games) {
      if (pgns.length >= maxGames) break;
      if (!g.pgn) continue;
      if (g.rules && g.rules !== 'chess') continue; // skip 960, bughouse, etc.
      if (wantTimeClass && g.time_class !== wantTimeClass) continue;
      pgns.push(g.pgn);
    }
  }
  return pgns;
}

// PGN parsing lives in \$lib/server/diagnosisGames (shared with train-game).
