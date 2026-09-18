// Account analysis orchestrator: username -> weakness diagnosis + the raw
// material for the client-side blunder sweep.
//
// This module is SERVER-SAFE — it must never import the engine (Stockfish /
// tablebase). Turning candidate lines into replay positions happens in the
// browser; see blunderScan.ts. See docs/game-import-scoping.md.

import { analyzeGame, endgameLine } from './endgame';
import { fetchLichessGames, type LichessFetchOpts } from './lichess';
import { fetchChesscomGames, type ChesscomFetchOpts } from './chesscom';
import { diagnoseEndgames, type AccountDiagnosis } from './diagnose';
import type { EndgameSweepCandidate, Platform, RawGame } from './types';

/**
 * A link to the original game that lands on the endgame-entry position, not
 * move 1. Lichess takes a `#<ply>` hash; Chess.com takes a `?move=<ply>` param
 * (ignored gracefully by older game pages).
 */
export function gameUrlAtPly(platform: Platform, url: string, ply: number): string {
  if (!ply) return url;
  if (platform === 'chesscom') return `${url}${url.includes('?') ? '&' : '?'}move=${ply}`;
  return `${url.split('#')[0]}#${ply}`;
}

/**
 * One account pull → the coarse endgame weakness diagnosis PLUS the endgame
 * portions of the player's lost/drawn games as move-by-move lines, for the
 * client to run its blunder sweep over (see blunderScan.ts). Replay positions
 * are NOT produced here — that needs the browser engine.
 */
export interface AccountAnalysis {
  username: string;
  platform: Platform;
  gamesPulled: number;
  reachedEndgame: number;
  diagnosis: AccountDiagnosis;
  /** Newest-first lost/drawn endgames for the client blunder sweep, capped. */
  sweepCandidates: EndgameSweepCandidate[];
}

export interface AnalyzeAccountOpts {
  platform?: Platform;
  /** Cap on sweep candidates returned (newest first). Default 24. */
  limit?: number;
  /** Forwarded to the platform fetcher (max games, speeds, since, …). */
  fetch?: LichessFetchOpts & ChesscomFetchOpts;
}

async function fetchGames(username: string, platform: Platform, opts: LichessFetchOpts & ChesscomFetchOpts): Promise<RawGame[]> {
  return platform === 'chesscom'
    ? fetchChesscomGames(username, opts)
    : fetchLichessGames(username, opts);
}

export async function analyzeAccount(
  username: string,
  opts: AnalyzeAccountOpts = {},
): Promise<AccountAnalysis> {
  const { platform = 'lichess', limit = 24, fetch: fetchOpts = {} } = opts;
  const games = await fetchGames(username, platform, fetchOpts);
  const analyses = games.map((g) => analyzeGame(g, username));

  const sweepCandidates = games
    .map((g) => endgameLine(g, username))
    .filter((c): c is EndgameSweepCandidate => !!c && c.playerResult !== 'win')
    .slice(0, limit);

  return {
    username: username.trim().toLowerCase(),
    platform,
    gamesPulled: games.length,
    reachedEndgame: analyses.filter((a) => a.reachedEndgame).length,
    diagnosis: diagnoseEndgames(analyses),
    sweepCandidates,
  };
}

// Real enforcement boundary for the free/Premium split on /api/analyze: which
// CATEGORIES of sweep candidate a caller receives, not just how many. Pulled
// out as a pure function (rather than inlined in the route) so it's testable
// without spinning up a request — see index.test.ts.
//
// Free responses only include candidates for the diagnosed weakest category;
// Premium gets every category. This used to be a client-side-only filter —
// the browser received every category's candidates either way and just
// chose not to sweep the extra ones with its local Stockfish, which meant
// the actual data behind "every category explained" was already sitting in
// a free response, inspectable and sweepable by a modified client. Scoping
// the response itself means a free client physically never receives the
// other categories' candidates.
/**
 * Cap sweepCandidates to `limit` (newest first — the array is already
 * ordered that way). Used to apply a tier's ANALYZE_GAME_LIMIT to an
 * analysis that was computed (or cached) at the max limit, so one cached
 * pull can correctly serve both free and Premium callers.
 */
export function sliceSweepCandidates(analysis: AccountAnalysis, limit: number): AccountAnalysis {
  return analysis.sweepCandidates.length <= limit
    ? analysis
    : { ...analysis, sweepCandidates: analysis.sweepCandidates.slice(0, limit) };
}

export function scopeSweepCandidatesForTier(
  analysis: AccountAnalysis,
  tier: 'free' | 'premium',
): AccountAnalysis {
  if (tier !== 'free' || !analysis.diagnosis.weakest) return analysis;
  const weakest = analysis.diagnosis.weakest;
  return {
    ...analysis,
    sweepCandidates: analysis.sweepCandidates.filter((c) => c.category === weakest),
  };
}

export { analyzeGame, endgameLine, ENDGAME_PIECE_MAX, pieceCount } from './endgame';
export { fetchLichessGames, parseNdjsonGames, lichessLineToRawGame } from './lichess';
export { fetchChesscomGames, chesscomGameToRawGame } from './chesscom';
export { diagnoseEndgames, pickWeakest, MIN_REACHED } from './diagnose';
// NB: blunderScan is browser-only (Stockfish/tablebase) — import it directly
// from '$lib/import/blunderScan', never re-exported here so the server's
// /api/analyze doesn't pull engine code into its bundle.
export type { AccountDiagnosis, CategoryDiagnosis, ModeRecommendation } from './diagnose';
export type * from './types';
