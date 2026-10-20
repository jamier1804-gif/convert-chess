import { Chess, type Move } from 'chess.js';
import { flipOutcome, outcomeForMoveMaker, outcomeForMover, outcomeRank, type Outcome, type Side } from './tablebase';
import type { LookupFn, TablebaseLookup, TablebaseMove } from './turn';

/**
 * The after-the-fact review of one graded play-out: every position with its
 * tablebase verdict (for the eval bar), every learner move graded (for the
 * move badges), and the best-play continuation from where it ended (for
 * "Watch it play out"). Pure apart from the injected lookup.
 *
 * Badges come from the tablebase, so they mean something exact:
 *   blunder: the move changed the result (with the move that kept it)
 *   best:    the only move that kept the result, or one that finished the
 *            job (mate, promotion, winning material)
 *   good:    any other move that kept the result
 */

export type MoveQuality = 'best' | 'good' | 'blunder';

export interface ReviewPly {
  uci: string;
  san: string;
  /** Position after the move. */
  fen: string;
  byLearner: boolean;
  /** The learner's result in the position after the move. Null if unknown. */
  verdict: Outcome | null;
  quality?: MoveQuality;
  /** For a blunder: the move that kept the result (UCI and SAN). */
  better?: { uci: string; san: string };
}

export interface PositionReview {
  start: { fen: string; verdict: Outcome | null };
  /** The moves actually played, both sides. */
  plies: ReviewPly[];
  /** Best play from where it ended, both sides. Empty if the game was over. */
  continuation: ReviewPly[];
}

export interface ReviewInput {
  fen: string;
  sideToPlay: Side;
  moves: string[];
  lookup: LookupFn;
  /** How far the continuation plays on. */
  continuationPlies?: number;
}

export class ReviewError extends Error {}

/** Long enough to reach the promotion or mate in any pool position. */
const DEFAULT_CONTINUATION = 40;
/** A drawn ending shows only how the draw is sealed, not endless shuffling. */
const DRAWN_CONTINUATION = 6;

function apply(game: Chess, uci: string): Move | null {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try { return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}

/** The game is over on the board: no tablebase needed (or available). */
function terminalOutcomeForMover(game: Chess): Outcome | null {
  if (game.isCheckmate()) return 'loss';
  if (game.isStalemate() || game.isInsufficientMaterial() || game.isThreefoldRepetition()) return 'draw';
  return null;
}

async function verdictFor(game: Chess, learner: 'w' | 'b', lookup: LookupFn): Promise<Outcome | null> {
  const terminal = terminalOutcomeForMover(game);
  let mover = terminal;
  if (!mover) {
    try { mover = outcomeForMover((await lookup(game.fen())).category); } catch { mover = null; }
  }
  if (!mover) return null;
  return game.turn() === learner ? mover : flipOutcome(mover);
}

/** What a move does on the board, for ranking. */
function moveFacts(fen: string, uci: string) {
  const game = new Chess(fen);
  const move = apply(game, uci);
  return {
    mate: game.isCheckmate(),
    promotion: move?.promotion === 'q',
    underpromotion: !!move?.promotion && move.promotion !== 'q',
    capture: !!move?.captured,
    pawn: move?.piece === 'p',
    advance: move ? (move.color === 'w' ? Number(move.to[1]) : 9 - Number(move.to[1])) : 0,
  };
}

const FILES = 'abcdefgh';
const distance = (a: string, b: string) =>
  Math.max(Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0])), Math.abs(Number(a[1]) - Number(b[1])));

/** How far the moved piece ends up from the opponent's most advanced pawn, or their king if they have none. */
function chaseDistance(fen: string, uci: string): number {
  const game = new Chess(fen);
  const mover = game.turn();
  let target: string | null = null;
  let best = -1;
  for (const row of game.board()) {
    for (const piece of row) {
      if (!piece || piece.color === mover) continue;
      if (piece.type === 'p') {
        const advance = piece.color === 'w' ? Number(piece.square[1]) : 9 - Number(piece.square[1]);
        if (advance > best) { best = advance; target = piece.square; }
      } else if (piece.type === 'k' && best < 0) {
        target = piece.square;
      }
    }
  }
  return target ? distance(uci.slice(2, 4), target) : 0;
}

/**
 * The move a strong player would choose, given the outcomes on offer: keep
 * the best result, and with a win, finish it the human way (mate, queen,
 * take material, push the most advanced pawn, else the fastest king move).
 * With a loss, resist longest. Null if the tablebase has no moves.
 */
