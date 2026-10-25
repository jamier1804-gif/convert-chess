// Server side of the game import: username → the endgame portions of the
// player's recent games, ready for the browser's mistake scan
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

/** Games pulled per scan, newest first. The deeper history matters for
 * accounts with long stretches between qualifying late endgames. */
const MAX_GAMES = 200;
/** Endgames handed to the browser scan. Won games matter too: a player can
 * throw away a win, recover later, and still benefit from training the slip. */
export const MAX_CANDIDATES = 48;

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
): Promise<ImportedGames> {
  const games = await fetchRecentGames(username, platform, speeds);
  const candidates = games
    .map((game) => endgameLine(game, username))
    .filter((c): c is EndgameSweepCandidate => !!c)
    .slice(0, MAX_CANDIDATES);
  return { gamesPulled: games.length, candidates };
}

/** A link to the original game at the given half-move. */
export function gameUrlAtPly(platform: Platform, url: string, ply: number): string {
  if (!ply) return url;
  if (platform === 'chesscom') return `${url}${url.includes('?') ? '&' : '?'}move=${ply}`;
  return `${url.split('#')[0]}#${ply}`;
}
