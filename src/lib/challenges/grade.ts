// Grading and opponent rules for Lesson Challenges — no DOM, and no network
// of their own: the practice page feeds in tablebase lookups
// ($lib/courses/tablebase's cached, rate-limited lookupPosition), so every
// chess decision is unit-testable.
//
// Results are always from the learner's point of view. A tablebase lookup's
// root verdict is for the side to move, and each move's verdict is for the
// side to move AFTER that move (the Lichess API convention), which is why
// the learner's result is the inverse of the opponent's.

import { Chess } from 'chess.js';
import type { TablebaseLookup, Verdict } from '$lib/courses/tablebase';
import type { ChallengeResult, ConvertItem, SafeOrBlunderItem } from './types';

const RANK: Record<ChallengeResult, number> = { loss: 0, draw: 1, win: 2 };

function invert(verdict: Verdict): ChallengeResult | null {
  if (verdict === 'win') return 'loss';
  if (verdict === 'loss') return 'win';
  if (verdict === 'draw') return 'draw';
  return null;
}

// ── Safe or Blunder ────────────────────────────────────────────────────

export function gradeCall(item: SafeOrBlunderItem, call: 'safe' | 'blunder'): boolean {
  return item.verdict === call;
}

/** Whether the learner's move punishes the blunder (any winning/holding
 *  reply counts, not just the one "Show me" draws). */
export function gradeRefutation(item: SafeOrBlunderItem, uci: string): boolean {
  return !!item.refutation?.accepted.includes(uci);
}

/** True when `actual` is at least as good for the learner as `expected`. */
export function keepsResult(expected: ChallengeResult, actual: ChallengeResult): boolean {
  return RANK[actual] >= RANK[expected];
}

/** Board, side to move, castling and en passant — what makes positions the
 *  same for the repetition rule. */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

/** Records `fen` and returns how many times it has now occurred. */
export function countPosition(seen: Map<string, number>, fen: string): number {
  const key = positionKey(fen);
  const count = (seen.get(key) ?? 0) + 1;
  seen.set(key, count);
  return count;
}

/**
 * The learner's result after their move reached `fenAfter`, where the
 * opponent is to move. Game-over positions are decided locally (the
 * tablebase API is never asked about mate, stalemate or bare kings), and a
 * position reached for the third time is a draw by repetition — the
 * defender would claim it. Null means the lookup failed — the caller must
 * not grade the move.
 */
export function learnerResultAfterMove(
  fenAfter: string,
  lookup: TablebaseLookup | null,
  occurrences = 1,
): ChallengeResult | null {
  const game = new Chess(fenAfter);
  if (game.isCheckmate()) return 'win';
  if (game.isStalemate() || game.isInsufficientMaterial() || occurrences >= 3) return 'draw';
  if (!lookup) return null;
  return invert(lookup.verdict);
}

/** Whether the learner's move that reached `fenAfter` converts the win.
 *  Checkmate always does; 'promote' also accepts a promotion and 'bare-king'
 *  leaving the opponent nothing but its king (the caller has already checked
 *  the result is still a win). */
export function convertGoalReached(item: Pick<ConvertItem, 'goal'>, fenAfter: string, wasPromotion: boolean): boolean {
  const game = new Chess(fenAfter);
  if (game.isCheckmate()) return true;
  if (item.goal === 'promote') return wasPromotion;
  if (item.goal === 'bare-king') {
    const opponent = game.turn();
    return game.board().flat().every((p) => !p || p.color !== opponent || p.type === 'k');
  }
  return false;
}

/** The opponent's moves that keep its best result — the only moves it
 *  ever plays, so it never blunders. Lichess lists them best-first. */
export function bestMoves(lookup: TablebaseLookup): string[] {
  const [best] = lookup.moves;
  if (!best || best.verdict === 'unknown') return [];
  return lookup.moves.filter((move) => move.verdict === best.verdict).map((move) => move.uci);
}

/** With Maia choosing, a losing opponent keeps at least this share of its
 *  longest resistance (distance to zeroing). */
export const HUMAN_RESISTANCE_SHARE = 0.75;

/** The defending opponent's moves a human-like pick may choose between:
 *  those keeping its best result and, when it is losing, still holding out
 *  at least HUMAN_RESISTANCE_SHARE as long as its most stubborn move.
 *  Without distances only the top move qualifies. */
export function humanDefenceMoves(lookup: TablebaseLookup): string[] {
  const best = bestMoves(lookup);
  if (best.length <= 1 || lookup.moves[0].verdict !== 'win') return best.slice(0, 1);
  const kept = lookup.moves.filter((move) => best.includes(move.uci));
  if (kept.some((move) => move.dtz == null)) return best.slice(0, 1);
  const longest = Math.max(...kept.map((move) => Math.abs(move.dtz!)));
  const floor = Math.ceil(longest * HUMAN_RESISTANCE_SHARE);
  return kept.filter((move) => Math.abs(move.dtz!) >= floor).map((move) => move.uci);
}

