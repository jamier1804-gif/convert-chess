// Shared types for Review your games: pulling a player's games, then
// grading every move with the browser's Stockfish.

export type Platform = 'lichess' | 'chesscom';
/** Where a reviewed game came from: a site, or a game played here against Maia. */
export type GameSource = Platform | 'maia';
export type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence';

/** A game as pulled from a platform, before any chess analysis. */
export interface RawGame {
  platform: GameSource;
  id: string;
  url: string;
  speed: Speed | null;
  rated: boolean;
  /** Full PGN (with headers). */
  pgn: string;
  /** Lowercased usernames as the platform reports them. */
  white: string;
  black: string;
  winner: 'white' | 'black' | null;
  playedAt: string | null;
  /** How the game ended. */
  termination: Termination;
  /** Engine score after each ply, when the site has already analysed the game (Lichess). */
  /** How to name the opponent on screen, when their username is not the right label (a Maia game). */
  opponentLabel?: string;
  /** Plies still inside known opening theory (Lichess reports this). */
  bookPlies?: number;
  analysis?: Array<{ eval?: number; mate?: number }>;
}

export type Termination = 'checkmate' | 'resignation' | 'timeout' | 'abandonment' | 'stalemate' | 'repetition' | 'agreement' | 'insufficient' | 'other';
export type Phase = 'opening' | 'middlegame' | 'endgame';

export type MoveClass = 'brilliant' | 'best' | 'excellent' | 'good' | 'book' | 'inaccuracy' | 'mistake' | 'blunder' | 'missedwin';

export interface ReviewedMove {
  /** 1-based half-move number. */
  ply: number;
  san: string;
  uci: string;
  color: 'w' | 'b';
  /** FEN after the move. */
  fen: string;
  /** Engine's preferred move from the position before, SAN and UCI. */
  bestSan: string | null;
  bestUci: string | null;
  /** White-POV centipawns after the move (mate clamped), and mate distance if any. */
  cp: number;
  mate: number | null;
  /** Win-percentage points the mover gave up, 0–100. */
  loss: number;
  cls: MoveClass;
  phase: Phase;
}
