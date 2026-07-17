// Server-side lite-scan analysis. Walks every move of a PGN with the shared
// Stockfish engine, computes eval/win% per ply, classifies interesting moments
// (blunder / mistake / inaccuracy / miss), and returns rows ready to insert
// into diagnosis_games + diagnosis_moments.
//
// Two-pass design:
//   Pass 1 — every move at low depth (fast scan). Computes the eval timeline.
//   Pass 2 — confirm candidates at moderate depth. Eliminates false-positive
//            classifications from the shallow first pass.
//
// All output is from the USER's perspective. `playerColor` tells us which side
// the user played; the other side is the opponent.

import { Chess } from 'chess.js';
import { getEngine, type EngineResult } from './stockfishPool';
import { tagMoment, type Tag } from './blunderTagger';

// Same thresholds as the client-side classifier in my-blunders/+page.svelte.
// Win% loss thresholds (sigmoid-based, see winChance below).
const BLUNDER_THRESHOLD    = 22;   // ≥22% win-prob loss
const MISTAKE_THRESHOLD    = 12;
const INACCURACY_THRESHOLD = 6;

// Centipawn floors — when win-prob is insensitive at extremes (already won/lost),
// fall back to raw cp loss. ≥150cp drop is never better than 'mistake'; ≥80cp
// never better than 'inaccuracy'.
const CP_MISTAKE_FLOOR    = 150;
const CP_INACCURACY_FLOOR = 80;

const PASS1_DEPTH = 8;     // fast scan — ~50ms per position
const PASS1_TIMEOUT = 800; // safety cap
const PASS2_DEPTH = 14;    // confirmation pass for candidates
const PASS2_TIMEOUT = 3000;

const MOMENT_TYPES = ['blunder', 'mistake', 'inaccuracy', 'miss'] as const;
export type MomentType = (typeof MOMENT_TYPES)[number];

export interface LiteScanMoment {
  move_number: number;
  player: 'user' | 'opponent';
  played_move: string;            // SAN
  best_move: string | null;       // SAN
  moment_type: MomentType;
  eval_before_cp: number;         // white's POV
  eval_after_cp: number;
  win_change_pct: number;         // positive = mover lost win%
  game_phase: 'opening' | 'middlegame' | 'endgame';
  position_state: 'winning' | 'equal' | 'losing';  // user POV pre-move
  fen_before: string;
  tags: Tag[];
  time_spent_secs: number | null;
  clock_remaining_secs: number | null;
}

export interface LiteScanResult {
  total_moves: number;
  accuracy_user: number;
  accuracy_opp: number;
  blunder_count_user: number;
  mistake_count_user: number;
  inaccuracy_count_user: number;
  moments: LiteScanMoment[];
}

