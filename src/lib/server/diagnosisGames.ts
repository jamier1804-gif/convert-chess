// Shared diagnosis-game plumbing: PGN header parsing and the lite-scan
// analyse-and-persist step. Used by /api/diagnosis/import (bulk platform
// fetch), /api/diagnosis/analyse (one already-imported game), and
// /api/diagnosis/train-game (single PGN pushed from the game-review page).
//
// Lives in $lib/server because +server.ts files only allow HTTP-method
// exports, and because two endpoints sharing copy-pasted parsing is how the
// "Chess.com in Site vs Link" class of bug happens twice.

import { Chess } from 'chess.js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { liteScanGame } from './liteScan';

export interface ParsedGame {
  pgn: string;
  platform_game_id: string;
  white_username: string;
  black_username: string;
  white_rating: number | null;
  black_rating: number | null;
  result: string;
  time_control: string | null;
  start_time_secs: number | null;
  increment_secs: number | null;
  opening_name: string | null;
  player_color: 'white' | 'black' | null;
  total_moves: number;
  played_at: string | null;
}

export function parseGame(pgn: string, importerUsername: string): ParsedGame | null {
  const get = (tag: string) => pgn.match(new RegExp(`\\[${tag}\\s+"([^"]*)"\\]`))?.[1] ?? '';
  const parseRating = (s: string): number | null => {
    const n = parseInt(s, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  // Lichess puts the game URL in `Site`; chess.com puts the literal string
  // "Chess.com" in `Site` and the URL in `Link`. Prefer `Link` when present
  // so we always get a unique ID rather than the platform name.
  const link = get('Link');
  const site = get('Site');
  const idSource = link || site; // e.g. "https://lichess.org/abcdef12" or "https://www.chess.com/game/live/123"
  const platformGameId = idSource.split('/').pop()?.trim() || '';
  if (!platformGameId || /^[A-Za-z.]+$/.test(platformGameId)) {
    // Guard against parsing "Chess.com" / "Lichess" as an id when neither
    // header carries a URL — skip the game rather than collide on insert.
    return null;
  }

  const white = get('White') || '?';
  const black = get('Black') || '?';
  const result = get('Result') || '*';
  const utcDate = get('UTCDate');
  const utcTime = get('UTCTime');
  const playedAt = isoFromUtc(utcDate, utcTime);

  // Player color: case-insensitive comparison against the importer's username.
  // If neither side matches, leave null and let the caller decide.
  const wu = white.toLowerCase();
  const bu = black.toLowerCase();
  const iu = importerUsername.toLowerCase();
  let playerColor: 'white' | 'black' | null = null;
  if (wu === iu) playerColor = 'white';
  else if (bu === iu) playerColor = 'black';

  // Count moves precisely with chess.js. Fall back to 0 if PGN is corrupt.
  let totalMoves = 0;
  try {
    const c = new Chess();
    c.loadPgn(pgn);
    totalMoves = c.history().length;
  } catch {
    totalMoves = 0;
  }

  const timeControl = get('TimeControl') || null;
  const tc = parseTimeControl(timeControl);

  return {
    pgn,
    platform_game_id: platformGameId,
    white_username: white,
    black_username: black,
    white_rating: parseRating(get('WhiteElo')),
    black_rating: parseRating(get('BlackElo')),
    result,
    time_control: timeControl,
    start_time_secs: tc.start,
    increment_secs: tc.increment,
    opening_name: get('Opening') || null,
    player_color: playerColor,
    total_moves: totalMoves,
    played_at: playedAt,
  };
}

// PGN TimeControl tag → start seconds + increment seconds.
// Common formats: "300+3" (5 min + 3s inc), "180" (3 min, no inc), "-" (unknown),
// "1/86400" (correspondence — treat as null).
export function parseTimeControl(tc: string | null): { start: number | null; increment: number | null } {
  if (!tc || tc === '-' || tc.includes('/')) return { start: null, increment: null };
  const m = tc.match(/^(\d+)(?:\+(\d+))?$/);
  if (!m) return { start: null, increment: null };
  const start = parseInt(m[1], 10);
  const increment = m[2] !== undefined ? parseInt(m[2], 10) : 0;
  return {
    start: Number.isFinite(start) && start > 0 ? start : null,
    increment: Number.isFinite(increment) && increment >= 0 ? increment : null,
  };
}

export function isoFromUtc(date: string, time: string): string | null {
  if (!date) return null;
  // Lichess: UTCDate "2024.03.15", UTCTime "14:32:01"
  const [y, m, d] = date.split('.');
  if (!y || !m || !d) return null;
  const t = time || '00:00:00';
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T${t}Z`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

export interface AnalyseGameRow {
  id: string;
  pgn: string;
  player_color: 'white' | 'black';
  start_time_secs: number | null;
  increment_secs: number | null;
}

export interface AnalyseOutcome {
  moments: number;
  blunderCountUser: number;
  mistakeCountUser: number;
  inaccuracyCountUser: number;
  accuracyUser: number | null;
  accuracyOpp: number | null;
  totalMoves: number;
  durationMs: number;
}

// Lite-scan one diagnosis game and persist the results: replaces the game's
// diagnosis_moments (idempotent under retries) and stamps the summary stats +
// analysed_at on the game row. Throws on scan or DB failure.
export async function analyseDiagnosisGame(
  supabase: SupabaseClient,
  game: AnalyseGameRow,
  userId: string,
): Promise<AnalyseOutcome> {
  const startedAt = Date.now();
  const scan = await liteScanGame(game.pgn, game.player_color, {
    startSecs: game.start_time_secs ?? null,
    incrementSecs: game.increment_secs ?? null,
  });
  const durationMs = Date.now() - startedAt;

  // Always delete prior moments for this game before re-inserting. Makes the
  // operation idempotent under retries / double-calls.
  const { error: delErr } = await supabase
    .from('diagnosis_moments')
    .delete()
    .eq('game_id', game.id);
  if (delErr) {
    console.warn('[diagnosisGames] failed to clear prior moments:', delErr.message);
  }

  if (scan.moments.length > 0) {
    const rows = scan.moments.map(m => ({
      game_id: game.id,
      user_id: userId,
      move_number: m.move_number,
      player: m.player,
      played_move: m.played_move,
      best_move: m.best_move,
      moment_type: m.moment_type,
      eval_before_cp: m.eval_before_cp,
      eval_after_cp: m.eval_after_cp,
      win_change_pct: m.win_change_pct,
      game_phase: m.game_phase,
      position_state: m.position_state,
      fen_before: m.fen_before,
      tags: m.tags,
      time_spent_secs: m.time_spent_secs,
      clock_remaining_secs: m.clock_remaining_secs,
    }));
    const { error: insertErr } = await supabase.from('diagnosis_moments').insert(rows);
    if (insertErr) throw new Error(`moments insert failed: ${insertErr.message}`);
  }

  const { error: updateErr } = await supabase
    .from('diagnosis_games')
    .update({
      accuracy_user: scan.accuracy_user,
      accuracy_opp: scan.accuracy_opp,
      blunder_count_user: scan.blunder_count_user,
      mistake_count_user: scan.mistake_count_user,
      inaccuracy_count_user: scan.inaccuracy_count_user,
      analysed_at: new Date().toISOString(),
    })
    .eq('id', game.id)
    .eq('user_id', userId);
  if (updateErr) throw new Error(`game update failed: ${updateErr.message}`);

  return {
    moments: scan.moments.length,
    blunderCountUser: scan.blunder_count_user,
    mistakeCountUser: scan.mistake_count_user,
    inaccuracyCountUser: scan.inaccuracy_count_user,
    accuracyUser: scan.accuracy_user,
    accuracyOpp: scan.accuracy_opp,
    totalMoves: scan.total_moves,
    durationMs,
  };
}
