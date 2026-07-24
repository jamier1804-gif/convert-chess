// The homepage cold-open: a fixed 5-position Safe-or-Blunder test that a
// first-time visitor plays before being asked to sign up.
//
// It is DELIBERATELY CURATED rather than sampled from the DB distribution,
// for reasons we established analysing the real `safe_or_blunder_drills` table:
//   • ~50/50 safe/blunder — the table is 2:1 blunder-weighted, which would let
//     a visitor score well just by always guessing "blunder".
//   • Balanced coarse categories — the table is 35% forks; sampling raw would
//     make the intro (and any weakness read) fork-dominated.
//   • At most one fork.
// Every position below is a Stockfish-verified row copied from that table
// (source id noted), so the ground truth is demonstrable — we only grade
// answers that have a concrete refutation to show.

// Bump when the five-position set changes, so analytics can segment results by
// exactly which positions a visitor saw.
export const INTRO_SET_VERSION = 'intro_v1';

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
  // 1 — BLUNDER · threat awareness (missed back-rank mate)
  {
    id: '005wJ',
    fen: 'r3kb1r/ppqn1ppp/4pn2/1Q2Nb2/3P4/8/PP2PPPP/RNB1KB1R w KQkq - 4 9',
    proposedUci: 'e5d7',
    proposedSan: 'Nxd7',
    isSafe: false,
    category: 'threat-awareness',
    reveal: ['e5d7', 'c7c1'],
    verdict: 'Grabbing the knight allows Qxc1# — a back-rank mate. Meeting the threat mattered more than winning material.'
  },
  // 2 — SAFE · tactical safety
  {
    id: '000Pw_safe',
    fen: '6k1/5p1p/4p3/4q3/3nN3/2Q3P1/PP3P1P/6K1 w - - 2 37',
    proposedUci: 'c3d3',
    proposedSan: 'Qd3',
    isSafe: true,
    category: 'tactical-safety',
    reveal: ['c3d3'],
    verdict: "Qd3 is safe — the queen isn't attacked and no tactic hits it. Not every natural-looking move is a trap."
  },
  // 3 — BLUNDER · tactical safety (the one fork)
  {
    id: '002GQ',
    fen: '5rk1/5ppp/4p3/4N3/8/1Pn5/5PPP/5RK1 w - - 0 28',
    proposedUci: 'f1c1',
    proposedSan: 'Rc1',
    isSafe: false,
    category: 'tactical-safety',
    reveal: ['f1c1', 'c3e2', 'g1f1', 'e2c1'],
    verdict: 'Rc1 walks into Ne2+ — a knight fork on the king and the rook. You can only save one.'
  },
  // 4 — SAFE · threat awareness (quiet, solid retreat)
  {
    id: '01MaH_safe',
    fen: '1q5k/p4pp1/8/3p3n/6B1/P7/2QB1PPb/5K2 b - - 0 29',
    proposedUci: 'h5f6',
    proposedSan: 'Nf6',
    isSafe: true,
    category: 'threat-awareness',
    reveal: ['h5f6'],
    verdict: 'Nf6 is safe — the knight retreats and nothing hangs. Sometimes the quiet, solid move is exactly right.'
  },
  // 5 — BLUNDER · tactical safety (skewer)
  {
    id: '007tv',
    fen: 'r3k1nr/1pp2ppp/1pnp2q1/4p1B1/2B1P3/3P1Q1P/PPP2PP1/R4RK1 b kq - 0 11',
    proposedUci: 'g6g5',
    proposedSan: 'Qxg5',
    isSafe: false,
    category: 'tactical-safety',
    reveal: ['g6g5', 'f3f7', 'e8d8', 'f7f8', 'd8d7', 'f8a8'],
    verdict: 'Qxg5 grabs a bishop but allows Qxf7+, a skewer that wins the rook on a8. The capture was not safe.'
  }
];
