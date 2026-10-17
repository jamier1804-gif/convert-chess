// Server side of the game import: username → the endgame portions of the
// player's recent lost and drawn games, ready for the browser's mistake scan
// (blunderScan.ts). SERVER-SAFE: never import the engine here.

import { endgameLine } from './endgame';
import { fetchLichessGames } from './lichess';
import { fetchChesscomGames } from './chesscom';
import type { EndgameSweepCandidate, Platform, RawGame, Speed } from './types';

/** Time controls a player can choose to scan. */
export const PACK_SPEEDS = ['bullet', 'blitz', 'rapid'] as const;
export type PackSpeed = (typeof PACK_SPEEDS)[number];

// Lichess: 2–30 [a-zA-Z0-9_-]. Chess.com: 3–25, letters/digits/_/-. Union.
export const USERNAME_RE = /^[a-zA-Z0-9_-]{2,30}$/;

/** Games pulled per scan, newest first. Lichess streams ~10 games/s, so
 *  this keeps the pull under ~10s; a week's pack never needs more. */
const MAX_GAMES = 100;
/** Lost/drawn endgames handed to the browser scan. Its time budget is ~45s. */
export const MAX_CANDIDATES = 24;

export function asPackSpeeds(value: unknown): PackSpeed[] {
  if (!Array.isArray(value)) return [];
  return PACK_SPEEDS.filter((speed) => value.includes(speed));
}

export async function fetchRecentGames(username: string, platform: Platform, speeds: Speed[], signal?: AbortSignal): Promise<RawGame[]> {
  return platform === 'chesscom'
    ? fetchChesscomGames(username, { max: MAX_GAMES, speeds, maxArchives: 3, signal })
    : fetchLichessGames(username, { max: MAX_GAMES, speeds, signal });
}

export interface ImportedGames {
  gamesPulled: number;
  candidates: EndgameSweepCandidate[];
}

export async function importEndgameCandidates(
  username: string,
  platform: Platform,
  speeds: PackSpeed[],
  signal?: AbortSignal,
): Promise<ImportedGames> {
  const games = await fetchRecentGames(username, platform, speeds, signal);
  const candidates = games
    .map((game) => endgameLine(game, username))
    .filter((c): c is EndgameSweepCandidate => !!c && c.playerResult !== 'win')
    .slice(0, MAX_CANDIDATES);
  return { gamesPulled: games.length, candidates };
}

/** A link to the original game at the given half-move. */
export function gameUrlAtPly(platform: Platform, url: string, ply: number): string {
  if (!ply) return url;
  if (platform === 'chesscom') return `${url}${url.includes('?') ? '&' : '?'}move=${ply}`;
  return `${url.split('#')[0]}#${ply}`;
}
