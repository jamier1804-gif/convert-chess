// Shared engine→MomentInput builder. Runs the real engine on a (fen, playedMove)
// pair and assembles a faithful, line-grounded MomentInput for buildFactsDocument.
// Used by both the case generator (gen-cases.ts) and the groundedness harness
// (eval-groundedness.ts), so the facts under test are built one canonical way.

import { Chess } from 'chess.js';
import type { Engine } from './_engine.ts';
import { detectLineMotifs } from '../src/lib/chess/motifTagger.ts';
import type { MomentInput, MomentData, PvMove, MomentType } from '../src/lib/chess/factsDocument.ts';

export const DEFAULT_DEPTH = 18;
// Production (my-blunders / diagnosis buildPvData) slices PVs to 10. Configurable
// via MAX_PLIES env so we can A/B the line length (longer lines = more narration
// surface for both coach and verifier to hallucinate/miss). Default 10 = prod parity.
const MAX_PLIES = parseInt(process.env.MAX_PLIES || '10', 10);

export interface Built {
  moment: MomentInput;
  bestSans: string[];
  refSans: string[];
  motifsBest: string[];
  motifsRef: string[];
  evalBeforeCp: number;
  evalAfterCp: number;
}

export function toSan(fen: string, move: string): { san: string; fenAfter: string; captured: string | null } | null {
  try {
    const b = new Chess(fen);
    const m = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)
      ? b.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] as any })
      : b.move(move);
    if (!m) return null;
    return { san: m.san, fenAfter: b.fen(), captured: m.captured ?? null };
  } catch { return null; }
}

export function uciPvToSan(fen: string, pv: string[], maxPlies = MAX_PLIES): { san: string; captured: string | null; check: boolean }[] {
  const b = new Chess(fen);
  const out: { san: string; captured: string | null; check: boolean }[] = [];
  for (const u of pv.slice(0, maxPlies)) {
    try {
      const m = b.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] as any });
      if (!m) break;
      out.push({ san: m.san, captured: m.captured ?? null, check: m.san.includes('+') || m.san.includes('#') });
    } catch { break; }
  }
  return out;
}

const pvMoves = (plies: { san: string; captured: string | null; check: boolean }[]): PvMove[] =>
  plies.map(p => ({ move: p.san, eval: '', material_delta: '', in_check: p.check, captured_piece: p.captured }));

function moverCp(whiteCp: number | null, whiteMate: number | null, moverIsWhite: boolean): number {
  const sign = moverIsWhite ? 1 : -1;
  if (whiteMate != null) return sign * (whiteMate > 0 ? 10000 : -10000);
  return sign * (whiteCp ?? 0);
}

export const winPct = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

export function classify(swing: number, afterAbs: number): MomentType {
  if (afterAbs >= 9000 && swing < 0) return 'blunder';
  if (swing <= -300) return 'blunder';
  if (swing <= -150) return 'mistake';
  if (swing <= -50) return 'inaccuracy';
  return 'best';
}

export async function buildMoment(
  engine: Engine, fen: string, moveSan: string, player: 'user' | 'opponent', depth = DEFAULT_DEPTH,
): Promise<Built | null> {
  const moverIsWhite = fen.split(' ')[1] === 'w';
  const played = toSan(fen, moveSan);
  if (!played) return null;

  const before = await engine.analyse(fen, depth);
  const after = await engine.analyse(played.fenAfter, depth);

  const bestPlies = uciPvToSan(fen, before.pvUci);
  const refPlies = uciPvToSan(played.fenAfter, after.pvUci);

  const evalBeforeCp = moverCp(before.cp, before.mate, moverIsWhite);
  const evalAfterCp = moverCp(after.cp, after.mate, moverIsWhite);
  const swing = evalAfterCp - evalBeforeCp;
  const winChangePct = winPct(evalBeforeCp) - winPct(evalAfterCp);
  const momentType = classify(swing, Math.abs(evalAfterCp));

  const data: MomentData = {
    position_eval_before: '', played_move: played.san, played_move_captured_piece: played.captured,
    position_eval_after: '', best_move_pv: pvMoves(bestPlies), played_move_continuation: pvMoves(refPlies),
    null_move_threat: null, king_position: '', kingside_pawns_before: [], kingside_pawns_after: [],
  };
  const moment: MomentInput = {
    fen, fenAfter: played.fenAfter, moveNumber: parseInt(fen.split(' ')[5] || '1', 10),
    playerColor: moverIsWhite ? 'white' : 'black', player, momentType,
    evalBeforeCp, evalAfterCp, winChangePct: +winChangePct.toFixed(1), data,
  };
  const safe = (start: string, sans: string[]) => { try { return detectLineMotifs(start, sans).map(m => m.type); } catch { return []; } };
  return {
    moment, bestSans: bestPlies.map(p => p.san), refSans: refPlies.map(p => p.san),
    motifsBest: safe(fen, bestPlies.map(p => p.san)),
    motifsRef: safe(played.fenAfter, refPlies.map(p => p.san)),
    evalBeforeCp, evalAfterCp,
  };
}