export async function liteScanGame(
  pgn: string,
  playerColor: 'white' | 'black',
  timeControl?: { startSecs: number | null; incrementSecs: number | null },
): Promise<LiteScanResult> {
  const chess = new Chess();
  try { chess.loadPgn(pgn); } catch (e: any) {
    throw new Error(`PGN parse failed: ${e?.message ?? e}`);
  }
  const moves = chess.history({ verbose: true });
  if (moves.length === 0) {
    return { total_moves: 0, accuracy_user: 0, accuracy_opp: 0, blunder_count_user: 0, mistake_count_user: 0, inaccuracy_count_user: 0, moments: [] };
  }

  // Extract per-ply clock data from the PGN's %clk comments, if present.
  // clockAfterByPly[i] = seconds remaining for the side that moved on ply i,
  // right after they moved. timeSpentByPly[i] = how long they thought.
  const { clockAfterByPly, timeSpentByPly } = extractClockTimeline(
    pgn,
    moves.length,
    timeControl?.startSecs ?? null,
    timeControl?.incrementSecs ?? null,
  );

  // Per-side average time-spent (skipping the first move per side which is
  // usually a memorised opening response and noisy). Used by the tagger to
  // detect "rushed" moves — significantly faster than this game's own pace.
  const avgTimeBySide = computeAvgTimePerSide(timeSpentByPly);

  const engine = getEngine();

  // ── Pass 1 — eval every position (before+after each move) ─────────────────
  // We collect FENs once, then run the engine on each unique FEN.
  const walker = new Chess();
  const fens: string[] = [walker.fen()]; // position before move 0 = start
  for (const m of moves) {
    walker.move(m.san);
    fens.push(walker.fen());
  }
  // fens[i] = position BEFORE the i-th half-move. fens[fens.length-1] = final.

  const pass1: Array<{ cp: number; bestmoveUci: string | null }> = [];
  for (const fen of fens) {
    try {
      const r = await engine.analyse(fen, { depth: PASS1_DEPTH, multiPV: 1, timeoutMs: PASS1_TIMEOUT });
      pass1.push({ cp: scoreToCp(r), bestmoveUci: bestmoveUciFromResult(r) });
    } catch (e: any) {
      console.warn('[liteScan] pass1 engine error:', e?.message ?? e);
      pass1.push({ cp: 0, bestmoveUci: null });
    }
  }
  // pass1[i] is from side-to-move POV at fens[i]. Normalise to white-POV here
  // for uniform comparisons downstream.
  const whitePovBefore = pass1.map((r, i) => {
    const stm = sideToMove(fens[i]);
    return stm === 'w' ? r.cp : -r.cp;
  });

  // ── Classify each ply ─────────────────────────────────────────────────────
  // Candidates flagged here get a Pass 2 confirmation at deeper depth before
  // we commit them as moments.
  const playerCode: 'w' | 'b' = playerColor === 'white' ? 'w' : 'b';
  const candidates: Array<{
    plyIdx: number;
    moveNumber: number;
    san: string;
    fenBefore: string;
    fenAfter: string;
    isUserMove: boolean;
    moverCode: 'w' | 'b';
    bestmoveUci: string | null;
    quickWinChange: number;
  }> = [];

  // For accuracy: accumulate win% loss per side across ALL moves (not just key).
  let userWinLossTotal = 0;
  let userMoveCount = 0;
  let oppWinLossTotal = 0;
  let oppMoveCount = 0;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const fenBefore = fens[i];
    const fenAfter = fens[i + 1];
    const moverCode = sideToMove(fenBefore);
    const isUserMove = moverCode === playerCode;

    // Checkmating moves are by definition optimal — never classifiable as
    // any kind of mistake. They also break the cp-based comparison because
    // Stockfish on the resulting mated position returns no PV.
    const isCheckmate = m.san.endsWith('#');
    if (isCheckmate) continue;

    // Win% from mover's POV before and after.
    const cpBeforeWhite = whitePovBefore[i];
    const cpAfterWhite = whitePovBefore[i + 1];
    const cpBeforeMover = moverCode === 'w' ? cpBeforeWhite : -cpBeforeWhite;
    const cpAfterMover  = moverCode === 'w' ? cpAfterWhite  : -cpAfterWhite;

    const winBefore = winChance(cpBeforeMover);
    const winAfter  = winChance(cpAfterMover);
    const winLoss   = Math.max(0, winBefore - winAfter); // positive = mover lost win%

    if (isUserMove) { userWinLossTotal += winLoss; userMoveCount++; }
    else            { oppWinLossTotal  += winLoss; oppMoveCount++; }

    // Flag candidates: any move that lost ≥ INACCURACY_THRESHOLD, or shows a
    // big cp drop. These get Pass 2 confirmation.
    const cpDrop = cpBeforeMover - cpAfterMover;
    if (winLoss >= INACCURACY_THRESHOLD || cpDrop >= CP_INACCURACY_FLOOR) {
      candidates.push({
        plyIdx: i,
        moveNumber: Math.floor(i / 2) + 1,
        san: m.san,
        fenBefore,
        fenAfter,
        isUserMove,
        moverCode,
        bestmoveUci: pass1[i].bestmoveUci,
        quickWinChange: winLoss,
      });
    }
  }

  // ── Pass 2 — confirm each candidate at deeper depth ───────────────────────
  const confirmedMoments: LiteScanMoment[] = [];

  for (const c of candidates) {
    let cpBeforeWhite: number;
    let cpAfterWhite: number;
    let bestmoveUci: string | null;
    try {
      const before = await engine.analyse(c.fenBefore, { depth: PASS2_DEPTH, multiPV: 1, timeoutMs: PASS2_TIMEOUT });
      const after  = await engine.analyse(c.fenAfter,  { depth: PASS2_DEPTH, multiPV: 1, timeoutMs: PASS2_TIMEOUT });
      const stmBefore = sideToMove(c.fenBefore);
      const stmAfter  = sideToMove(c.fenAfter);
      cpBeforeWhite = stmBefore === 'w' ? scoreToCp(before) : -scoreToCp(before);
      cpAfterWhite  = stmAfter  === 'w' ? scoreToCp(after)  : -scoreToCp(after);
      bestmoveUci   = bestmoveUciFromResult(before);
    } catch (e: any) {
      console.warn('[liteScan] pass2 engine error:', e?.message ?? e);
      continue;
    }

    const cpBeforeMover = c.moverCode === 'w' ? cpBeforeWhite : -cpBeforeWhite;
    const cpAfterMover  = c.moverCode === 'w' ? cpAfterWhite  : -cpAfterWhite;
    const winLoss = Math.max(0, winChance(cpBeforeMover) - winChance(cpAfterMover));
    const cpDrop = cpBeforeMover - cpAfterMover;

    const momentType = classify(winLoss, cpDrop);
    if (!momentType) continue;

    // Resolve best move UCI → SAN.
    let bestMoveSan: string | null = null;
    if (bestmoveUci) {
      try {
        const tmp = new Chess(c.fenBefore);
        const mv = tmp.move({
          from: bestmoveUci.slice(0, 2),
          to: bestmoveUci.slice(2, 4),
          promotion: bestmoveUci[4] as any,
        } as any);
        bestMoveSan = mv?.san ?? null;
      } catch {}
    }

    // User-POV context.
    const userCpBefore = playerCode === 'w' ? cpBeforeWhite : -cpBeforeWhite;
    const positionState: 'winning' | 'equal' | 'losing' =
      userCpBefore >= 200 ? 'winning'
        : userCpBefore <= -200 ? 'losing'
        : 'equal';
    const gamePhase: 'opening' | 'middlegame' | 'endgame' =
      c.moveNumber <= 10 ? 'opening'
        : c.moveNumber <= 30 ? 'middlegame'
        : 'endgame';

    // Compute tactical tags from the position pair.
    const tags = tagMoment({
      fenBefore: c.fenBefore,
      fenAfter: c.fenAfter,
      playedSan: c.san,
      bestSan: bestMoveSan,
      // tagMoment's legacy field names are explicitly White-POV here.
      evalBeforeCp: cpBeforeWhite,
      evalAfterCp: cpAfterWhite,
      moverColor: c.moverCode,
      clockRemainingSecs: clockAfterByPly[c.plyIdx],
      timeSpentSecs: timeSpentByPly[c.plyIdx],
      avgTimeSpentSecs: avgTimeBySide[c.moverCode],
      startTimeSecs: timeControl?.startSecs ?? null,
    });

    confirmedMoments.push({
      move_number: c.moveNumber,
      player: c.isUserMove ? 'user' : 'opponent',
      played_move: c.san,
      best_move: bestMoveSan,
      moment_type: momentType,
      eval_before_cp: Math.round(cpBeforeWhite),
      eval_after_cp: Math.round(cpAfterWhite),
      win_change_pct: Number(winLoss.toFixed(2)),
      game_phase: gamePhase,
      position_state: positionState,
      fen_before: c.fenBefore,
      tags,
      time_spent_secs: timeSpentByPly[c.plyIdx],
      clock_remaining_secs: clockAfterByPly[c.plyIdx],
    });
  }

  const blunderCountUser    = confirmedMoments.filter(m => m.player === 'user' && m.moment_type === 'blunder').length;
  const mistakeCountUser    = confirmedMoments.filter(m => m.player === 'user' && m.moment_type === 'mistake').length;
  const inaccuracyCountUser = confirmedMoments.filter(m => m.player === 'user' && m.moment_type === 'inaccuracy').length;

  return {
    total_moves: moves.length,
    accuracy_user: lichessAccuracy(userMoveCount > 0 ? userWinLossTotal / userMoveCount : 0),
    accuracy_opp: lichessAccuracy(oppMoveCount > 0 ? oppWinLossTotal / oppMoveCount : 0),
    blunder_count_user: blunderCountUser,
    mistake_count_user: mistakeCountUser,
    inaccuracy_count_user: inaccuracyCountUser,
    moments: confirmedMoments,
  };
}

