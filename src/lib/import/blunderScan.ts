// Client-side blunder sweep.
//
// Given the endgame portions of a player's lost/drawn games (from the server's
// `analyzeAccount`), find the FIRST move in each where the player went from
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
  ply: number;
  moveNumber: number;
  bandBefore: Exclude<EvalBand, 'losing'>;
  bandAfter: EvalBand;
  cpBefore: number | null;
  target: 'win' | 'draw';
}

/** Player-POV eval of one FEN. `exact` = tablebase-confirmed (≤7 pieces). */
export interface EvalResult {
  cp: number | null;
  exact: boolean;
  /** Best move for this exact position, when the evaluator returned one. */
  uci?: string | null;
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
 * Crucially, a "hold the draw" drill (`target: 'draw'`) is only ever created
 * from a TABLEBASE-CONFIRMED draw. "You were roughly equal (−0.9) and then
 * blundered" is NOT a fair drill — defending −0.9 against full-strength
 * Stockfish for 40 moves is beyond anyone, theoretical draw or not. So a
 * holdable-but-not-tablebase-confirmed start is skipped. "Win it" drills come
 * from clearly-winning starts (there's eval margin for imperfect play).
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

export async function walkCandidate(
  cand: EndgameSweepCandidate,
  evalFen: EvalFen,
  verifyFen?: EvalFen,
): Promise<WalkResult> {
  const { line } = cand;
  const verify = verifyFen ?? evalFen;
  let playerMoves = 0;
  let sawEdge = false;
  let sawAnyEval = false;
  for (let k = 0; k < line.length - 1; k++) {
    if (!line[k].byPlayer || !line[k].uci) continue;
    if (++playerMoves > MAX_SCAN_PLAYER_MOVES) break;

    const shallowBefore = bandFromCp((await evalFen(line[k].fen)).cp);
    if (shallowBefore) sawAnyEval = true;
    if (shallowBefore !== 'winning' && shallowBefore !== 'holdable') continue;
    sawEdge = true;
    const shallowAfter = bandFromCp((await evalFen(line[k + 1].fen)).cp);
    if (!shallowAfter || RANK[shallowAfter] >= RANK[shallowBefore]) continue;

    // Confirm with a deeper look.
    const before = await verify(line[k].fen);
    const after = await verify(line[k + 1].fen);
    const bandBefore = bandFromCp(before.cp);
    const bandAfter = bandFromCp(after.cp);
    if (bandBefore !== 'winning' && bandBefore !== 'holdable') continue;
    if (!bandAfter || RANK[bandAfter] >= RANK[bandBefore]) continue;

    // A "hold the draw" drill has to be a provable draw, not just "close".
    if (bandBefore === 'holdable' && !before.exact) continue;

    return {
      sawEdge,
      sawAnyEval,
      finding: {
        lineIndex: k,
        fen: line[k].fen,
        blunderUci: line[k].uci,
        blunderSan: line[k].san,
        bestMoveUci: before.uci ?? null,
        bestMoveSan: sanForUci(line[k].fen, before.uci ?? null),
        ply: line[k].ply,
        moveNumber: Math.floor(line[k].ply / 2) + 1,
        bandBefore,
        bandAfter,
        // Only meaningful for 'win' drills — a 'draw' drill is tablebase-exact,
        // so the raw number (0 / a DTZ sentinel) is noise.
        cpBefore: bandBefore === 'winning' ? before.cp : null,
        target: bandBefore === 'winning' ? 'win' : 'draw',
      },
    };
  }
  return { finding: null, sawEdge, sawAnyEval };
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
    playerColor: cand.playerColor,
    originalResult: cand.playerResult,
    originalPlies: cand.line.length,
    tier: 'lost',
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
  onScanned?: (index: number, replayable: ReplayableEndgame | null) => void;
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
  const replayable: (ReplayableEndgame | null)[] = new Array(candidates.length).fill(null);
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
        const { finding, sawEdge, sawAnyEval } = await walkCandidate(
          cand,
          makeEvalFen(engine, cand.playerColor, { movetimeMs: 40 }),
          makeEvalFen(engine, cand.playerColor, { movetimeMs: 250 }),
        );
        if (finding) replayable[i] = toReplayable(cand, finding);
        // No finding AND no real eval data at all (engine gave us nothing) —
        // we don't know what happened here, so say nothing rather than guess.
        else if (sawAnyEval) unexplained[i] = toUnexplained(cand, sawEdge);
        onScanned?.(i, replayable[i]);
      } catch {
        /* skip this game — genuinely unknown, not worth a false claim */
        onScanned?.(i, null);
      }
      done += 1;
      onProgress?.(done, candidates.length);
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  return {
    replayable: replayable.filter((r): r is ReplayableEndgame => r != null),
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