/** Among the opponent's best moves, a pawn push if there is one (a queen
 *  if it promotes), else its top move. */
export function preferPawnPush(fen: string, lookup: TablebaseLookup): string | null {
  const candidates = bestMoves(lookup);
  const game = new Chess(fen);
  const pushes = candidates.filter((uci) => game.get(uci.slice(0, 2) as Parameters<Chess['get']>[0])?.type === 'p');
  return pushes.find((uci) => uci.length === 4 || uci[4] === 'q') ?? pushes[0] ?? candidates[0] ?? null;
}

export interface AttackerOption {
  uci: string;
  // Defender replies that still hold the draw.
  holding: number;
  // Whether one of those holding replies captures something — the attacker
  // would be giving material away for nothing.
  dropsMaterial: boolean;
}

/** Hold the Draw's attacker: of its best moves, one that keeps its material
 *  (a player trying to win doesn't hand the defender a free capture), then
 *  the one after which the fewest defender replies still hold. Ties go to
 *  the earlier (better) move. */
export function pickTrickiest(options: AttackerOption[]): string | null {
  let chosen: AttackerOption | null = null;
  for (const option of options) {
    if (!chosen) { chosen = option; continue; }
    if (option.dropsMaterial !== chosen.dropsMaterial) {
      if (!option.dropsMaterial) chosen = option;
      continue;
    }
    if (option.holding < chosen.holding) chosen = option;
  }
  return chosen?.uci ?? null;
}

const TRICKIEST_CANDIDATES = 5;

/** Picks the Hold the Draw attacker's move from the position it is to move
 *  in, looking up each candidate's resulting position. A candidate whose
 *  lookup fails is left out, and if none can be checked it plays its best
 *  move — still never a mistake, just less cunning. */
export async function chooseTrickiestMove(
  fen: string,
  lookup: TablebaseLookup,
  defenderResult: ChallengeResult,
  lookupFn: (fen: string) => Promise<TablebaseLookup | null>,
): Promise<string | null> {
  const options: AttackerOption[] = [];
  for (const uci of bestMoves(lookup).slice(0, TRICKIEST_CANDIDATES)) {
    const child = new Chess(fen);
    child.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (child.isGameOver()) { options.push({ uci, holding: Number.POSITIVE_INFINITY, dropsMaterial: true }); continue; }
    const childLookup = await lookupFn(child.fen());
    if (!childLookup) continue;
    const holding = movesKeeping(childLookup, defenderResult);
    const dropsMaterial = holding.some((reply) => !!child.get(reply.slice(2, 4) as Parameters<Chess['get']>[0]));
    options.push({ uci, holding: holding.length, dropsMaterial });
  }
  return pickTrickiest(options) ?? bestMoves(lookup)[0] ?? null;
}

/** Learner moves from the lookup of `fenBefore` that keep `expected`. */
export function movesKeeping(lookup: TablebaseLookup, expected: ChallengeResult): string[] {
  return lookup.moves
    .filter((move) => {
      const result = invert(move.verdict);
      return result !== null && keepsResult(expected, result);
    })
    .map((move) => move.uci);
}

/** SAN for a UCI move from `fen`, or the UCI itself if it isn't legal there. */
export function uciToSan(fen: string, uci: string): string {
  try {
    const game = new Chess(fen);
    return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })?.san ?? uci;
  } catch {
    return uci;
  }
}

// ── Session ────────────────────────────────────────────────────────────
// Unlimited retries; an item counts as "first try" only if its first
// answer was right. The challenge is complete once every item is solved.

export interface ItemRecord {
  attempts: number;
  solved: boolean;
  firstTry: boolean;
}

export function newRecords(count: number): ItemRecord[] {
  return Array.from({ length: count }, () => ({ attempts: 0, solved: false, firstTry: false }));
}

export function recordAnswer(records: ItemRecord[], index: number, correct: boolean): ItemRecord[] {
  return records.map((record, i) => {
    if (i !== index || record.solved) return record;
    const attempts = record.attempts + 1;
    return { attempts, solved: correct, firstTry: correct && attempts === 1 };
  });
}

export function challengeSummary(records: ItemRecord[]): { firstTry: number; total: number; complete: boolean } {
  return {
    firstTry: records.filter((record) => record.firstTry).length,
    total: records.length,
    complete: records.length > 0 && records.every((record) => record.solved),
  };
}