// ── helpers ────────────────────────────────────────────────────────────────

function classify(winLoss: number, cpDrop: number): MomentType | null {
  if (winLoss >= BLUNDER_THRESHOLD) return 'blunder';
  if (winLoss >= MISTAKE_THRESHOLD || (cpDrop >= CP_MISTAKE_FLOOR && winLoss >= INACCURACY_THRESHOLD)) return 'mistake';
  if (winLoss >= INACCURACY_THRESHOLD || (cpDrop >= CP_INACCURACY_FLOOR && winLoss > 0)) return 'inaccuracy';
  return null;
}

// Pull every [%clk h:mm:ss[.f]] annotation from a PGN, in order. The Nth
// match corresponds to the Nth half-move (ply). For ply i we know how much
// time the mover had AFTER moving; combined with the previous reading for
// the same side (or the game's start time for the first move per side) and
// the increment, we can derive how long they thought on the move.
function extractClockTimeline(
  pgn: string,
  plyCount: number,
  startSecs: number | null,
  incrementSecs: number | null,
): { clockAfterByPly: Array<number | null>; timeSpentByPly: Array<number | null> } {
  const clockAfterByPly: Array<number | null> = new Array(plyCount).fill(null);
  const timeSpentByPly: Array<number | null> = new Array(plyCount).fill(null);

  const re = /\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(pgn)) !== null && i < plyCount) {
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const s = parseFloat(m[3]);
    if (!Number.isFinite(h) || !Number.isFinite(min) || !Number.isFinite(s)) { i++; continue; }
    clockAfterByPly[i] = h * 3600 + min * 60 + s;
    i++;
  }

  // Need an increment value to subtract back out. If unknown, assume 0.
  const inc = incrementSecs ?? 0;
  // Per-side previous clock starts at the game's start time (or unknown).
  let prev: { w: number | null; b: number | null } = {
    w: startSecs ?? null,
    b: startSecs ?? null,
  };
  for (let ply = 0; ply < plyCount; ply++) {
    const side: 'w' | 'b' = ply % 2 === 0 ? 'w' : 'b';
    const after = clockAfterByPly[ply];
    const before = prev[side];
    if (after !== null && before !== null) {
      // Time used = clock before − clock after + increment they just earned.
      // Clamp to ≥0 to absorb rounding artefacts.
      const spent = Math.max(0, before - after + inc);
      timeSpentByPly[ply] = Number(spent.toFixed(2));
    }
    if (after !== null) prev[side] = after;
  }
  return { clockAfterByPly, timeSpentByPly };
}

