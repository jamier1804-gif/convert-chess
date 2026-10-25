// Shared types for the game-import pipeline behind adaptive endgame focus:
// pull a player's recent games (server, $lib/import/lichess + chesscom), cut
// out each endgame portion (endgame.ts), and let
// the browser's engine find the move where it went wrong (blunderScan.ts).

import type { EndgameCategory } from '$lib/endgame/categories';

export type Platform = 'lichess' | 'chesscom';
export type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence';
export type PlayerResult = 'win' | 'draw' | 'loss';

/** A game as pulled from a platform, before any chess analysis. */
export interface RawGame {
  platform: Platform;
  /** Platform game id. */
  id: string;
  /** Canonical URL of the game on the source site. */
  url: string;
  speed: Speed | null;
  rated: boolean;
  /** Full PGN movetext (with headers). */
  pgn: string;
  /** Lowercased usernames as the platform reports them. */
  white: string;
  black: string;
  /** 'white' | 'black' | null (draw / unknown). */
  winner: 'white' | 'black' | null;
  /** ISO timestamp the game was played, when known. */
  playedAt: string | null;
}

/** Result of running one game through the endgame detector. */
export interface GameEndgameAnalysis {
  game: RawGame;
  playerColor: 'white' | 'black';
  playerResult: PlayerResult;
  /** True if the game ever reached the endgame boundary (see endgame.ts). */
  reachedEndgame: boolean;
  /** Populated only when reachedEndgame is true. */
  endgame?: {
    /** FEN at the moment the position crossed into endgame range. */
    fen: string;
    /** FEN one ply earlier — lets the replay animate `enteredVia` onto the board. */
    fenBefore: string;
    /** UCI of the move that brought the position into endgame range. */
    lastMoveUci: string;
    /** Half-moves played to reach `fen` (the `#ply` anchor for a game deep link). */
    ply: number;
    /** Full-move number at entry. */
    moveNumber: number;
    /** SAN of the move that brought the position into endgame range. */
    enteredVia: string;
    category: EndgameCategory;
    /** Pieces on the board at entry (kings included). */
    pieceCount: number;
    /** Plies played from the endgame entry to the end of the game. */
    endgamePlies: number;
  };
}

/** One move of a game's endgame portion (for the client-side blunder sweep). */
export interface EndgameLineMove {
  /** Position BEFORE this move is played. */
  fen: string;
  /** The move, UCI (empty string for the appended terminal position). */
  uci: string;
  san: string;
  /** Half-moves played to reach `fen`. */
  ply: number;
  /** True when it's the analysed player's move. */
  byPlayer: boolean;
}

/** A candidate game for the blunder sweep — its endgame portion as a line. */
export interface EndgameSweepCandidate {
  game: {
    url: string;
    platform: Platform;
    speed: Speed | null;
    playedAt: string | null;
    opponent?: string | null;
  };
  playerColor: 'white' | 'black';
  playerResult: PlayerResult;
  category: EndgameCategory;
  /** Half-move index where the position first crossed the ≤12-piece boundary. */
  entryPly: number;
  line: EndgameLineMove[];
}

/** Player-POV band a position sits in. */
export type EvalBand = 'winning' | 'holdable' | 'losing';

/** One position offered back to the player to replay. */
export interface ReplayableEndgame {
  fen: string;
  /** Position one ply before `fen` — the replay plays `lastMoveSan` onto it. */
  fenBefore: string;
  /** UCI + SAN of the move that led into this position. */
  lastMoveUci: string;
  lastMoveSan: string;
  /** Full-move number this position occurred at in the original game. */
  moveNumber: number;
  /** Half-moves into the game (deep-link anchor). */
  ply: number;
  /** Which site the game is from — decides the deep-link URL shape. */
  platform: Platform;
  category: EndgameCategory;

  // ── Blunder-scan fields (present only for sweep-derived positions) ──────
  /** What the player has to achieve: 'win' if they were winning here, 'draw' if holding. */
  target?: 'win' | 'draw';
  /** The band the position was in BEFORE the player's mistake. */
  bandBefore?: EvalBand;
  /** Player-POV centipawns before the mistake (null when tablebase-exact). */
  cpBefore?: number | null;
  /** The move the player actually played from `fen` that dropped the band. */
  blunderUci?: string;
  blunderSan?: string;
  /** Engine/tablebase best move from the same pre-blunder position. Stored so
   * the product can explain the repeated decision, not merely say "blunder". */
  bestMoveUci?: string;
  bestMoveSan?: string;
  /** Short engine continuation, converted to SAN for the scan report. */
  bestLineSan?: string[];
  /** How a holdable position was established. */
  verdictSource?: 'tablebase' | 'engine';
  /** Side the player had in the original game — the side they replay. */
  playerColor: 'white' | 'black';
  /** How the game originally ended for the player. */
  originalResult: PlayerResult;
  /** Plies of endgame play in the original game — a rough "how long you took". */
  originalPlies: number;
  /**
   * 'lost'    — a drawn or lost endgame (the primary case).
   * 'long-win' — an endgame the player nearly threw away but recovered and won.
   */
  tier: 'lost' | 'long-win';
  sourceUrl: string;
  speed: Speed | null;
  playedAt: string | null;
  /** Opponent username as reported by the source platform. */
  opponent?: string | null;
}

/** Why a lost/drawn endgame produced no replayable blunder. */
export type UnexplainedReason = 'already_behind' | 'slow_bleed';

/**
 * A lost/drawn endgame the sweep looked at but couldn't turn into a replay —
 * still worth telling the player about, honestly, instead of silently
 * dropping it. `already_behind`: never had a winning/holdable position in the
 * scanned window, so there was nothing to "let slip". `slow_bleed`: did have
 * an edge at some point, but it eroded over several moves rather than one.
 */
export interface UnexplainedLoss {
  category: EndgameCategory;
  reason: UnexplainedReason;
  originalResult: PlayerResult;
  sourceUrl: string;
  speed: Speed | null;
  playedAt: string | null;
  opponent?: string | null;
}
