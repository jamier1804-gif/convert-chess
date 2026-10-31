import type { RoundFormat } from '$lib/journey/rating';

/** One position in a graded session, as the server deals it. */
export interface SessionPosition {
  index: number;
  id: string;
  fen: string;
  sideToPlay: 'white' | 'black';
  goal: 'win' | 'draw' | 'mate' | 'promote' | 'win-pawn';
  theme: string;
  skillId: string;
  /**
   * Puzzle-style start: open on this position and play the opponent's move
   * into `fen`. Display only; grading starts from `fen`.
   */
  setup?: { fen: string; uci: string } | null;
  /** Moves already played here (both sides), when resuming after a reload. */
  line?: string[];
  /** How the round is played (see RoundFormat); absent means a full play-out. */
  format?: RoundFormat;
  /** A safe-or-blunder round's arrowed move. */
  candidate?: { uci: string; san: string } | null;
  /** A quick convert or hold: passes after this many moves. */
  keepMoves?: number | null;
}
