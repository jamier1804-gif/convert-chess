// Defending-side move selection for Convert It.
//
// The failure mode the brief warned about ("engine gives up when losing")
// comes from *skill-limited* Stockfish (Skill Level / UCI_LimitStrength) —
// those settings work by deliberately injecting mistakes, so a defender
// configured that way randomly hangs pieces and conversion feels hollow.
// This never touches those settings. Capped movetime at full strength is a
// different thing — it just sees less far, still defends properly.
//
// Used to also tiebreak among near-equal top lines by "messiness" (more
// material left, more legal replies, avoid trades) instead of always
// playing the literal best move — the idea being a losing defender should
// steer toward complications rather than the cleanest line. In practice
// that read as materially weaker play (a 40cp tolerance band is easily
// enough room to swap the objectively-best move for a visibly worse-looking
// one on every move, not just genuinely-lost positions), so it's gone:
// play the engine's own top choice, full stop.
//   - In tablebase range (≤7 pieces): defend by maximising DTZ — same
//     mechanism that already makes Mate Rush's defense good, and it's
//     objectively optimal.
//   - Outside tablebase range: literally the engine's best line. A
//     single-line search also reaches greater depth than the old MultiPV-5
//     search in the same movetime budget, so this is strictly stronger.

import { Chess } from 'chess.js';
import { getTablebaseCategoryAndMove } from './tablebase';
import type { StockfishClient, StockfishLine } from './stockfishClient';

// Structural, not the full StockfishClient — evalPosition only ever calls
// getBestMove. This lets other callers (e.g. convertIt.ts's position
// validation, which only has a minimal { getBestMove } test double, not a
// real init/analyze/destroy-capable client) pass their own engine
// reference straight through without needing to fake the rest of the
// interface. Any real StockfishClient already satisfies this.
type BestMoveEngine = Pick<StockfishClient, 'getBestMove'>;

const TABLEBASE_PIECE_LIMIT = 7;

