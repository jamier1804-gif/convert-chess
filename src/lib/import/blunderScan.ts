// Client-side blunder sweep.
//
// Given the endgame portions of a player's recent games (from the server's
// `analyzeAccount`), find up to three well-spaced moves in each where the player went from
// winning-or-holding to something worse — and hand back a position to replay
// from just before that move, with a truthful goal ("you were winning, win it"
// / "this was holdable, hold it").
//
// Engine-heavy but shallow: reuses `evalPosition` (tablebase-exact ≤7 pieces,
// short Stockfish search otherwise). Runs in the browser after the game pull,
// behind a progress bar. Games with no clean "was winning/holding, then
// blundered" moment are dropped.

import { Chess } from 'chess.js';
import type { DefenderMoveOptions } from '$lib/engine/convertDefense';
import { evalPosition } from '$lib/engine/convertDefense';
import type { StockfishClient } from '$lib/engine/stockfishClient';
import type { EndgameSweepCandidate, EvalBand, ReplayableEndgame, UnexplainedLoss } from './types';

type BestMoveEngine = Pick<StockfishClient, 'getBestMove'>;

// The bands are ASYMMETRIC on purpose. You need a clear +1.5 to count as
// "winning" — a small plus in an endgame usually isn't a real win (converting
// is hard). But only −0.9 to count as "losing", because a small minus with a
// shallow eval is more often genuinely lost than a small plus is genuinely
// won — and we must never tell someone to "hold the draw" in a lost position.
/** Player-POV cp at/above which the position is clearly winning. */
export const WIN_CP = 150;
/** Player-POV cp at/below which we treat the position as lost, not holdable. */
export const LOSS_CP = -90;
/** Above this magnitude the eval is a tablebase-exact / mate verdict. */
const DECISIVE_CP = 90_000;

const RANK: Record<EvalBand, number> = { losing: 0, holdable: 1, winning: 2 };

/** Player-POV centipawns → band. null when we have no eval. */
export function bandFromCp(playerCp: number | null): EvalBand | null {
  if (playerCp == null) return null;
  if (Math.abs(playerCp) >= DECISIVE_CP) return playerCp > 0 ? 'winning' : 'losing';
  if (playerCp >= WIN_CP) return 'winning';
  if (playerCp <= LOSS_CP) return 'losing';
  return 'holdable';
}

export interface BlunderFinding {
  lineIndex: number;
  fen: string;            // position to replay from (before the blunder)
  blunderUci: string;
  blunderSan: string;
  bestMoveUci: string | null;
  bestMoveSan: string | null;
  bestLineSan: string[];
  ply: number;
  moveNumber: number;
  bandBefore: Exclude<EvalBand, 'losing'>;
  bandAfter: EvalBand;
  cpBefore: number | null;
  target: 'win' | 'draw';
  /** Exact tablebase proof, or a conservative deeper engine verification. */
  verdictSource: 'tablebase' | 'engine';
}

/** Player-POV eval of one FEN. `exact` = tablebase-confirmed (≤7 pieces). */
export interface EvalResult {
  cp: number | null;
  exact: boolean;
  /** Best move for this exact position, when the evaluator returned one. */
  uci?: string | null;
  /** Engine principal variation in UCI notation, when available. */
  pv?: string[];
}
export type EvalFen = (fen: string) => Promise<EvalResult>;

/**
 * Wrap `evalPosition` into an `EvalFen` for a given player colour. Short
 * `movetimeMs` keeps the sweep to tens of seconds; the tablebase path inside
 * `evalPosition` is exact and needs no search at all for ≤7 pieces.
 */
