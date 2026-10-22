// Server-side scoring for arcade leaderboard runs.
//
// The client sends a log of the run ($lib/arcade/runLog.ts), never just a
// number. Each mode's verifier replays that log with chess.js and computes
// the score with the same scoring code the game uses:
//
//  - start positions must come from the real pool (Convert It, Hold the
//    Draw, Endgame Rush, Safe or Blunder) or be a legal Mate Rush start
//    with the right material; a round from the player's own games must be
//    one of the positions stored for them;
//  - every move must be legal, and a scoring result (mate, a held draw, a
//    solved puzzle, a correct call and refutation) must actually happen;
//  - clocks the game reports are checked against the server's own clock
//    from when the run's session was issued;
//  - where the opponent plays tablebase moves (Mate Rush, Convert It in
//    small positions, Hold the Draw), a few moves per run are spot-checked
//    against the Lichess tablebase, so a log with a made-up feeble
//    opponent loses those rounds.
//
// A log that can't have come from the real game (illegal moves, positions
// outside the pool, impossible timing) is rejected outright. A round whose
// result can't be confirmed simply scores nothing.
//
// What this can't stop: someone playing with engine help, or a bot that
// plays the real game. The opponent's replies in larger Convert It
// positions come from in-browser Stockfish and aren't checked, and round
// clocks are only bounded by the run's total time.

import { Chess } from 'chess.js';
import { ENDGAME_CONFIGS, computeRoundScore, hasMateInOne, type EndgameType } from '$lib/endgame/generate';
import { computeConvertRoundScore, type ConvertPoolEntry } from '$lib/endgame/convertIt';
import { isSoftDefence } from '$lib/endgame/softDefence';
import { computeHoldRoundScore, positionKey, surviveTarget, type HoldPoolEntry } from '$lib/endgame/holdTheDraw';
import { CONVERT_KEEP_MOVES, HOLD_SURVIVE_MOVES, type GamePosition } from '$lib/myGames/types';
import {
  DIFFICULTY_FLOOR,
  QUESTION_TIME,
  SOB_RUN_POSITIONS,
  buildRefutationLine,
  refutationPoints,
  solvePoints,
} from '$lib/arcade/sobScoring';
import type { TablebaseLookup } from './tablebase';

export interface SobDrillRow {
  id: number;
  fen: string;
  proposed_move_uci: string;
  is_safe: boolean;
  difficulty: number;
  refutation_move_uci: string | null;
  continuation_moves_uci: string | null;
}

export interface CountdownDrill {
  id: string;
  steps: { auto?: boolean }[];
}

export interface VerifyContext {
  /** When the run's session token was issued (ms). */
  issuedAt: number;
  now: number;
  tablebase: TablebaseLookup;
  convertPool: ConvertPoolEntry[];
  holdPool: HoldPoolEntry[];
  countdownPool: CountdownDrill[];
  sobDrills: (ids: number[]) => Promise<SobDrillRow[]>;
  gamePositions: () => Promise<GamePosition[]>;
  random?: () => number;
}

export type VerifyResult =
  | { ok: true; score: number; accuracy: number | null; bestCombo: number | null }
  | { ok: false; reason: string };

// Network and UI time between the session being issued and the score
// arriving that no round clock counts.
const CLOCK_SLACK_MS = 30_000;
const SPOT_CHECKS_PER_RUN = 3;

export const MATE_RUSH_ROUNDS = 10;
export const CONVERT_ROUNDS = 5;
export const HOLD_ROUNDS = 5;
// Same as the games' own constants (see the mode pages).
const CONVERT_GAME_ROUND_TIME_SECS = 100;
const HOLD_GAME_ROUND_DIFFICULTY = 0.5;
export const COUNTDOWN_TIME_SECS = 120;
const MAX_SOB_ANSWERS = 400;
const MAX_COUNTDOWN_SOLVES = 300;
// Endgame Rush's own pauses: each opponent step waits 220ms, and the next
// puzzle loads 500ms after a solve. A player move takes at least a click.
const COUNTDOWN_AUTO_STEP_MS = 220;
const COUNTDOWN_SOLVE_PAUSE_MS = 500;
const COUNTDOWN_MIN_PLAYER_MOVE_MS = 250;

