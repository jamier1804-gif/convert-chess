// Concept-level diagnosis from verified turning points.
//
// The blunder sweep proves that each stored position changed eval band and
// now retains the engine/tablebase best move. This module compares the move
// played with that best move and names a habit only when the SAME observable
// decision appears in at least two different games. It deliberately makes no
// positional claims ("passive rook", "bad king") that the data cannot prove.

import { Chess, type Move, type PieceSymbol } from "chess.js";
import type { ReplayableEndgame } from "./types";

export type ForensicPattern =
  | "missed_check"
  | "missed_capture"
  | "pawn_before_king"
  | "king_before_rook"
  | "king_left_out"
  | "rook_left_out"
  | `piece_choice:${PieceSymbol}:${PieceSymbol}`;

export interface ForensicEvidence {
  position: ReplayableEndgame;
  playedSan: string;
  bestSan: string;
}

export interface ForensicFinding {
  pattern: ForensicPattern;
  headline: string;
  summary: string;
  prescription: string;
  count: number;
  totalVerified: number;
  evidence: ForensicEvidence[];
}

const PIECE_NAME: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

const PRIORITY: Partial<Record<ForensicPattern, number>> = {
  missed_check: 100,
  missed_capture: 90,
  pawn_before_king: 80,
  king_before_rook: 75,
  king_left_out: 70,
  rook_left_out: 65,
};

interface ComparedMove {
  evidence: ForensicEvidence;
  played: Move;
  best: Move;
}

function moveFrom(fen: string, uci: string | undefined): Move | null {
  if (!uci) return null;
  try {
    return new Chess(fen).move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : "q",
    });
  } catch {
    return null;
  }
}

function compare(position: ReplayableEndgame): ComparedMove | null {
  const played = moveFrom(position.fen, position.blunderUci);
  const best = moveFrom(position.fen, position.bestMoveUci);
  if (
    !played ||
    !best ||
    (played.from === best.from &&
      played.to === best.to &&
      played.promotion === best.promotion)
  ) {
    return null;
  }
  return {
    played,
    best,
    evidence: {
      position,
      playedSan: position.blunderSan || played.san,
      bestSan: position.bestMoveSan || best.san,
    },
  };
}

function patternsFor(item: ComparedMove): ForensicPattern[] {
  const out: ForensicPattern[] = [];
  const playedCheck =
    item.played.san.includes("+") || item.played.san.includes("#");
  const bestCheck = item.best.san.includes("+") || item.best.san.includes("#");
  if (bestCheck && !playedCheck) out.push("missed_check");
  if (item.best.captured && !item.played.captured) out.push("missed_capture");
  if (item.played.piece === "p" && item.best.piece === "k")
    out.push("pawn_before_king");
  if (item.played.piece === "k" && item.best.piece === "r")
    out.push("king_before_rook");
  if (item.best.piece === "k" && item.played.piece !== "k")
    out.push("king_left_out");
  if (item.best.piece === "r" && item.played.piece !== "r")
    out.push("rook_left_out");
  if (item.played.piece !== item.best.piece) {
    out.push(`piece_choice:${item.played.piece}:${item.best.piece}`);
  }
  return out;
}

function copyFor(
  pattern: ForensicPattern,
  count: number,
  total: number,
): Omit<ForensicFinding, "pattern" | "count" | "totalVerified" | "evidence"> {
  const proof = `In ${count} of your ${total} verified turning points`;
  if (pattern === "missed_check")
    return {
      headline: "You keep missing the forcing check.",
      summary: `${proof}, the engine’s best continuation began with check — and your move changed the result instead.`,
      prescription:
        "Before every critical endgame move, scan checks first, then captures, then threats.",
    };
  if (pattern === "missed_capture")
    return {
      headline: "You keep overlooking the forcing capture.",
      summary: `${proof}, a capture was the engine’s first move — and the non-capture you chose changed the result.`,
      prescription:
        "Use a checks-captures-threats scan before committing to a positional move.",
    };
  if (pattern === "pawn_before_king")
    return {
      headline: "You push a pawn before activating your king.",
      summary: `${proof}, you pushed a pawn when the engine’s best continuation started with the king.`,
      prescription:
        "Pause pawn moves until you have checked whether your king can improve first.",
    };
  if (pattern === "king_before_rook")
    return {
      headline: "You move the king when your rook needs activity.",
      summary: `${proof}, you moved the king when the engine’s best continuation started with the rook.`,
      prescription:
        "In rook endings, check active rook moves before making another king move.",
    };
  if (pattern === "king_left_out")
    return {
      headline: "Your king is arriving one move too late.",
      summary: `${proof}, the engine wanted a king move but you chose another piece and changed the result.`,
      prescription:
        "Treat the king as an active piece: check its improving moves before pawn pushes or exchanges.",
    };
  if (pattern === "rook_left_out")
    return {
      headline: "Your rook needs to become active sooner.",
      summary: `${proof}, the engine wanted a rook move but you chose another piece and changed the result.`,
      prescription:
        "Before defending passively, look for checks, attacks and ways to put the rook behind a passed pawn.",
    };
  const [, played, best] = pattern.split(":") as [
    string,
    PieceSymbol,
    PieceSymbol,
  ];
  return {
    headline: `At the critical moment, you choose the ${PIECE_NAME[played]} instead of the ${PIECE_NAME[best]}.`,
    summary: `${proof}, you moved your ${PIECE_NAME[played]} when the engine’s best continuation started with the ${PIECE_NAME[best]}.`,
    prescription: `Add candidate moves with the ${PIECE_NAME[best]} before committing to the first ${PIECE_NAME[played]} move you see.`,
  };
}

/** Return one defensible recurring habit, or null rather than inventing one. */
export function diagnoseForensicPattern(
  positions: readonly ReplayableEndgame[],
): ForensicFinding | null {
  const compared = positions
    .filter((p) => p.tier === "lost")
    .map(compare)
    .filter((p): p is ComparedMove => p != null);
  if (compared.length < 2) return null;

  const groups = new Map<ForensicPattern, ComparedMove[]>();
  for (const item of compared) {
    for (const pattern of patternsFor(item)) {
      const values = groups.get(pattern) ?? [];
      values.push(item);
      groups.set(pattern, values);
    }
  }

  const winner = [...groups.entries()]
    .filter(([, values]) => values.length >= 2)
    .sort(
      ([a, av], [b, bv]) =>
        bv.length - av.length || (PRIORITY[b] ?? 10) - (PRIORITY[a] ?? 10),
    )[0];
  if (!winner) return null;

  const [pattern, values] = winner;
  return {
    pattern,
    count: values.length,
    totalVerified: compared.length,
    evidence: values.map((v) => v.evidence),
    ...copyFor(pattern, values.length, compared.length),
  };
}
