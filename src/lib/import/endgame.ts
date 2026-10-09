// Endgame-phase detection for imported games.
//
// THE BOUNDARY (Phase 0). We do not try to define "when does the endgame
// begin" in a theoretically satisfying way — see docs/game-import-scoping.md.
// We use one unambiguous, consistent rule:
//
//     the endgame begins at the first ply where the total number of pieces
//     on the board (both kings included) is <= ENDGAME_PIECE_MAX.
//
// This is looser than the pool generators' <=10 ceiling on purpose: we want
// the position *as the players entered the endgame*, which is usually a trade
// that drops the count to 11–12, not the trimmed-down position a few moves
// later. It catches queen, rook, minor-piece and pawn endings and excludes
// essentially every real middlegame. It is arbitrary; it is not wrong,
// because for Phase 0 "consistent" is all that's required.

import { Chess } from 'chess.js';
import { classifyEndgame } from '$lib/endgame/categories';
import type { EndgameSweepCandidate, GameEndgameAnalysis, PlayerResult, RawGame } from './types';

export const ENDGAME_PIECE_MAX = 12;

/** Count pieces (letters) in the board field of a FEN. */
export function pieceCount(fen: string): number {
  return (fen.split(' ', 1)[0].match(/[a-zA-Z]/g) ?? []).length;
}

function playerResultFrom(game: RawGame, color: 'white' | 'black'): PlayerResult {
  if (game.winner === null) return 'draw';
  return game.winner === color ? 'win' : 'loss';
}

/**
 * Analyse one game for its endgame phase, from the given player's POV.
 * Returns { reachedEndgame: false } for games that never cross the boundary
 * and throws nothing — a malformed PGN yields reachedEndgame: false.
 */
export function analyzeGame(game: RawGame, playerUsername: string): GameEndgameAnalysis {
  const uname = playerUsername.trim().toLowerCase();
  const playerColor: 'white' | 'black' = game.white.toLowerCase() === uname ? 'white' : 'black';
  const playerResult = playerResultFrom(game, playerColor);
  const base: GameEndgameAnalysis = { game, playerColor, playerResult, reachedEndgame: false };

  let moves: ReturnType<Chess['history']>;
  try {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    moves = chess.history({ verbose: true });
  } catch {
    return base; // unparseable — skip, caller counts it
  }
  if (!Array.isArray(moves) || moves.length === 0) return base;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i] as any;
    const fenAfter: string | undefined = m.after;
    if (!fenAfter) continue;
    if (pieceCount(fenAfter) > ENDGAME_PIECE_MAX) continue;

    // First ply at or below the boundary — this is the entry.
    return {
      ...base,
      reachedEndgame: true,
      endgame: {
        fen: fenAfter,
        /** Position one ply earlier — so the replay can play `enteredVia` onto the board. */
        fenBefore: m.before,
        /** UCI of the move that crossed the boundary. */
        lastMoveUci: (m.from as string) + m.to + (m.promotion ?? ''),
        /** Half-moves played to reach `fen` — the `#ply` anchor for a game deep link. */
        ply: i + 1,
        moveNumber: Math.floor(i / 2) + 1,
        enteredVia: m.san,
        category: classifyEndgame(fenAfter),
        pieceCount: pieceCount(fenAfter),
        endgamePlies: moves.length - (i + 1),
      },
    };
  }
  return base;
}

/**
 * The endgame portion of a game as a move-by-move line, for the client-side
 * blunder sweep (see blunderScan.ts). Starts 2 plies BEFORE the endgame
 * boundary so the move that led into any early blunder is always available for
 * the replay's lead-in animation. Returns null if the game never reached an
 * endgame or the PGN won't parse.
 */
export function endgameLine(game: RawGame, playerUsername: string): EndgameSweepCandidate | null {
  const uname = playerUsername.trim().toLowerCase();
  const playerColor: 'white' | 'black' = game.white.toLowerCase() === uname ? 'white' : 'black';
  const playerResult = playerResultFrom(game, playerColor);

  let moves: any[];
  try {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    moves = chess.history({ verbose: true });
  } catch {
    return null;
  }
  if (!Array.isArray(moves) || moves.length < 2) return null;

  let entryIdx = -1;
  for (let i = 0; i < moves.length; i++) {
    if (moves[i]?.after && pieceCount(moves[i].after) <= ENDGAME_PIECE_MAX) { entryIdx = i; break; }
  }
  if (entryIdx < 0) return null;

  const start = Math.max(0, entryIdx - 2);
  const line = moves.slice(start).map((m, k) => {
    const idx = start + k; // 0-based half-move index; mover is White when even
    return {
      fen: m.before as string,
      uci: (m.from as string) + m.to + (m.promotion ?? ''),
      san: m.san as string,
      ply: idx, // half-moves played BEFORE this move (i.e. ply of `fen`)
      byPlayer: (idx % 2 === 0 ? 'white' : 'black') === playerColor,
    };
  });
  // Terminal position, so the scan can eval "after" the last move in `line`.
  line.push({
    fen: moves[moves.length - 1].after as string,
    uci: '', san: '', ply: moves.length, byPlayer: false,
  });

  return {
    game: {
      url: game.url,
      platform: game.platform,
      speed: game.speed,
      playedAt: game.playedAt,
      opponent: playerColor === 'white' ? game.black : game.white,
    },
    playerColor,
    playerResult,
    category: classifyEndgame(moves[entryIdx].after),
    entryPly: entryIdx,
    line,
  };
}