export function makeEvalFen(
  engine: BestMoveEngine,
  playerColor: 'white' | 'black',
  opts: DefenderMoveOptions = { movetimeMs: 40 },
): EvalFen {
  const cache = new Map<string, Promise<EvalResult>>();
  return (fen: string) => {
    let p = cache.get(fen);
    if (!p) {
      p = evalPosition(fen, engine, opts)
        .then((r): EvalResult => ({
          cp: r.whiteCp == null ? null : playerColor === 'white' ? r.whiteCp : -r.whiteCp,
          exact: !!r.exact,
          uci: r.uci,
          pv: r.pv,
        }))
        .catch((): EvalResult => ({ cp: null, exact: false, uci: null }));
      cache.set(fen, p);
    }
    return p;
  };
}

/**
 * The decisive slip that loses a won/drawn endgame happens while there's still
 * real play — scanning 30 moves into a dead-drawn shuffle just burns engine
 * time. Stop after this many of the player's endgame moves.
 */
export const MAX_SCAN_PLAYER_MOVES = 20;

/**
 * Walk a candidate's endgame line; return the first player move that drops the
 * band from winning/holdable to something worse, or null.
 *
 * The bulk walk uses the fast `evalFen`. When a hit is found, `verifyFen` (a
 * deeper search) re-checks both positions before the finding is accepted.
 *
 * A "hold the draw" drill (`target: 'draw') is created from a tablebase draw,
 * or from an 8–12 piece position where the deeper verification search sees a
 * near-level start (within half a pawn) and a decisive fall. Wider, ambiguous
 * engine bands are skipped. "Win it" drills come from clearly-winning starts.
 */
interface WalkResult {
  finding: BlunderFinding | null;
  /** True if the player had a winning/holdable band at ANY scanned position,
      even if no single move cleanly dropped it. Used to tell "you were never
      really in it" apart from "you had it and let it slip gradually" for
      candidates with no finding. */
  sawEdge: boolean;
  /** True if we got a real (non-null) eval for at least one scanned position.
      False means the engine gave us nothing usable — in that case we know
      NOTHING about the game, not even "already behind", so the caller must
      not classify it at all rather than fabricate a claim. */
  sawAnyEval: boolean;
}

interface WalkManyResult extends Omit<WalkResult, 'finding'> {
  findings: BlunderFinding[];
}

/** Avoid filling a report with near-identical positions from one sequence. */
export const MAX_FINDINGS_PER_GAME = 3;
export const MIN_FINDING_PLY_GAP = 4;

/** Outside seven-man tablebases, only accept a likely thrown draw when the
 * deeper search sees a near-level start and a decisive fall. Restricting this
 * to 8–12 pieces targets the common late endgames without making broad claims
 * about complex middlegames. */
export function isEngineVerifiedHold(fen: string, beforeCp: number | null, afterCp: number | null): boolean {
  const pieces = (fen.split(' ')[0].match(/[prnbqk]/gi) ?? []).length;
  return pieces >= 8 && pieces <= 12
    && beforeCp !== null && Math.abs(beforeCp) <= 50
    && afterCp !== null && afterCp <= -150;
}