function pieceCount(fen: string): number {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

export interface DefenderMoveOptions {
  movetimeMs?: number;
  // Only applies to the tablebase lookup, not the engine search — kept
  // separate from movetimeMs so a caller doing many lookups in a loop
  // (e.g. position validation, rerolling candidates) can bound worst-case
  // latency tighter than a single live-round move needs to.
  tablebaseTimeoutMs?: number;
}

// Injectable the same way the engine client already is — defaults to the
// real Lichess lookup in production, lets tests substitute a
// deterministic stub instead of making a live network call every time a
// position lands in tablebase range.
export type TablebaseLookup = (
  fen: string,
  timeoutMs?: number,
) => Promise<{ uci: string | null; category: string | null; dtz: number | null; dtm: number | null }>;

export interface DefenderMoveResult {
  uci: string | null;
  // How good the position is for the side who just moved (the attacker/
  // player), NOT the defender — i.e. this is what Convert It's "did the
  // player just throw the win away" check reads. Large sentinel magnitude
  // (±100000) for tablebase results, since DTZ isn't a centipawn value;
  // real centipawns from the Stockfish path.
  attackerCp: number | null;
}

export interface PositionEvalResult {
  uci: string | null;
  /** Engine principal variation in UCI notation (engine path only). */
  pv?: string[];
  // White-positive centipawns (or the same ±100000-scale sentinel used
  // for mate/tablebase results) for the position `fen` describes, from
  // whichever side is actually to move there — not assumed to be either
  // color. getDefenderMove below is a thin Convert-It-specific wrapper of
  // this that's always called with Black to move (the defender), which is
  // why its field is named attackerCp rather than whiteCp — same number,
  // clearer at that call site.
  whiteCp: number | null;
  // True when whiteCp came from the exact tablebase (a confirmed win/
  // loss/draw within TABLEBASE_PIECE_LIMIT pieces), false when it's a
  // heuristic engine-search estimate. Matters to any caller that wants to
  // treat the number as a categorical verdict (win/draw/loss) rather than
  // just a magnitude — a raw engine eval of exactly 0 is not the same
  // claim as a tablebase-confirmed draw, and callers that conflated the
  // two were exactly how the "eval says dead draw" mate-misgrading bug
  // happened in the first place (see generateValidatedConvertPosition).
  exact: boolean;
  // Raw distance-to-zeroing from the tablebase, when exact is true (null
  // otherwise — not a centipawn-scale concept for the engine path). A
  // tablebase "win" is a boolean verdict, not a magnitude — cp can't tell
  // a laughably trivial mate-in-a-few apart from a narrow, technical
  // conversion that's easy to bungle. dtz is the closest thing to a
  // difficulty signal generation-time validation has for these positions
  // (see generateValidatedConvertPosition's DTZ-band gate).
  dtz: number | null;
  // White-positive distance to mate in full moves, when known — from the
  // tablebase's own dtm (converted from plies) or the engine's own "score
  // mate N" (already move-scale, not plies). Null whenever the position
  // isn't actually a forced mate, or a mate is known but the exact count
  // isn't (Lichess's 7-man tables carry dtz for every win/loss but not
  // always dtm). This is what lets a caller show "M4" instead of a bare
  // "±100000-scale number means mate, but who knows how far off."
  mateInN: number | null;
}

// The single source of truth for "how good is this position, and what's
// the best move here" — tablebase-exact within TABLEBASE_PIECE_LIMIT
// pieces, engine-search otherwise. Every caller that needs an eval or a
// best move for a Convert It position should go through this (directly,
// or via getDefenderMove below) rather than calling stockfish.getBestMove
// itself — a second, parallel implementation is exactly how the live
// round and the "watch it play out" replay ended up disagreeing about the
// same position (the replay used to call the engine directly, skipping
// the tablebase check this function does, and could show a completely
// different — wrong — eval for a position the live round had already
// graded correctly).
export async function evalPosition(
  fen: string,
  stockfish: BestMoveEngine,
  opts: DefenderMoveOptions = {},
  tablebaseLookup: TablebaseLookup = getTablebaseCategoryAndMove,
): Promise<PositionEvalResult> {
  const sideToMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  if (pieceCount(fen) <= TABLEBASE_PIECE_LIMIT) {
    const tb = await tablebaseLookup(fen, opts.tablebaseTimeoutMs);
    // category is from the POV of whichever side is to move in `fen` —
    // only negate when translating a Black-to-move verdict into White's
    // perspective. Each confident category is handled explicitly;
    // 'unknown'/'maybe-win'/'maybe-loss' (and a null category, e.g. a
    // lookup that returned a move but no verdict) mean the tablebase
    // couldn't say — that's "no data," and no-data must never collapse to
    // a number that reads as "you blundered" (0 is below STILL_WINNING_CP,
    // so a silent fallback there would instantly end the round on missing
    // information). Those fall through to the engine path below instead.
    const sign = sideToMove === 'w' ? 1 : -1;
    // dtm from Lichess is in plies; UCI/engine mate counts (and this
    // field, for consistency) are in full moves.
    const dtmInMoves = tb.dtm != null ? Math.ceil(Math.abs(tb.dtm) / 2) : null;
    // Lichess's dtz is signed from the mover's own perspective — positive
    // when the side to move is winning, negative when losing. The
    // ±100000 sentinel formulas below (and dtz's other consumer, the
    // offline pool generator's difficulty band) both treat it as a plain
    // magnitude, so it's normalized here rather than at every call site.
    // Currently inert for the live app (whiteCp's magnitude only ever
    // gets compared against Convert It's still-winning floor, and real dtz values are
    // dwarfed by the ±100000 scale either way), but a 'loss'-category dtz
    // left signed pushes whiteCp's magnitude past the documented ±100000
    // ceiling and inverts the "longer win = smaller magnitude" relationship
    // the 'win' branch relies on — see generate_convert_it_pool.py's
    // tablebase_eval for where this exact bug was caught (mining Convert
    // It's rook-pawn-vs-rook archetype, the first tablebase-exact path
    // ever hit for a losing-mover position).
    const dtzMagnitude = tb.dtz != null ? Math.abs(tb.dtz) : null;
    if (tb.uci && tb.category === 'loss') {
      return {
        uci: tb.uci, whiteCp: sign * (-100000 + (dtzMagnitude ?? 0) * 10), exact: true, dtz: dtzMagnitude,
        mateInN: dtmInMoves != null ? sign * -dtmInMoves : null,
      };
    }
    if (tb.uci && tb.category === 'win') {
      return {
        uci: tb.uci, whiteCp: sign * (100000 - (dtzMagnitude ?? 0) * 10), exact: true, dtz: dtzMagnitude,
        mateInN: dtmInMoves != null ? sign * dtmInMoves : null,
      };
    }
    if (tb.uci && (tb.category === 'draw' || tb.category === 'cursed-win' || tb.category === 'blessed-loss')) {
      // A genuine draw really is "you let the win slip" — 0 is the
      // correct verdict here, not a stand-in for missing data.
      // cursed-win / blessed-loss only differ under the 50-move rule, which
      // is the rule a learner plays under — graded as an exact draw, same
      // as src/lib/practice/tablebase.ts and src/lib/courses/tablebase.ts.
      return { uci: tb.uci, whiteCp: 0, exact: true, dtz: dtzMagnitude, mateInN: null };
    }
    // Tablebase miss, or a category we're not confident enough in to grade
    // — fall through to the engine rather than stalling the round or
    // fabricating a verdict from missing data.
  }

  const best = await stockfish.getBestMove(fen, { movetimeMs: opts.movetimeMs ?? 700 });
  if (!best.uci) return { uci: null, whiteCp: null, exact: false, dtz: null, mateInN: null };

  // stockfish.getBestMove() already normalizes cp to White-positive (see
  // stockfishClient.ts) regardless of whose turn it is — no negation
  // needed here. Mate scores have no cp component — convert to the same
  // ±100000 sentinel used everywhere else in this file, not null (a null
  // silently reading as 0/"equal" is the same class of bug as the
  // tablebase 0-fallback this function's tablebase branch guards against).
  const whiteCp = best.cp ?? (best.mate != null ? Math.sign(best.mate) * 100000 : null);
  return { uci: best.uci, pv: best.pv, whiteCp, exact: false, dtz: null, mateInN: best.mate ?? null };
}

// Convert-It-specific: always called with the defender (Black) to move,
// so "White-positive" and "attacker-positive" are the same number — this
// just renames the field for clarity at those call sites. See evalPosition
// for the actual tablebase-first/engine-fallback logic.
export async function getDefenderMove(
  fen: string,
  stockfish: BestMoveEngine,
  opts: DefenderMoveOptions = {},
): Promise<DefenderMoveResult> {
  const { uci, whiteCp } = await evalPosition(fen, stockfish, opts);
  return { uci, attackerCp: whiteCp };
}

function fenAfterUci(fen: string, uci: string): string | null {
  try {
    const chess = new Chess(fen);
    const mv = chess.move({
      from: uci.slice(0, 2), to: uci.slice(2, 4),
      promotion: uci.length >= 5 ? uci[4] : 'q',
    });
    return mv ? chess.fen() : null;
  } catch {
    return null;
  }
}

const winDrawLossOf = (whiteCp: number): -1 | 0 | 1 => (whiteCp > 0 ? 1 : whiteCp < 0 ? -1 : 0);

// Structural safety net, not a heuristic: if a move cannot correctly be
// shown to have cost anything, it cannot correctly be graded as "the
// slip" — that verdict is a contradiction by definition. Any future sign/
// sentinel/threshold bug that makes a sound move look catastrophic (this
// is what happened with the `-bestCp` bug above) gets caught here before
// it reaches the player as a false "you threw it away."
//
// Within tablebase range, "sound" is graded exactly: does the move keep
// White in the same win/draw/loss category it already had? This is
// deliberately not "was it literally the #1 line" — converting a
// tablebase win never requires finding the single fastest mate, only not
// losing the win, so grading every non-fastest-but-still-winning move as
// unsound would blame moves that never actually cost anything. Both sides
// of the comparison go through evalPosition (the same tablebase-exact
// source of truth used everywhere else in Convert It) rather than parsing
// the tablebase API's own per-move fields directly, which have their own
// perspective conventions this file has already been burned by getting
// wrong once (see the sign-flip comments above).
//
// Outside tablebase range, or if either side of the comparison couldn't
// get an exact verdict, falls back to literal engine-top-line matching —
// the original heuristic, unchanged.
export async function isEngineTopMove(
  fenBefore: string,
  uci: string,
  stockfish: StockfishClient,
  movetimeMs = 400,
): Promise<boolean> {
  if (pieceCount(fenBefore) <= TABLEBASE_PIECE_LIMIT) {
    try {
      const before = await evalPosition(fenBefore, stockfish, { movetimeMs });
      if (before.exact && before.whiteCp !== null) {
        const fenAfter = fenAfterUci(fenBefore, uci);
        if (fenAfter) {
          const after = await evalPosition(fenAfter, stockfish, { movetimeMs });
          if (after.exact && after.whiteCp !== null) {
            return winDrawLossOf(after.whiteCp) >= winDrawLossOf(before.whiteCp);
          }
        }
      }
    } catch { /* fall through to the engine check below */ }
  }

  try {
    const lines = await stockfish.analyze(fenBefore, { movetimeMs, multipv: 1 });
    return lines.length > 0 && lines[0].uci === uci;
  } catch {
    return false;
  }
}

/**
 * How far below the engine's best line (in centipawns, for the side to move)
 * a move may score and still count as a sound human alternative, outside
 * tablebase range.
 */
export const HUMAN_ENGINE_MARGIN_CP = 25;

/**
 * The moves from a MultiPV search (best first, for the side to move) that
 * a human-like computer may choose between: those within
 * HUMAN_ENGINE_MARGIN_CP of the best. Any mate score on the board means
 * precision matters, so only the best line survives then.
 */
export function humanEngineOptions(lines: Pick<StockfishLine, 'uci' | 'cp' | 'mate'>[], marginCp = HUMAN_ENGINE_MARGIN_CP): string[] {
  const best = lines[0];
  if (!best?.uci) return [];
  if (best.cp === null || lines.some((line) => line.mate !== null)) return [best.uci];
  const bestCp = best.cp;
  return lines
    .filter((line) => line.uci && line.cp !== null && Math.abs(line.cp - bestCp) <= marginCp)
    .map((line) => line.uci);
}
