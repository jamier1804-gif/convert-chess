// Attacking-side move selection for Hold the Draw.
//
// The problem this exists to solve: in an objectively drawn position every
// move is "best" as far as the eval is concerned, so an engine told only
// to play the top line just drifts — it shuffles around at 0.00 and hands
// the defender a free draw without ever testing them. That makes the mode
// pointless.
//
// So the attacker here does something the eval alone won't: among moves
// that DON'T throw the objective advantage (still the winning side's
// best, within a small slack), it prefers the move after which the FEWEST
// defender replies hold the draw. It actively steers toward the position
// where the defender is most likely to go wrong, which is exactly what a
// strong human does when grinding a "drawn" ending. Falls back to the
// plain best line when the reply-count scan can't separate the
// candidates.
//
// Nothing in here touches Skill Level / UCI_LimitStrength — that injects
// random blunders and would make the attacker hang material. This is
// full-strength play with a short movetime, same as Convert It's
// defender.

import { Chess } from 'chess.js';
import type { StockfishClient } from './stockfishClient';

export interface AttackerMoveOptions {
  movetimeMs?: number;
  // Movetime for each per-reply probe in the "how many defender moves
  // hold" scan. Kept much shorter than the main search — it runs once per
  // candidate attacker move, so the total cost is this times CANDIDATES.
  probeMovetimeMs?: number;
  // Steer toward the reply with the fewest holding defender moves (the
  // full-strength grinder). Off, the attacker picks at random among its
  // still-winning-enough candidates: same sound moves, but it no longer
  // hunts for the defender's weakest spot every turn. Default on.
  steer?: boolean;
  // With steer off: how to pick among those candidates (e.g. the move a
  // human would play, via Maia). Only ever given sound moves; uniform
  // random when absent or when it returns nothing usable.
  chooseAmong?: (ucis: string[]) => Promise<string | null>;
}

export interface AttackerMoveResult {
  uci: string | null;
  // White-positive centipawns for the position after the chosen move
  // (null for a mate line). The defender is always White in Hold the
  // Draw, so this is "how the defender stands" — the number the round's
  // did-they-crack check compares against the drawing bounds.
  whiteCp: number | null;
  // How many legal defender replies were judged to still hold, after the
  // chosen move. Lower is a harder test. -1 when the scan didn't run
  // (fallback to best line).
  defenderHolds: number;
}

// How many top attacker candidates to consider steering between.
const CANDIDATES = 4;
// A candidate attacker move is "still winning enough to consider" if its
// eval is within this of the best line's, from the attacker's side.
const EVAL_SLACK_CP = 60;
// How many defender replies to look at per candidate.
const REPLY_SCAN = 6;
// In the reply scan, a defender reply "holds" if the resulting
// White-positive eval is no worse than this for the defender. Wider than
// the round's real losing bound on purpose — the scan is a fast,
// shallow heuristic for "which move keeps the defender's task hardest",
// not the authoritative draw verdict.
const SCAN_HOLD_BOUND_CP = -110;

function childFen(fen: string, uci: string): string | null {
  try {
    const c = new Chess(fen);
    const mv = c.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length >= 5 ? uci[4] : 'q',
    });
    return mv ? c.fen() : null;
  } catch {
    return null;
  }
}

// A defender reply (child position is defender-to-move, so cp is already
// White-positive = defender's own perspective) counts as "held" for the
// scan when it isn't clearly losing.
function replyHolds(cp: number | null, mate: number | null): boolean {
  if (mate !== null) return mate > 0; // defender only "holds" if it isn't the one getting mated
  if (cp === null) return true;
  return cp >= SCAN_HOLD_BOUND_CP;
}

// `fen` is always attacker-to-move (Black, by Hold the Draw's stored
// convention). Returns the move to play plus the resulting defender-side
// eval and the reply-scan count.
export async function chooseAttackerMove(
  fen: string,
  stockfish: StockfishClient,
  opts: AttackerMoveOptions = {},
): Promise<AttackerMoveResult> {
  const movetimeMs = opts.movetimeMs ?? 700;
  const probeMovetimeMs = opts.probeMovetimeMs ?? 260;

  let lines;
  try {
    lines = await stockfish.analyze(fen, { movetimeMs, multipv: CANDIDATES });
  } catch {
    return { uci: null, whiteCp: null, defenderHolds: -1 };
  }
  if (!lines.length || !lines[0].uci) return { uci: null, whiteCp: null, defenderHolds: -1 };

  const best = lines[0];
  // Attacker is Black — a mate line for Black (mate < 0 in White-positive
  // terms) is as good as it gets, take it and skip the scan.
  if (best.mate !== null && best.mate < 0) {
    return { uci: best.uci, whiteCp: null, defenderHolds: -1 };
  }

  // Keep candidates that don't concede the win: within EVAL_SLACK_CP of
  // the best line, measured the way Black reads the board (more negative
  // is better).
  const bestCp = best.cp ?? 0;
  const candidates = lines.filter((l) => {
    if (!l.uci) return false;
    if (l.mate !== null) return l.mate < 0; // only keep mates that are for the attacker
    return l.cp !== null && l.cp <= bestCp + EVAL_SLACK_CP;
  });
  const shortlist = candidates.length ? candidates : [best];

  if (opts.steer === false) {
    const chosen = opts.chooseAmong
      ? await opts.chooseAmong(shortlist.map((l) => l.uci)).catch(() => null)
      : null;
    const pick = shortlist.find((l) => l.uci === chosen) ?? shortlist[Math.floor(Math.random() * shortlist.length)];
    return { uci: pick.uci ?? null, whiteCp: pick.cp ?? null, defenderHolds: -1 };
  }

  let chosen = shortlist[0];
  let chosenHolds = Number.POSITIVE_INFINITY;

  for (const cand of shortlist) {
    const child = cand.uci ? childFen(fen, cand.uci) : null;
    if (!child) continue;
    let holds = REPLY_SCAN;
    try {
      const replies = await stockfish.analyze(child, { movetimeMs: probeMovetimeMs, multipv: REPLY_SCAN });
      holds = replies.filter((r) => replyHolds(r.cp, r.mate)).length;
    } catch {
      /* keep the pessimistic default (all replies hold) — this candidate
         just won't look any better than best-line on a probe failure */
    }
    // Fewest holding replies wins; tie-break toward the eval Black prefers.
    const candCp = cand.cp ?? (cand.mate !== null && cand.mate < 0 ? -100000 : 0);
    const chosenCp = chosen.cp ?? (chosen.mate !== null && chosen.mate < 0 ? -100000 : 0);
    if (holds < chosenHolds || (holds === chosenHolds && candCp < chosenCp)) {
      chosen = cand;
      chosenHolds = holds;
    }
  }

  return {
    uci: chosen.uci ?? null,
    whiteCp: chosen.cp ?? null,
    defenderHolds: Number.isFinite(chosenHolds) ? chosenHolds : -1,
  };
}