export async function walkCandidateMany(
  cand: EndgameSweepCandidate,
  evalFen: EvalFen,
  verifyFen?: EvalFen,
): Promise<WalkManyResult> {
  const { line } = cand;
  const verify = verifyFen ?? evalFen;
  const findings: BlunderFinding[] = [];
  let playerMoves = 0;
  let sawEdge = false;
  let sawAnyEval = false;
  let lastFindingPly = -Infinity;

  for (let k = 0; k < line.length - 1; k++) {
    if (!line[k].byPlayer || !line[k].uci) continue;
    if (++playerMoves > MAX_SCAN_PLAYER_MOVES) break;

    const shallowBefore = bandFromCp((await evalFen(line[k].fen)).cp);
    if (shallowBefore) sawAnyEval = true;
    if (shallowBefore !== 'winning' && shallowBefore !== 'holdable') continue;
    sawEdge = true;
    const shallowAfter = bandFromCp((await evalFen(line[k + 1].fen)).cp);
    if (!shallowAfter || RANK[shallowAfter] >= RANK[shallowBefore]) continue;

    const before = await verify(line[k].fen);
    const after = await verify(line[k + 1].fen);
    const bandBefore = bandFromCp(before.cp);
    const bandAfter = bandFromCp(after.cp);
    if (bandBefore !== 'winning' && bandBefore !== 'holdable') continue;
    if (!bandAfter || RANK[bandAfter] >= RANK[bandBefore]) continue;
    if (bandBefore === 'holdable' && !before.exact
        && !isEngineVerifiedHold(line[k].fen, before.cp, after.cp)) continue;
    if (line[k].ply - lastFindingPly < MIN_FINDING_PLY_GAP) continue;

    findings.push({
      lineIndex: k,
      fen: line[k].fen,
      blunderUci: line[k].uci,
      blunderSan: line[k].san,
      bestMoveUci: before.uci ?? null,
      bestMoveSan: sanForUci(line[k].fen, before.uci ?? null),
      bestLineSan: sanLineForUci(line[k].fen, before.pv ?? (before.uci ? [before.uci] : [])),
      ply: line[k].ply,
      moveNumber: Math.floor(line[k].ply / 2) + 1,
      bandBefore,
      bandAfter,
      cpBefore: bandBefore === 'winning' ? before.cp : null,
      target: bandBefore === 'winning' ? 'win' : 'draw',
      verdictSource: before.exact ? 'tablebase' : 'engine',
    });
    lastFindingPly = line[k].ply;
    if (findings.length >= MAX_FINDINGS_PER_GAME) break;
  }
  return { findings, sawEdge, sawAnyEval };
}

export async function walkCandidate(
  cand: EndgameSweepCandidate,
  evalFen: EvalFen,
  verifyFen?: EvalFen,
): Promise<WalkResult> {
  const { findings, sawEdge, sawAnyEval } = await walkCandidateMany(cand, evalFen, verifyFen);
  return { finding: findings[0] ?? null, sawEdge, sawAnyEval };
}

function sanForUci(fen: string, uci: string | null): string | null {
  if (!uci) return null;
  try {
    const chess = new Chess(fen);
    return chess.move({
      from: uci.slice(0, 2), to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : 'q',
    })?.san ?? null;
  } catch {
    return null;
  }
}

/** Turn a short engine continuation into readable moves for the free report. */
function sanLineForUci(fen: string, moves: readonly string[], maxPlies = 6): string[] {
  try {
    const chess = new Chess(fen);
    const san: string[] = [];
    for (const uci of moves.slice(0, maxPlies)) {
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' });
      if (!move) break;
      san.push(move.san);
    }
    return san;
  } catch {
    return [];
  }
}

export async function scanCandidateForBlunder(
  cand: EndgameSweepCandidate,
  evalFen: EvalFen,
  verifyFen?: EvalFen,
): Promise<BlunderFinding | null> {
  return (await walkCandidate(cand, evalFen, verifyFen)).finding;
}

function toUnexplained(cand: EndgameSweepCandidate, sawEdge: boolean): UnexplainedLoss {
  return {
    category: cand.category,
    reason: sawEdge ? 'slow_bleed' : 'already_behind',
    originalResult: cand.playerResult,
    sourceUrl: cand.game.url,
    speed: cand.game.speed,
    playedAt: cand.game.playedAt,
    opponent: cand.game.opponent,
  };
}

function toReplayable(cand: EndgameSweepCandidate, f: BlunderFinding): ReplayableEndgame {
  const lead = f.lineIndex > 0 ? cand.line[f.lineIndex - 1] : null;
  return {
    fen: f.fen,
    fenBefore: lead?.fen ?? '',
    lastMoveUci: lead?.uci ?? '',
    lastMoveSan: lead?.san ?? '',
    moveNumber: f.moveNumber,
    ply: f.ply,
    platform: cand.game.platform,
    category: cand.category,
    target: f.target,
    bandBefore: f.bandBefore,
    cpBefore: f.cpBefore,
    blunderUci: f.blunderUci,
    blunderSan: f.blunderSan,
    bestMoveUci: f.bestMoveUci ?? undefined,
    bestMoveSan: f.bestMoveSan ?? undefined,
    bestLineSan: f.bestLineSan.length ? f.bestLineSan : undefined,
    verdictSource: f.verdictSource,
    playerColor: cand.playerColor,
    originalResult: cand.playerResult,
    originalPlies: cand.line.length,
    tier: cand.playerResult === 'win' ? 'long-win' : 'lost',
    sourceUrl: cand.game.url,
    speed: cand.game.speed,
    playedAt: cand.game.playedAt,
    opponent: cand.game.opponent,
  };
}