class Rejected extends Error {}
const reject = (reason: string): never => { throw new Rejected(reason); };

export async function verifyRun(mode: string, log: unknown, ctx: VerifyContext): Promise<VerifyResult> {
  try {
    if (!log || typeof log !== 'object') reject('missing run log');
    switch (mode) {
      case 'mate-rush': return await verifyMateRush(log as any, ctx);
      case 'convert-it': return await verifyConvertIt(log as any, ctx);
      case 'hold-the-draw': return await verifyHoldTheDraw(log as any, ctx);
      case 'safe-or-blunder': return await verifySafeOrBlunder(log as any, ctx);
      case 'countdown': return verifyCountdown(log as any, ctx);
      default: return reject('unknown mode');
    }
  } catch (e) {
    if (e instanceof Rejected) return { ok: false, reason: e.message };
    throw e;
  }
}

// ── Shared replay helpers ─────────────────────────────────────────────

const UCI_RE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

interface Replayed {
  chess: Chess;
  /** fens[i] is the position before moves[i]; the last entry is the final position. */
  fens: string[];
}

function loadFen(fen: unknown): Chess {
  if (typeof fen !== 'string' || fen.length > 120) reject('bad position');
  try { return new Chess(fen as string); } catch { return reject('bad position'); }
}

function replay(fen: string, moves: unknown): Replayed {
  if (!Array.isArray(moves) || moves.length > 600) reject('bad move list');
  const chess = loadFen(fen);
  const fens = [chess.fen()];
  for (const uci of moves as unknown[]) {
    if (typeof uci !== 'string' || !UCI_RE.test(uci)) reject('bad move');
    const u = uci as string;
    try {
      chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] ?? 'q' });
    } catch {
      reject('illegal move');
    }
    fens.push(chess.fen());
  }
  return { chess, fens };
}

function asElapsed(ms: unknown): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return reject('bad round clock');
  return ms as number;
}

function checkRunClock(totalRoundMs: number, ctx: VerifyContext): void {
  if (totalRoundMs > ctx.now - ctx.issuedAt + CLOCK_SLACK_MS) reject('round clocks exceed the run');
}

function rounds<T>(log: { rounds?: unknown }, max: number): T[] {
  if (!Array.isArray(log.rounds) || log.rounds.length === 0 || log.rounds.length > max) reject('bad round count');
  return log.rounds as T[];
}

