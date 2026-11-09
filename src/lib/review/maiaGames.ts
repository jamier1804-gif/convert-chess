// Games played against Maia, kept so they can be reviewed exactly like a game from Lichess or Chess.com: the Review page
// takes a RawGame and grades it with the same engine, report card and move list.

import { Chess } from 'chess.js';
import type { RawGame, Termination } from './types';

export interface MaiaGameRecord {
  /** Unique, and the id the Review page opens (`/review?maia=<id>`). */
  id: string;
  /** The finished game as PGN, with headers. */
  pgn: string;
  /** The side the player had. */
  color: 'white' | 'black';
  /** The level Maia played at. */
  elo: number;
  /** PGN result: 1-0, 0-1 or 1/2-1/2. */
  result: '1-0' | '0-1' | '1/2-1/2';
  termination: Termination;
  playedAt: string;
  /** What the opponent is called when it is not Maia: a game watched in Guess the Elo, reviewed from one side. */
  opponentName?: string;
}

/** Names used in the PGN and in the game list. The Review page treats "you" as the player. */
export const PLAYER_NAME = 'you';
export const maiaName = (elo: number) => `Maia ${elo}`;

const SESSION_KEY = 'cc-maia-games-session';
const STORE_KEY = 'cc-maia-games';
const KEEP = 20;

/** A game from this browser's saved list, shaped for the Review page. */
export function toRawGame(record: MaiaGameRecord): RawGame {
  const human = record.color === 'white';
  const opponent = record.opponentName ?? maiaName(record.elo);
  return {
    platform: 'maia',
    id: record.id,
    url: '',
    speed: null,
    rated: false,
    pgn: record.pgn,
    white: human ? PLAYER_NAME : opponent.toLowerCase(),
    black: human ? opponent.toLowerCase() : PLAYER_NAME,
    winner: record.result === '1-0' ? 'white' : record.result === '0-1' ? 'black' : null,
    playedAt: record.playedAt,
    termination: record.termination,
    opponentLabel: opponent,
  };
}

const parse = (text: string | null): MaiaGameRecord[] => {
  try {
    const list = JSON.parse(text ?? '[]');
    return Array.isArray(list) ? list.filter((r) => r && typeof r.id === 'string' && typeof r.pgn === 'string') : [];
  } catch {
    return [];
  }
};

const fromStorage = (storage: () => Storage, key: string): MaiaGameRecord[] => {
  try { return parse(storage().getItem(key)); } catch { return []; }
};

/** Saved games, newest first. A guest's games last for the tab; a signed-in or consenting player's last across visits. */
export function loadMaiaGames(): MaiaGameRecord[] {
  const byId = new Map<string, MaiaGameRecord>();
  for (const record of [...fromStorage(() => localStorage, STORE_KEY), ...fromStorage(() => sessionStorage, SESSION_KEY)]) byId.set(record.id, record);
  return [...byId.values()].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
}

/**
 * Remember a finished game. It always goes in this tab's session storage, so the Review page can open it straight away;
 * it is also kept across visits when the player's progress is being saved (`persist`).
 */
export function saveMaiaGame(record: MaiaGameRecord, persist: boolean): void {
  const add = (storage: Storage, key: string) => {
    const list = [record, ...parse(storage.getItem(key)).filter((r) => r.id !== record.id)].slice(0, KEEP);
    storage.setItem(key, JSON.stringify(list));
  };
  try { add(sessionStorage, SESSION_KEY); } catch { /* storage unavailable: the review link will say so */ }
  if (persist) { try { add(localStorage, STORE_KEY); } catch { /* optional */ } }
}

/** A new id for a game that just finished. */
export const newMaiaGameId = () => `maia-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/**
 * A game watched in Guess the Elo (SAN moves, both ratings), shaped so the Review page can grade it from one side.
 * The player on that side is shown as "You", the other as their colour and rating.
 */
export function watchedGameRecord(game: { id: string; moves: string; whiteElo: number; blackElo: number; winner: 'white' | 'black' | null }, side: 'white' | 'black'): MaiaGameRecord {
  const chess = new Chess();
  for (const san of game.moves.split(' ')) chess.move(san);
  const result = game.winner === 'white' ? '1-0' : game.winner === 'black' ? '0-1' : '1/2-1/2';
  chess.setHeader('Result', result);
  const termination: Termination = chess.isCheckmate() ? 'checkmate' : chess.isStalemate() ? 'stalemate' : game.winner ? 'resignation' : 'agreement';
  const other = side === 'white' ? 'black' : 'white';
  return {
    id: `watched-${game.id}-${side}`,
    pgn: chess.pgn(),
    color: side,
    elo: side === 'white' ? game.blackElo : game.whiteElo,
    result,
    termination,
    playedAt: new Date().toISOString(),
    opponentName: `${other === 'white' ? 'White' : 'Black'} ${other === 'white' ? game.whiteElo : game.blackElo}`,
  };
}