export function bestMove(fen: string, tb: TablebaseLookup): TablebaseMove | null {
  const scored = tb.moves.flatMap((move) => {
    const outcome = outcomeForMoveMaker(move.category);
    return outcome ? [{ move, outcome }] : [];
  });
  if (!scored.length) return null;
  const top = Math.max(...scored.map((entry) => outcomeRank(entry.outcome)));
  const keeping = scored.filter((entry) => outcomeRank(entry.outcome) === top);
  const outcome = keeping[0].outcome;
  const dtz = (move: TablebaseMove) => Math.abs(move.dtz ?? 999);
  const rank = (move: TablebaseMove) => {
    if (outcome === 'loss') {
      // Resist like a person: take material, else chase the most dangerous
      // pawn (or the enemy king), and only then hold out longest.
      const facts = moveFacts(fen, move.uci);
      if (facts.capture) return -1e6;
      return chaseDistance(fen, move.uci) * 1000 - dtz(move);
    }
    if (outcome === 'draw') {
      // Play it out the natural way: take material, queen, push; never underpromote.
      const facts = moveFacts(fen, move.uci);
      if (facts.underpromotion) return 1;
      return facts.capture ? -3 : facts.promotion ? -2 : facts.pawn ? -1 : 0;
    }
    const facts = moveFacts(fen, move.uci);
    if (facts.mate) return -4e6;
    if (facts.promotion) return -3e6;
    if (facts.capture) return -2e6;
    if (facts.pawn) return -1e6 - facts.advance * 1000 + dtz(move);
    return dtz(move);
  };
  return keeping.map((entry) => entry.move).sort((a, b) => rank(a) - rank(b))[0];
}

function grade(fen: string, uci: string, tb: TablebaseLookup): { quality: MoveQuality; better?: { uci: string; san: string } } | null {
  const outcomes = tb.moves.flatMap((move) => {
    const outcome = outcomeForMoveMaker(move.category);
    return outcome ? [{ uci: move.uci, outcome }] : [];
  });
  const played = outcomes.find((entry) => entry.uci === uci);
  if (!played) return null;
  const top = Math.max(...outcomes.map((entry) => outcomeRank(entry.outcome)));
  if (outcomeRank(played.outcome) < top) {
    const best = bestMove(fen, tb);
    const san = best ? apply(new Chess(fen), best.uci)?.san : undefined;
    return { quality: 'blunder', better: best && san ? { uci: best.uci, san } : undefined };
  }
  const keeping = outcomes.filter((entry) => outcomeRank(entry.outcome) === top).length;
  const facts = moveFacts(fen, uci);
  const finishes = played.outcome === 'win' && (facts.mate || facts.promotion || facts.capture);
  return { quality: keeping === 1 || finishes ? 'best' : 'good' };
}

export async function buildReview(input: ReviewInput): Promise<PositionReview> {
  const learner = input.sideToPlay === 'white' ? 'w' : 'b';
  const game = new Chess(input.fen);
  const start = { fen: game.fen(), verdict: await verdictFor(game, learner, input.lookup) };

  const plies: ReviewPly[] = [];
  for (const uci of input.moves) {
    const before = game.fen();
    const byLearner = game.turn() === learner;
    const graded = byLearner ? await input.lookup(before).then((tb) => grade(before, uci, tb)).catch(() => null) : null;
    const move = apply(game, uci);
    if (!move) throw new ReviewError(`illegal move ${uci}`);
    plies.push({
      uci, san: move.san, fen: game.fen(), byLearner,
      verdict: await verdictFor(game, learner, input.lookup),
      ...(graded ? { quality: graded.quality, ...(graded.better ? { better: graded.better } : {}) } : {}),
    });
  }

  const continuation: ReviewPly[] = [];
  const ended = plies.at(-1)?.verdict ?? start.verdict;
  const limit = Math.min(input.continuationPlies ?? DEFAULT_CONTINUATION, ended === 'draw' ? DRAWN_CONTINUATION : Infinity);
  while (continuation.length < limit && !game.isGameOver()) {
    let tb: TablebaseLookup;
    try { tb = await input.lookup(game.fen()); } catch { break; }
    const best = bestMove(game.fen(), tb);
    if (!best) break;
    const byLearner = game.turn() === learner;
    const move = apply(game, best.uci);
    if (!move) break;
    continuation.push({ uci: best.uci, san: move.san, fen: game.fen(), byLearner, verdict: await verdictFor(game, learner, input.lookup) });
    // Winning the last enemy pawn or piece settles it too.
    if (move.captured && game.board().flat().filter((piece) => piece && piece.color === game.turn() && piece.type !== 'k').length === 0) break;
    // A promotion settles a pawn ending: show the reply, then stop.
    if (move.promotion && !game.isGameOver()) {
      try {
        const reply = bestMove(game.fen(), await input.lookup(game.fen()));
        const replyMove = reply ? apply(game, reply.uci) : null;
        if (reply && replyMove) continuation.push({ uci: reply.uci, san: replyMove.san, fen: game.fen(), byLearner: game.turn() !== learner, verdict: await verdictFor(game, learner, input.lookup) });
      } catch { /* the promotion itself is the point */ }
      break;
    }
  }
  return { start, plies, continuation };
}