function pieceCount(fen: string): number {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

function pick<T>(items: T[], n: number, random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

/** Did the opponent play a move as good as the tablebase's best? Null when unknown. */
async function isTablebaseBest(fen: string, uci: string, tablebase: TablebaseLookup): Promise<boolean | null> {
  const tb = await tablebase(fen);
  if (!tb || !tb.moves.length) return null;
  const best = tb.moves[0];
  const played = tb.moves.find((m) => m.uci === uci || m.uci === uci.slice(0, 4));
  if (!played) return false;
  return played.category === best.category && played.dtz === best.dtz && played.dtm === best.dtm;
}

interface OpponentPly { round: number; fen: string; uci: string }

/** Was the opponent's move one Convert It's eased defender could play? Null when unknown. */
async function isSoftDefenceMove(fen: string, uci: string, tablebase: TablebaseLookup): Promise<boolean | null> {
  const tb = await tablebase(fen);
  if (!tb || !tb.moves.length) return null;
  return isSoftDefence(tb.moves, uci);
}

type OpponentCheck = (fen: string, uci: string, tablebase: TablebaseLookup) => Promise<boolean | null>;

/** Spot-check a few opponent moves; returns the rounds that failed. */
async function spotCheckOpponent(plies: OpponentPly[], ctx: VerifyContext, check: OpponentCheck = isTablebaseBest): Promise<Set<number>> {
  const failed = new Set<number>();
  for (const ply of pick(plies, SPOT_CHECKS_PER_RUN, ctx.random ?? Math.random)) {
    if ((await check(ply.fen, ply.uci, ctx.tablebase)) === false) failed.add(ply.round);
  }
  return failed;
}

// ── Mate Rush ─────────────────────────────────────────────────────────

const ATTACKER_TYPES: Record<string, EndgameType> = { q: 'KQ', r: 'KR', rr: 'K2R', qr: 'KRQ' };
const DEFENDED_TYPES: Record<EndgameType, string[]> = { KQ: ['n', 'b'], KR: [], K2R: ['n', 'b', 'r'], KRQ: ['n', 'b', 'r'] };

/** The round type a Mate Rush start position is, or null if no real round starts there. */
export function mateRushType(fen: string): EndgameType | null {
  const parts = fen.split(' ');
  if (parts[1] !== 'w') return null;
  const board = parts[0];
  const white = [...board].filter((c) => 'QRBNP'.includes(c)).map((c) => c.toLowerCase()).sort().join('');
  const black = [...board].filter((c) => 'qrbnp'.includes(c));
  if ((board.match(/K/g) ?? []).length !== 1 || (board.match(/k/g) ?? []).length !== 1) return null;
  const type = ATTACKER_TYPES[white];
  if (!type) return null;
  if (black.length > 1) return null;
  if (black.length === 1 && !DEFENDED_TYPES[type].includes(black[0])) return null;
  let game: Chess;
  let blackToMove: Chess;
  try {
    game = new Chess(fen);
    blackToMove = new Chess(`${board} b - - 0 1`);
  } catch {
    return null;
  }
  if (game.isGameOver() || game.inCheck() || blackToMove.inCheck() || hasMateInOne(game)) return null;
  return type;
}

async function verifyMateRush(log: { rounds?: unknown }, ctx: VerifyContext): Promise<VerifyResult> {
  const list = rounds<{ fen: string; moves: string[]; elapsedMs: number }>(log, MATE_RUSH_ROUNDS);
  const scores: number[] = [];
  const opponent: OpponentPly[] = [];
  let clock = 0;
  let mated = 0;
  const starts = new Set<string>();

  list.forEach((round, i) => {
    const type = mateRushType(String(round?.fen ?? ''));
    if (!type) reject('bad start position');
    // Starts are random; a repeat means a hand-picked position.
    if (starts.has(positionKey(round.fen))) reject('repeated start position');
    starts.add(positionKey(round.fen));
    const config = ENDGAME_CONFIGS[type!];
    const elapsed = asElapsed(round.elapsedMs);
    clock += elapsed;
    const { chess, fens } = replay(round.fen, round.moves);
    const playerMoves = Math.ceil(round.moves.length / 2);
    if (playerMoves > config.moveCap) reject('round ran past its move cap');

    const won = chess.isCheckmate() && chess.turn() === 'b';
    scores.push(won ? computeRoundScore(config, 'mated', elapsed, playerMoves) : 0);
    if (won) {
      mated++;
      for (let p = 1; p < round.moves.length; p += 2) opponent.push({ round: i, fen: fens[p], uci: round.moves[p] });
    }
  });

  checkRunClock(clock, ctx);
  for (const r of await spotCheckOpponent(opponent, ctx)) {
    if (scores[r] > 0) mated--;
    scores[r] = 0;
  }
  return {
    ok: true,
    score: scores.reduce((a, b) => a + b, 0),
    accuracy: Math.round((mated / MATE_RUSH_ROUNDS) * 100),
    bestCombo: null,
  };
}

// ── Convert It / Hold the Draw ────────────────────────────────────────

interface PoolRound { fen: string; moves: string[]; elapsedMs: number; poolId: string | null; gamePositionId: string | null }

interface RoundSpec { fen: string; preFen: string | null; timeLimitSecs: number; moveCap: number; difficulty: number; fromGame: boolean }

/** Is `fen` the spec's position, or (when allowed) one legal move on from its predecessor? */
function startsAt(fen: string, spec: RoundSpec, anyOpening: boolean): boolean {
  if (positionKey(fen) === positionKey(spec.fen)) return true;
  if (!anyOpening || !spec.preFen) return false;
  try {
    const pre = new Chess(spec.preFen);
    return pre.moves({ verbose: true }).some((m) => {
      const child = new Chess(spec.preFen!);
      child.move(m);
      return positionKey(child.fen()) === positionKey(fen);
    });
  } catch {
    return false;
  }
}

async function roundSpecs(
  list: PoolRound[],
  kind: 'convert' | 'hold',
  maxRounds: number,
  ctx: VerifyContext,
): Promise<RoundSpec[]> {
  let games: GamePosition[] | null = null;
  const specs: RoundSpec[] = [];
  for (const [i, round] of list.entries()) {
    if (round?.gamePositionId != null) {
      // One round from the player's own games, and only ever the last one.
      if (i !== maxRounds - 1 || typeof round.gamePositionId !== 'string') reject('bad game round');
      games ??= await ctx.gamePositions();
      const position = games.find((g) => g.id === round.gamePositionId && g.kind === kind);
      if (!position) reject('unknown game position');
      specs.push({
        fen: position!.fen,
        preFen: position!.preFen,
        timeLimitSecs: CONVERT_GAME_ROUND_TIME_SECS, // Hold the Draw has no clock
        moveCap: kind === 'convert' ? CONVERT_KEEP_MOVES : HOLD_SURVIVE_MOVES,
        difficulty: HOLD_GAME_ROUND_DIFFICULTY,
        fromGame: true,
      });
      continue;
    }
    const entry = kind === 'convert'
      ? ctx.convertPool.find((e) => e.id === round?.poolId)
      : ctx.holdPool.find((e) => e.id === round?.poolId);
    if (!entry) reject('unknown pool position');
    specs.push({
      fen: entry!.fen,
      preFen: entry!.preFen,
      timeLimitSecs: entry!.timeLimitSecs,
      // Hold the Draw is won by surviving a number of moves, not a clock.
      moveCap: kind === 'hold' ? surviveTarget(entry as HoldPoolEntry) : entry!.moveCap,
      difficulty: entry!.difficulty,
      fromGame: false,
    });
  }
  return specs;
}

const WIN_CATEGORIES = new Set(['win', 'syzygy-win', 'maybe-win', 'cursed-win']);
const LOSS_CATEGORIES = new Set(['loss', 'syzygy-loss', 'maybe-loss', 'blessed-loss']);

async function verifyConvertIt(log: { rounds?: unknown }, ctx: VerifyContext): Promise<VerifyResult> {
  const list = rounds<PoolRound>(log, CONVERT_ROUNDS);
  const specs = await roundSpecs(list, 'convert', CONVERT_ROUNDS, ctx);
  const scores: number[] = [];
  const opponent: OpponentPly[] = [];
  let clock = 0;

  for (const [i, round] of list.entries()) {
    const spec = specs[i];
    // The defender's opening reply comes from the engine, so any legal move
    // from the predecessor is a real start.
    if (!startsAt(String(round.fen ?? ''), spec, true)) reject('bad start position');
    const elapsed = asElapsed(round.elapsedMs);
    clock += elapsed;
    const { chess, fens } = replay(round.fen, round.moves);
    const player = round.fen.split(' ')[1];
    const playerMoves = Math.ceil(round.moves.length / 2);
    const inTime = elapsed <= spec.timeLimitSecs * 1000;

    let converted = false;
    if (!spec.fromGame) {
      converted = chess.isCheckmate() && chess.turn() !== player;
    } else if (playerMoves >= CONVERT_KEEP_MOVES && !chess.isGameOver()) {
      // Won back by keeping the win for a few moves. The game judges that
      // with its engine; here only a tablebase position can be confirmed.
      const final = fens[fens.length - 1];
      const tb = pieceCount(final) <= 7 ? await ctx.tablebase(final) : null;
      const playerToMove = chess.turn() === player;
      converted = !tb || (playerToMove ? WIN_CATEGORIES.has(tb.category) : LOSS_CATEGORIES.has(tb.category));
    }
    const score = converted && inTime ? computeConvertRoundScore('converted', elapsed, spec.timeLimitSecs) : 0;
    scores.push(score);
    if (score > 0) {
      for (let p = 1; p < round.moves.length; p += 2) {
        if (pieceCount(fens[p]) <= 7) opponent.push({ round: i, fen: fens[p], uci: round.moves[p] });
      }
    }
  }

  checkRunClock(clock, ctx);
  for (const r of await spotCheckOpponent(opponent, ctx, isSoftDefenceMove)) scores[r] = 0;
  const converted = scores.filter((s) => s > 0).length;
  return {
    ok: true,
    score: scores.reduce((a, b) => a + b, 0),
    accuracy: Math.round((converted / CONVERT_ROUNDS) * 100),
    bestCombo: null,
  };
}

async function verifyHoldTheDraw(log: { rounds?: unknown }, ctx: VerifyContext): Promise<VerifyResult> {
  const list = rounds<PoolRound>(log, HOLD_ROUNDS);
  const specs = await roundSpecs(list, 'hold', HOLD_ROUNDS, ctx);
  const scores: number[] = [];
  const playerPlies: OpponentPly[] = [];
  let clock = 0;

  for (const [i, round] of list.entries()) {
    const spec = specs[i];
    // Hold the Draw only ever opens on the verified position itself.
    if (!startsAt(String(round.fen ?? ''), spec, false)) reject('bad start position');
    const elapsed = asElapsed(round.elapsedMs);
    clock += elapsed;
    const { chess, fens } = replay(round.fen, round.moves);
    const player = round.fen.split(' ')[1];
    const playerMoves = Math.ceil(round.moves.length / 2);

    let held: boolean;
    if (chess.isCheckmate()) {
      held = chess.turn() !== player;
    } else if (chess.isDraw()) {
      held = true;
    } else {
      // Otherwise the round ended on the survival target, or because the
      // attacker could no longer win. Whenever the tablebase covers the
      // final position, it has to agree the draw is still there.
      const final = fens[fens.length - 1];
      const tb = pieceCount(final) <= 7 ? await ctx.tablebase(final) : null;
      const attackerToMove = chess.turn() !== player;
      const known = !!tb && tb.category !== 'unknown';
      const attackerWins = known && (attackerToMove ? WIN_CATEGORIES.has(tb!.category) : LOSS_CATEGORIES.has(tb!.category));
      const survived = playerMoves >= spec.moveCap;
      held = !attackerWins && (survived || known);
    }
    const score = held ? computeHoldRoundScore('held', spec.difficulty) : 0;
    scores.push(score);
    if (score > 0) {
      for (let p = 0; p < round.moves.length; p += 2) {
        if (pieceCount(fens[p]) <= 7) playerPlies.push({ round: i, fen: fens[p], uci: round.moves[p] });
      }
    }
  }

  checkRunClock(clock, ctx);
  // Spot-check the player's own moves: from a drawn position, every move
  // the game accepted keeps the draw.
  for (const ply of pick(playerPlies, SPOT_CHECKS_PER_RUN, ctx.random ?? Math.random)) {
    const tb = await ctx.tablebase(ply.fen);
    if (!tb || tb.category !== 'draw') continue;
    const played = tb.moves.find((m) => m.uci === ply.uci || m.uci === ply.uci.slice(0, 4));
    if (!played || played.category !== 'draw') scores[ply.round] = 0;
  }
  const heldRounds = scores.filter((s) => s > 0).length;
  return {
    ok: true,
    score: scores.reduce((a, b) => a + b, 0),
    accuracy: Math.round((heldRounds / HOLD_ROUNDS) * 100),
    bestCombo: null,
  };
}

// ── Safe or Blunder ───────────────────────────────────────────────────

async function verifySafeOrBlunder(log: { answers?: unknown }, ctx: VerifyContext): Promise<VerifyResult> {
  const answers = log.answers;
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > Math.min(MAX_SOB_ANSWERS, SOB_RUN_POSITIONS)) reject('bad answer list');
  const list = answers as { drillId: unknown; call: unknown; timeLeft: unknown; refutation: unknown }[];

  const ids = list.map((a) => a?.drillId);
  if (!ids.every((id) => Number.isInteger(id))) reject('bad drill id');
  if (new Set(ids).size !== ids.length) reject('drill answered twice');
  const rows = await ctx.sobDrills(ids as number[]);
  const byId = new Map(rows.map((r) => [r.id, r]));

  let streak = 0;
  let longest = 0;
  let score = 0;
  let correctCount = 0;
  let thinking = 0;

  for (const [i, answer] of list.entries()) {
    const drill = byId.get(answer.drillId as number);
    if (!drill || drill.difficulty < DIFFICULTY_FLOOR) reject('unknown drill');
    if (answer.call !== 'safe' && answer.call !== 'blunder' && answer.call !== null) reject('bad call');
    const timeLeft = answer.timeLeft;
    if (typeof timeLeft !== 'number' || !Number.isFinite(timeLeft) || timeLeft < 0 || timeLeft > QUESTION_TIME) reject('bad question clock');
    thinking += (QUESTION_TIME - (timeLeft as number)) * 1000;
    const refutation = answer.refutation ?? [];
    if (!Array.isArray(refutation) || refutation.length > 10 || !refutation.every((u) => typeof u === 'string' && UCI_RE.test(u))) reject('bad refutation');

    const solve = () => {
      correctCount++;
      streak++;
      longest = Math.max(longest, streak);
      score += solvePoints(streak, timeLeft as number, drill!.difficulty);
    };
    const miss = () => { streak = 0; };

    const correct = answer.call !== null && (answer.call === 'safe') === drill!.is_safe;
    if (!correct) { miss(); continue; }
    if (drill!.is_safe) { solve(); continue; }

    const line = buildRefutationLine(drill!);
    const expected = (line ?? []).filter((p) => p.isUser).map((p) => p.uci.slice(0, 4));
    if (!expected.length) { solve(); continue; }
    const played = (refutation as string[]).map((u) => u.slice(0, 4));
    const wrongAt = played.findIndex((u, k) => u !== expected[k]);
    if (wrongAt >= 0) {
      if (wrongAt !== played.length - 1) reject('moves after a missed refutation');
      miss();
      continue;
    }
    if (played.length > expected.length) reject('bad refutation');
    if (played.length < expected.length) {
      // Left mid-refutation: nothing scored, and the run ends there.
      if (i !== list.length - 1) reject('unfinished refutation');
      break;
    }
    solve();
    score += refutationPoints(streak, drill!.difficulty);
  }

  checkRunClock(thinking, ctx);
  return {
    ok: true,
    score,
    accuracy: Math.round((correctCount / list.length) * 100),
    bestCombo: longest,
  };
}

// ── Endgame Rush (countdown) ──────────────────────────────────────────

function verifyCountdown(log: { timeSecs?: unknown; solved?: unknown; wrongMoves?: unknown }, ctx: VerifyContext): VerifyResult {
  if (log.timeSecs !== COUNTDOWN_TIME_SECS) reject('only the standard clock ranks');
  const solved = log.solved;
  if (!Array.isArray(solved) || solved.length > MAX_COUNTDOWN_SOLVES) reject('bad solve list');
  if (new Set(solved as unknown[]).size !== (solved as unknown[]).length) reject('puzzle solved twice');
  const byId = new Map(ctx.countdownPool.map((d) => [d.id, d]));

  let minMs = 0;
  let playerMoves = 0;
  for (const id of solved as unknown[]) {
    const drill = typeof id === 'string' ? byId.get(id) : undefined;
    if (!drill) return reject('unknown puzzle');
    const auto = drill.steps.filter((s) => s.auto).length;
    const own = drill.steps.length - auto;
    playerMoves += own;
    minMs += auto * COUNTDOWN_AUTO_STEP_MS + own * COUNTDOWN_MIN_PLAYER_MOVE_MS + COUNTDOWN_SOLVE_PAUSE_MS;
  }

  const runMs = ctx.now - ctx.issuedAt;
  if (minMs > runMs + 2_000) reject('solved faster than the game allows');
  // The clock starts at 120s and wins back 3s per 3 correct moves in a row,
  // so a run can't outlast 120s plus one second per correct move (counting
  // a few for the puzzle left unfinished).
  const maxMs = (COUNTDOWN_TIME_SECS + playerMoves + 10) * 1000 + CLOCK_SLACK_MS;
  if (runMs > maxMs) reject('run outlasted its clock');

  const wrong = log.wrongMoves;
  if (!Number.isInteger(wrong) || (wrong as number) < 0) reject('bad wrong-move count');
  const attempts = playerMoves + (wrong as number);
  return {
    ok: true,
    score: (solved as unknown[]).length,
    accuracy: attempts > 0 ? Math.round((playerMoves / attempts) * 100) : null,
    bestCombo: null,
  };
}
