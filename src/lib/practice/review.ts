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
  /** Moves to a forced mate, if known: positive when the learner mates, negative when mated, 0 = checkmate on the board. */
  mate?: number | null;
  quality?: MoveQuality;
  /** For a blunder: the move that kept the result (UCI and SAN). */
  better?: { uci: string; san: string };
}

export interface PositionReview {
  start: { fen: string; verdict: Outcome | null; mate?: number | null };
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
  /**
   * Distance to mate (Lichess DTM), optional: plies from the side to move's
   * view (positive: it mates), and each move's DTM from the view of the side
   * to move after it. Null when unknown.
   */
  mateInfo?: (fen: string) => Promise<{ dtm: number | null; moves: { uci: string; dtm: number | null }[] } | null>;
}

export class ReviewError extends Error {}

/** Long enough to reach the promotion or mate in any pool position. */
const DEFAULT_CONTINUATION = 40;
/** A drawn ending needs enough play to show why the win disappeared, while
 * still stopping before best play turns into repetitive shuffling. */
const DRAWN_CONTINUATION = 12;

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

/**
 * Moves to mate from the learner's view (see ReviewPly.mate), or null.
 * With one queen or rook against a bare king and no pawns, the only
 * zeroing move left is the mate itself, so Syzygy's DTZ is the mate
 * distance exactly. Anything else asks `distanceToMate` (Lichess DTM).
 */
async function mateFor(fen: string, verdict: Outcome | null, learner: 'w' | 'b', input: ReviewInput): Promise<number | null> {
  if (verdict !== 'win' && verdict !== 'loss') return null;
  const game = new Chess(fen);
  if (game.isCheckmate()) return 0;
  const sign = verdict === 'win' ? 1 : -1;
  const pieces = game.board().flat().filter((piece) => piece && piece.type !== 'k');
  const winner = (verdict === 'win') === (learner === 'w') ? 'w' : 'b';
  const lone = pieces.length === 1 && pieces[0]!.color === winner && (pieces[0]!.type === 'q' || pieces[0]!.type === 'r');
  let plies: number | null = null;
  if (lone) {
    try { plies = (await input.lookup(fen)).dtz; } catch { plies = null; }
  }
  // Lichess only for pure mates (few positions, short lines). Pawn endings
  // are a long way from mate, and the bar just says "Win" there.
  if (plies === null && input.mateInfo && bareKingMate(game)) plies = (await input.mateInfo(fen).catch(() => null))?.dtm ?? null;
  return plies === null || plies === 0 ? null : sign * Math.ceil(Math.abs(plies) / 2);
}

/** No pawns, and one side has only its king: a pure mating ending. */
function bareKingMate(game: Chess): boolean {
  const pieces = game.board().flat().filter((piece) => piece && piece.type !== 'k');
  return pieces.length > 0 && new Set(pieces.map((piece) => piece!.color)).size === 1 && !pieces.some((piece) => piece!.type === 'p');
}

/**
 * In a pawnless mate against a bare king with two or more attacking pieces,
 * DTZ-best play happily gives a piece away (that resets the count), which
 * looks absurd. There, pick by distance to mate instead: the fastest mate
 * for the attacker, the longest resistance for the king. Null to fall back.
 */
async function fastestMate(game: Chess, tb: TablebaseLookup, input: ReviewInput): Promise<TablebaseMove | null> {
  if (!bareKingMate(game)) return null;
  if (!input.mateInfo) return boxIn(game, tb);
  const pieces = game.board().flat().filter((piece) => piece && piece.type !== 'k');
  if (pieces.length < 2) return null;
  // Lichess gives a mating move no DTM, just mates; take it first.
  const mating = tb.moves.find((move) => moveFacts(game.fen(), move.uci).mate);
  if (mating) return mating;
  const info = await input.mateInfo(game.fen()).catch(() => null);
  if (!info?.moves.length) return boxIn(game, tb);
  const dtm = new Map(info.moves.map((move) => [move.uci, move.dtm]));
  const attacking = pieces[0]!.color === game.turn();
  const candidates = tb.moves.filter((move) => {
    const value = dtm.get(move.uci);
    if (typeof value !== 'number') return false;
    // The attacker keeps the win; the king has nothing to keep.
    return attacking ? outcomeForMoveMaker(move.category) === 'win' : true;
  });
  if (!candidates.length) return null;
  const plies = (move: TablebaseMove) => Math.abs(dtm.get(move.uci) as number);
  return candidates.sort((a, b) => attacking ? plies(a) - plies(b) : plies(b) - plies(a))[0];
}

/**
 * A pure mate without DTM to hand: the textbook method. The attacker mates
 * if it can, never hangs a piece, and otherwise drives the lone king to the
 * edge, takes its squares and brings its own king up; the lone king heads
 * for the centre. Weights tuned offline: mates in all 60 ladder-mate pool
 * positions (about 14 plies on average) with no DTM at all.
 */