export interface SweepOpts {
  onProgress?: (done: number, total: number) => void;
  /** Stop starting new candidates after this much wall-clock time. Default 45s. */
  timeBudgetMs?: number;
  /** How many candidates to scan at once (shares one Stockfish worker). Default 3. */
  concurrency?: number;
  /** Called as each candidate finishes scanning (not for ones the time budget
   *  skipped), so a caller can save progress and resume later. */
  onScanned?: (index: number, replayable: ReplayableEndgame[]) => void;
}

export interface SweepResult {
  /** The clean "was winning/holding, then blundered" positions. */
  replayable: ReplayableEndgame[];
  /** Everything else the sweep looked at and couldn't turn into a replay —
      still real, still worth telling the player about. */
  unexplained: UnexplainedLoss[];
}

/**
 * Scan every candidate for its decisive endgame blunder. Unlike
 * `scanForBlunders`, keeps the candidates with no clean blunder too —
 * classified, not dropped — so the diagnosis can explain what happened to
 * ALL the losses in a category, not just the ones with a tidy replay.
 */
export async function sweepEndgames(
  candidates: EndgameSweepCandidate[],
  engine: BestMoveEngine,
  opts: SweepOpts = {},
): Promise<SweepResult> {
  const { onProgress, onScanned, timeBudgetMs = 45_000, concurrency = 3 } = opts;
  const started = Date.now();
  const replayable: ReplayableEndgame[][] = Array.from({ length: candidates.length }, () => []);
  const unexplained: (UnexplainedLoss | null)[] = new Array(candidates.length).fill(null);
  let next = 0;
  let done = 0;

  async function worker() {
    while (true) {
      const i = next++;
      if (i >= candidates.length) return;
      if (Date.now() - started > timeBudgetMs) { done = candidates.length; onProgress?.(done, candidates.length); return; }
      const cand = candidates[i];
      try {
        const { findings, sawEdge, sawAnyEval } = await walkCandidateMany(
          cand,
          makeEvalFen(engine, cand.playerColor, { movetimeMs: 40 }),
          makeEvalFen(engine, cand.playerColor, { movetimeMs: 350 }),
        );
        if (findings.length) replayable[i] = findings.map((finding) => toReplayable(cand, finding));
        // No finding AND no real eval data at all (engine gave us nothing) —
        // we don't know what happened here, so say nothing rather than guess.
        else if (sawAnyEval) unexplained[i] = toUnexplained(cand, sawEdge);
        onScanned?.(i, replayable[i]);
      } catch {
        /* skip this game — genuinely unknown, not worth a false claim */
        onScanned?.(i, []);
      }
      done += 1;
      onProgress?.(done, candidates.length);
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  return {
    replayable: replayable.flat(),
    unexplained: unexplained.filter((u): u is UnexplainedLoss => u != null),
  };
}

/**
 * Scan every candidate for its decisive endgame blunder. Returns the
 * replayable positions (dropping games with no clean blunder), newest first
 * (candidates arrive newest-first from the server). Thin wrapper over
 * `sweepEndgames` for callers that only want the replayable set.
 */
export async function scanForBlunders(
  candidates: EndgameSweepCandidate[],
  engine: BestMoveEngine,
  opts: SweepOpts = {},
): Promise<ReplayableEndgame[]> {
  return (await sweepEndgames(candidates, engine, opts)).replayable;
}