// Average time-spent per side across this game. Excludes the first move
// per side (memorised, noisy) and any unknown plies. Returns null per side
// when there isn't enough signal.
function computeAvgTimePerSide(timeSpentByPly: Array<number | null>): { w: number | null; b: number | null } {
  const sums: Record<'w' | 'b', number> = { w: 0, b: 0 };
  const counts: Record<'w' | 'b', number> = { w: 0, b: 0 };
  for (let ply = 2; ply < timeSpentByPly.length; ply++) {
    const t = timeSpentByPly[ply];
    if (typeof t !== 'number') continue;
    const side: 'w' | 'b' = ply % 2 === 0 ? 'w' : 'b';
    sums[side] += t;
    counts[side]++;
  }
  return {
    w: counts.w >= 3 ? sums.w / counts.w : null,
    b: counts.b >= 3 ? sums.b / counts.b : null,
  };
}

// Side-to-move from FEN (the second field).
function sideToMove(fen: string): 'w' | 'b' {
  return (fen.split(/\s+/)[1] === 'b') ? 'b' : 'w';
}

// EngineResult → cp value (from STM POV). Mates: ±(100000 - N).
function scoreToCp(r: EngineResult): number {
  const top = r.pvs[0];
  if (!top) return 0;
  if (top.mate !== undefined) {
    return top.mate > 0 ? 100000 - top.mate : -100000 - top.mate;
  }
  return top.cp ?? 0;
}

function bestmoveUciFromResult(r: EngineResult): string | null {
  if (r.bestmove && r.bestmove !== '(none)') return r.bestmove;
  return r.pvs[0]?.pv?.[0] ?? null;
}

// Lichess win-probability formula. cp is from the side whose win% we want.
function winChance(cp: number): number {
  // Clamp mate scores to extremes.
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 100 / (1 + Math.exp(-0.00368208 * clamped));
}

// Lichess accuracy formula: 103.1668 * exp(-0.04354 * avgWinLoss) - 3.1669.
function lichessAccuracy(avgWinLoss: number): number {
  const a = 103.1668 * Math.exp(-0.04354 * avgWinLoss) - 3.1669;
  return Math.max(0, Math.min(100, Math.round(a * 10) / 10));
}