function boxIn(game: Chess, tb: TablebaseLookup): TablebaseMove | null {
  const fen = game.fen();
  const pieces = game.board().flat().filter((piece) => piece && piece.type !== 'k');
  if (pieces.length < 2) return null;
  const attacking = pieces[0]!.color === game.turn();
  const seen = new Set(game.history({ verbose: true }).map((move) => move.before.split(' ').slice(0, 2).join(' ')));
  const fromEdge = (square: string) => Math.min(FILES.indexOf(square[0]), 7 - FILES.indexOf(square[0]), Number(square[1]) - 1, 8 - Number(square[1]));
  const scored = tb.moves.flatMap((move) => {
    if (attacking && outcomeForMoveMaker(move.category) !== 'win') return [];
    const after = new Chess(fen);
    if (!apply(after, move.uci)) return [];
    if (after.isCheckmate()) return [{ move, score: -1e9 }];
    const repeats = seen.has(after.fen().split(' ').slice(0, 2).join(' ')) ? 50 : 0;
    if (!attacking) return [{ move, score: repeats - fromEdge(move.uci.slice(2, 4)) }];
    const hangs = after.moves({ verbose: true }).some((reply) => reply.captured) ? 1e7 : 0;
    const kings = after.board().flat().filter((piece) => piece?.type === 'k');
    const lone = kings.find((piece) => piece!.color === after.turn())!.square;
    const own = kings.find((piece) => piece!.color !== after.turn())!.square;
    return [{ move, score: hangs + repeats + after.moves().length * 3 + fromEdge(lone) * 50 + distance(lone, own) * 4 }];
  });
  return scored.sort((a, b) => a.score - b.score)[0]?.move ?? null;
}

/** Placement and side to move after `uci`: what threefold repetition compares. */
function positionKey(fen: string, uci: string): string {
  const game = new Chess(fen);
  return apply(game, uci) ? game.fen().split(' ').slice(0, 2).join(' ') : '';
}

const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/** What a move does on the board, for ranking. */
function moveFacts(fen: string, uci: string) {
  const game = new Chess(fen);
  const move = apply(game, uci);
  // Can the opponent now take one of the mover's pieces (not a pawn)?
  const hangs = !!move && game.moves({ verbose: true }).some((reply) => reply.captured && reply.captured !== 'p');
  // Can it take one for free (nothing recaptures)? That's giving a piece away.
  const loose = !!move && game.moves({ verbose: true }).some((reply) => {
    if (!reply.captured || reply.captured === 'p') return false;
    const after = new Chess(game.fen());
    after.move(reply.san);
    return !after.moves({ verbose: true }).some((back) => back.to === reply.to && back.captured);
  });
  // Can it win material outright: take a piece for free, or with something
  // cheaper (a pawn taking a rook loses the exchange even if the king takes
  // back, as in the Vancura playout's Rd6?? cxd6)?
  const drops = loose || (!!move && game.moves({ verbose: true }).some((reply) =>
    !!reply.captured && reply.captured !== 'p' && PIECE_VALUE[reply.piece] < PIECE_VALUE[reply.captured]));
  return {
    hangs,
    loose,
    drops,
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
export function bestMove(fen: string, tb: TablebaseLookup, seen: ReadonlySet<string> = new Set()): TablebaseMove | null {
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
      // Resist like a person: never give a piece away, take material, else
      // chase the most dangerous pawn (or the enemy king), and only then
      // hold out longest.
      const facts = moveFacts(fen, move.uci);
      const loose = facts.drops ? 1e7 : 0;
      if (facts.capture) return loose - 1e6;
      return loose + chaseDistance(fen, move.uci) * 1000 - dtz(move);
    }
    if (outcome === 'draw') {
      // Play it out the natural way: take material, queen, push; never underpromote.
      const facts = moveFacts(fen, move.uci);
      if (facts.underpromotion) return 1;
      return facts.capture ? -3 : facts.promotion ? -2 : facts.pawn ? -1 : 0;
    }
    const facts = moveFacts(fen, move.uci);
    if (facts.mate) return -4e6;
    // Back to a position already on the board: shuffling checks into a
    // threefold repetition turns a won playout into a draw by rule.
    const repeats = seen.size && seen.has(positionKey(fen, move.uci)) ? 5e6 : 0;
    // A promotion that keeps the win is how it's won, even when the new
    // queen can be taken (the tablebase says it still wins); without this
    // the winner checked forever instead of queening (N2, 21 Oct review).
    if (facts.promotion) return repeats - 3e6;
    // Giving a piece away can be "faster" by DTZ (it resets the count) but
    // is never how anyone wins; only do it if nothing else wins.
    const hangs = facts.hangs ? 1e7 : 0;
    if (facts.capture) return hangs + repeats - 2e6;
    if (facts.pawn) return hangs + repeats - 1e6 - facts.advance * 1000 + dtz(move);
    return hangs + repeats + dtz(move);
  };
  const ranked = keeping.map((entry) => ({ move: entry.move, rank: rank(entry.move) }));
  return ranked.sort((a, b) => a.rank - b.rank)[0].move;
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
    const seen = new Set([...game.history({ verbose: true }).map((played) => played.before), game.fen()].map((fen) => fen.split(' ').slice(0, 2).join(' ')));
    const best = (await fastestMate(game, tb, input)) ?? bestMove(game.fen(), tb, seen);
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
  // Mate distances last, all at once: some may need a network lookup.
  const all: { fen: string; verdict: Outcome | null; mate?: number | null }[] = [start, ...plies, ...continuation];
  const queue = [...all];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) item.mate = await mateFor(item.fen, item.verdict, learner, input);
  }));
  return { start, plies, continuation };
}
