// The homepage cold-open: a fixed 5-position Safe-or-Blunder test that a
// first-time visitor plays before being asked to sign up.
//
// It is DELIBERATELY CURATED rather than sampled from the DB distribution:
//   • ~50/50 safe/blunder — the table is blunder-weighted, which would let a
//     visitor score well just by always guessing "blunder".
//   • Balanced across endgame types — every position here is an endgame
//     (ConvertChess is an endgame trainer), one each from rook / queen / pawn /
//     minor, so the intro (and any weakness read) isn't dominated by one type.
//   • At most one of any tactical motif.
// Every position below is a Stockfish-verified row copied from the
// `safe_or_blunder_drills` table (source id noted), so the ground truth is
// demonstrable — we only grade answers that have a concrete line to show.

// Bump when the five-position set changes, so analytics can segment results by
// exactly which positions a visitor saw.
export const INTRO_SET_VERSION = 'intro_v2_endgame';

export type IntroCategory = 'tactical-safety' | 'threat-awareness';

export interface IntroPosition {
  /** Source id in safe_or_blunder_drills (for traceability). */
  id: string;
  fen: string;
  /** The move the visitor is judging, as UCI + SAN. */
  proposedUci: string;
  proposedSan: string;
  /** Ground truth: is the proposed move safe? */
  isSafe: boolean;
  /** Coarse editorial bucket (not the raw DB motif tag). */
  category: IntroCategory;
  /**
   * Moves played back after the answer to reveal the truth: the proposed move
   * first, then (for blunders) the punishing continuation. All UCI, all legal
   * from `fen` in order — verified from the source drill.
   */
  reveal: string[];
  /** One-line, plain-language takeaway shown after the answer. */
  verdict: string;
}

export const INTRO_TEST: IntroPosition[] = [
  // 1 — BLUNDER · rook ending · pawn fork
  {
    id: '06hVz',
    fen: '8/4k3/4p3/6r1/2K2RP1/8/8/8 w - - 2 65',
    proposedUci: 'c4d4',
    proposedSan: 'Kd4',
    isSafe: false,
    category: 'tactical-safety',
    reveal: ['c4d4', 'e6e5', 'd4e4', 'e5f4'],
    verdict: 'Kd4 walks into e5+ — a pawn fork on the king and the rook. You can only save one.'
  },
  // 2 — BLUNDER · queen ending · skewer
  {
    id: '00WJN',
    fen: '5Q2/7K/8/8/4p2P/3kq3/8/8 b - - 1 53',
    proposedUci: 'e3g3',
    proposedSan: 'Qg3',
    isSafe: false,
    category: 'tactical-safety',
    reveal: ['e3g3', 'f8a3', 'd3d2', 'a3g3'],
    verdict: 'Qg3 allows Qa3+ — a skewer that wins the queen. The king has to step aside first.'
  },
  // 3 — SAFE · pawn ending · nothing breaks through
  {
    id: '00JzT',
    fen: '8/7p/6pK/5p2/4p3/1k4P1/5P1P/8 w - - 2 44',
    proposedUci: 'h2h4',
    proposedSan: 'h4',
    isSafe: true,
    category: 'threat-awareness',
    reveal: ['h2h4'],
    verdict: "h4 is safe — Black has no breakthrough and nothing on the board hangs."
  },
  // 4 — BLUNDER · pawn ending · king abandons the key pawn
  {
    id: '021cc',
    fen: '8/8/2p1k1p1/p2pP3/P2K1PP1/8/8/8 w - - 0 39',
    proposedUci: 'd4c5',
    proposedSan: 'Kc5',
    isSafe: false,
    category: 'threat-awareness',
    reveal: ['d4c5', 'g6g5', 'f4g5', 'e6e5'],
    verdict: 'Kc5 leaves e5 undefended. After …g5 fxg5 …Kxe5 Black wins the pawn and the ending.'
  },
  // 5 — SAFE · minor-piece ending · the passer can't be caught
  {
    id: '00LMb',
    fen: '8/8/1n4kP/1P3p2/3P1K2/2p1N3/8/8 w - - 4 49',
    proposedUci: 'h6h7',
    proposedSan: 'h7',
    isSafe: true,
    category: 'tactical-safety',
    reveal: ['h6h7'],
    verdict: "h7 is safe — the pawn is one step from queening and neither black piece can stop it."
  }
];
