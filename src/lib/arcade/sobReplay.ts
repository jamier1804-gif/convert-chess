import { Chess } from 'chess.js';

export interface ReplayMove {
  san: string;
  uci: string;
}

export interface SobReplayDrill {
  fen: string;
  proposed_move_uci: string;
  proposed_move_san: string;
  continuation_moves_uci: string | null;
}

export interface ReplaySequence {
  moves: ReplayMove[];
  fens: string[];
}

function playUci(chess: Chess, uci: string) {
  const args: { from: string; to: string; promotion?: string } = {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
  };
  if (uci.length > 4) args.promotion = uci[4];
  return chess.move(args);
}

export function buildReplaySequence(drill: SobReplayDrill): ReplaySequence {
  const chess = new Chess(drill.fen);
  const moves: ReplayMove[] = [];
  const fens = [drill.fen];

  const proposed = playUci(chess, drill.proposed_move_uci);
  if (!proposed) return { moves, fens };
  moves.push({ san: drill.proposed_move_san || proposed.san, uci: drill.proposed_move_uci });
  fens.push(chess.fen());

  let continuation: string[] = [];
  try {
    const parsed = drill.continuation_moves_uci
      ? JSON.parse(drill.continuation_moves_uci)
      : [];
    if (Array.isArray(parsed)) continuation = parsed.filter((move): move is string => typeof move === 'string');
  } catch {
    continuation = [];
  }

  for (const uci of continuation) {
    const result = playUci(chess, uci);
    if (!result) break;
    moves.push({ san: result.san, uci });
    fens.push(chess.fen());
  }

  return { moves, fens };
}

/** True when the saved line stops with a pawn already one move from promotion. */
export function hasPromotionReadyPawn(fen: string): boolean {
  const board = new Chess(fen).board();
  return board[1].some((piece) => piece?.type === 'p' && piece.color === 'w')
    || board[6].some((piece) => piece?.type === 'p' && piece.color === 'b');
}

/**
 * Turn a short engine PV into a replay epilogue, but only if that PV actually
 * reaches promotion. Ordinary examples are not padded with unrelated moves.
 */
export function promotionEpilogue(fen: string, pv: string[], maxPlies = 6): ReplaySequence {
  const chess = new Chess(fen);
  const moves: ReplayMove[] = [];
  const fens = [fen];

  for (const uci of pv.slice(0, maxPlies)) {
    const result = playUci(chess, uci);
    if (!result) return { moves: [], fens: [fen] };
    moves.push({ san: result.san, uci });
    fens.push(chess.fen());
    if (result.promotion) return { moves, fens };
  }

  return { moves: [], fens: [fen] };
}
