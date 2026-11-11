// Checks that a puzzle really teaches the pattern a lesson claims, and writes
// one factual sentence about it from the position. A Lichess theme tag says a
// pattern appears somewhere in a puzzle; these confirm it is what the FIRST
// move does, so the lesson never says "pin" over a puzzle about something
// else. Used by scripts/build-tactics-pool.mjs, which runs this file directly.

import { Chess } from 'chess.js';
import type { Color, PieceSymbol, Square } from 'chess.js';

export type Classifier = (pre: Chess, solution: string[]) => string | null;

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const FILES = 'abcdefgh';
const DIAGONALS: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const STRAIGHTS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

interface Located { square: Square; type: PieceSymbol; color: Color }

const the = (p: { type: PieceSymbol; square: Square }) => `the ${NAME[p.type]} on ${p.square}`;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (items: string[]) => (items.length <= 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

function play(game: Chess, uci: string) {
  return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
}

function pieces(game: Chess, color: Color): Located[] {
  return game.board().flat().filter((c): c is NonNullable<typeof c> => !!c && c.color === color);
}

function kingOf(game: Chess, color: Color): Located {
  return pieces(game, color).find((p) => p.type === 'k')!;
}

/** The first two pieces met walking from a square in one direction. */
function walk(game: Chess, from: Square, [df, dr]: [number, number]): Located[] {
  const found: Located[] = [];
  let f = FILES.indexOf(from[0]) + df;
  let r = Number(from[1]) - 1 + dr;
  while (f >= 0 && f < 8 && r >= 0 && r < 8 && found.length < 2) {
    const piece = game.get(`${FILES[f]}${r + 1}` as Square);
    if (piece) found.push({ ...piece, square: `${FILES[f]}${r + 1}` as Square });
    f += df;
    r += dr;
  }
  return found;
}

function directions(type: PieceSymbol): [number, number][] {
  return type === 'b' ? DIAGONALS : type === 'r' ? STRAIGHTS : type === 'q' ? [...DIAGONALS, ...STRAIGHTS] : [];
}

/** Our first move in the puzzle, played on a copy, with the position before it kept. */
function firstMove(pre: Chess, solution: string[]) {
  const post = new Chess(pre.fen());
  const move = play(post, solution[1]);
  return { post, move, us: move.color, them: other(move.color) };
}

// ── Forks ───────────────────────────────────────────────────────────────────

/** A fork by the given pieces: the moved piece attacks two worthwhile targets at once. */
export const fork = (movers: PieceSymbol[]): Classifier => (pre, solution) => {
  const { post, move, us, them } = firstMove(pre, solution);
  // A checkmate is taught as a mate; "they can only save one" would be wrong when they can save nothing.
  if (!movers.includes(move.piece) || post.isCheckmate()) return null;
  const targets: Located[] = [];
  for (const piece of pieces(post, them)) {
    if (!post.attackers(piece.square, us).includes(move.to)) continue;
    const defended = post.attackers(piece.square, them).length > 0;
    // Worth winning: the king, something worth more than the forking piece, or something left hanging.
    if (piece.type === 'p' && defended) continue;
    if (piece.type === 'k' || VALUE[piece.type] > VALUE[move.piece] || !defended) targets.push(piece);
  }
  // Two loose pawns are not a fork worth teaching.
  if (targets.filter((t) => t.type !== 'p').length < 2) return null;
  return `${move.san} forks ${list(targets.map(the))}. They can only save one.`;
};

// ── Pins and skewers ────────────────────────────────────────────────────────

interface Line { front: Located; back: Located }

/** Enemy pairs lined up behind each other from the square our slider just moved to. */
function linesFrom(post: Chess, move: { piece: PieceSymbol; to: Square }, them: Color): Line[] {
  const lines: Line[] = [];
  for (const dir of directions(move.piece)) {
    const [front, back] = walk(post, move.to, dir);
    if (!front || !back || front.color !== them || back.color !== them) continue;
    // A front piece that can simply take the attacker is not pinned or skewered.
    if (post.attackers(move.to, them).includes(front.square)) continue;
    lines.push({ front, back });
  }
  return lines;
}

/** Our slider pins an enemy piece to something worth more behind it. `toKing` picks the absolute pin. */
export const pin = (toKing: boolean): Classifier => (pre, solution) => {
  const { post, move, them } = firstMove(pre, solution);
  // A pin that is also check or mate is not what the puzzle is about.
  if (post.inCheck()) return null;
  const hit = linesFrom(post, move, them).find(({ front, back }) =>
    front.type !== 'k' && front.type !== 'p' && VALUE[back.type] > VALUE[front.type] && (back.type === 'k') === toKing && (toKing || back.type === 'q' || back.type === 'r'));
  if (!hit) return null;
  return toKing
    ? `${move.san} pins ${the(hit.front)} to the king on ${hit.back.square}. It cannot legally move.`
    : `${move.san} pins ${the(hit.front)} to ${the(hit.back)}. If it moves, you win the ${NAME[hit.back.type]}.`;
};

/** Our slider attacks a valuable piece with a lesser one behind it. */
export const skewer: Classifier = (pre, solution) => {
  const { post, move, them } = firstMove(pre, solution);
  if (post.isCheckmate()) return null;
  const hit = linesFrom(post, move, them).find(({ front, back }) =>
    (front.type === 'k' || front.type === 'q' || front.type === 'r') && VALUE[front.type] > VALUE[back.type] && VALUE[back.type] >= 3);
  if (!hit) return null;
  return `${move.san} attacks ${the(hit.front)} with ${the(hit.back)} behind it. When the ${NAME[hit.front.type]} moves, you take the ${NAME[hit.back.type]}.`;
};

// ── Discovered attacks ──────────────────────────────────────────────────────

/** Our pieces that attack a target after the move but did not before it, other than the piece that moved. */
function uncovered(pre: Chess, post: Chess, move: { from: Square; to: Square }, us: Color, them: Color) {
  const out: { by: Located; target: Located }[] = [];
  for (const target of pieces(post, them)) {
    if (target.type === 'p') continue;
    const before = pre.attackers(target.square, us);
    for (const square of post.attackers(target.square, us)) {
      if (square === move.to || before.includes(square)) continue;
      const by = post.get(square);
      if (by && (by.type === 'b' || by.type === 'r' || by.type === 'q')) out.push({ by: { ...by, square }, target });
    }
  }
  return out;
}

/** Moving one piece uncovers a check from another, and nothing else gives check at the same time. */
export const discoveredCheck: Classifier = (pre, solution) => {
  const { post, move, us, them } = firstMove(pre, solution);
  const king = kingOf(post, them);
  if (!post.inCheck() || post.attackers(king.square, us).length !== 1) return null;
  const hit = uncovered(pre, post, move, us, them).find((u) => u.target.type === 'k');
  if (!hit) return null;
  return `${move.san} moves the ${NAME[move.piece]} out of the way and uncovers check from ${the(hit.by)}.`;
};

/** Moving one piece uncovers an attack on a valuable piece (not the king). */
export const discoveredAttack: Classifier = (pre, solution) => {
  const { post, move, us, them } = firstMove(pre, solution);
  // A real threat: the piece attacked is worth more than its attacker, or has nothing guarding it.
  const hit = uncovered(pre, post, move, us, them).find((u) =>
    u.target.type !== 'k' && VALUE[u.target.type] >= 5 &&
    (VALUE[u.target.type] > VALUE[u.by.type] || post.attackers(u.target.square, them).length === 0));
  if (!hit) return null;
  return `${move.san} moves the ${NAME[move.piece]} out of the way, so ${the(hit.by)} now attacks ${the(hit.target)}.`;
};

/** Two of our pieces give check at once, so the king has to move. */
export const doubleCheck: Classifier = (pre, solution) => {
  const { post, move, us, them } = firstMove(pre, solution);
  const king = kingOf(post, them);
  const checkers = post.attackers(king.square, us);
  if (!post.inCheck() || checkers.length < 2) return null;
  const names = checkers.map((square) => the({ ...post.get(square)!, square }));
  return `${move.san} gives check with two pieces at once: ${list(names)}. The king has to move.`;
};

// ── Removing the defender ───────────────────────────────────────────────────

/** We take a piece that was defending another, and then win the piece it defended. */
export const removeDefender: Classifier = (pre, solution) => {
  if (solution.length < 4) return null;
  const { post, move, us, them } = firstMove(pre, solution);
  if (!move.captured) return null;
  const defender = { type: move.captured, square: move.to };
  const next = post.get(solution[3].slice(2, 4) as Square);
  if (!next || next.color !== them || VALUE[next.type] < 3) return null;
  const target = { ...next, square: solution[3].slice(2, 4) as Square };
  // The captured piece must have been guarding the target in the position we started from.
  if (!pre.attackers(target.square, them).includes(defender.square)) return null;
  void us;
  return `${move.san} takes ${the(defender)}, which was defending ${the(target)}. Now it can be won.`;
};

/**
 * An overloaded piece: one defender has two jobs. Our first move makes it do one of them (it takes on the square we
 * moved to), and our next move does what its other job was stopping: it wins a piece it guarded, or mates on a square
 * it covered.
 */
export const overloaded: Classifier = (pre, solution) => {
  if (solution.length < 4) return null;
  const { post, move, them } = firstMove(pre, solution);
  const reply = play(post, solution[2]);
  if (!reply || reply.to !== move.to || reply.piece === 'k') return null;
  const defender = { type: reply.piece, square: reply.from };
  const next = play(post, solution[3]);
  if (!next || next.to === move.to) return null;
  const mate = post.isCheckmate();
  if (!mate && (!next.captured || VALUE[next.captured] < 3)) return null;
  // Both jobs were the defender's before we started, and it no longer does the second one.
  const guarded = pre.attackers(move.to, them).includes(defender.square) && pre.attackers(next.to, them).includes(defender.square);
  if (!guarded) return null;
  const after = new Chess(pre.fen());
  play(after, solution[1]);
  play(after, solution[2]);
  if (after.attackers(next.to, them).includes(reply.to)) return null;
  const job = mate ? `the square ${next.to}` : the({ type: next.captured!, square: next.to });
  return `${cap(the(defender))} was guarding both ${move.to} and ${job}. ${move.san} makes it take on ${move.to}, and then ${next.san} ${mate ? 'is mate' : 'wins it'}.`;
};

// ── Hanging pieces ─────────────────────────────────────────────────────────

/** We take a piece worth at least a knight that nothing defends, so there is no recapture: a free piece. */
export const hangingPiece: Classifier = (pre, solution) => {
  const { move, them } = firstMove(pre, solution);
  if (!move.captured || move.captured === 'p' || move.captured === 'k') return null;
  const target = { type: move.captured, square: move.to };
  // Anything of theirs that attacks the square could take back, so no attackers means nothing defended it.
  if (pre.attackers(target.square, them).length) return null;
  return `${move.san} takes ${the(target)}, and nothing defends it. A free ${NAME[target.type]}.`;
};

/** We take a more valuable piece with a less valuable one. Even if it is defended, the trade wins material. */
export const tradeUp: Classifier = (pre, solution) => {
  const { move, them } = firstMove(pre, solution);
  if (!move.captured || move.captured === 'k' || move.piece === 'k') return null;
  if (VALUE[move.captured] <= VALUE[move.piece] || VALUE[move.captured] - VALUE[move.piece] < 2) return null;
  // Defended, otherwise it is simply a free piece and belongs to the other lesson.
  if (!pre.attackers(move.to, them).length) return null;
  const mine = { type: move.piece, square: move.from };
  const target = { type: move.captured, square: move.to };
  return `${move.san} takes ${the(target)} with ${the(mine)}. It is defended, but a ${NAME[move.piece]} is worth less than a ${NAME[move.captured]}, so the trade wins material.`;
};

// ── Mates ───────────────────────────────────────────────────────────────────

/** The final position of the whole line, if it ends in checkmate, with the mating move and the king mated. */
function mateOf(pre: Chess, solution: string[]) {
  const game = new Chess(pre.fen());
  let last: ReturnType<typeof play> | null = null;
  for (const uci of solution.slice(1)) last = play(game, uci);
  if (!last || !game.isCheckmate()) return null;
  return { game, last, king: kingOf(game, game.turn()) };
}

/** Neighbouring squares of a king that exist on the board. */
function around(square: Square): Square[] {
  const out: Square[] = [];
  const f = FILES.indexOf(square[0]);
  const r = Number(square[1]) - 1;
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
    if (!df && !dr) continue;
    const nf = f + df, nr = r + dr;
    if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) out.push(`${FILES[nf]}${nr + 1}` as Square);
  }
  return out;
}

/** Mate on the back rank by a rook or queen, the king shut in by its own pieces. `plies` is the solution's length. */
export const backRankMate = (plies: number): Classifier => (pre, solution) => {
  if (solution.length - 1 !== plies) return null;
  const mate = mateOf(pre, solution);
  if (!mate) return null;
  const { game, last, king } = mate;
  const backRank = king.color === 'w' ? '1' : '8';
  const frontRank = king.color === 'w' ? '2' : '7';
  if (king.square[1] !== backRank || (last.piece !== 'r' && last.piece !== 'q') || last.to[1] !== backRank) return null;
  // Every square in front of the king is filled by its own side.
  const blocked = around(king.square).filter((s) => s[1] === frontRank).every((s) => game.get(s)?.color === king.color);
  if (!blocked) return null;
  return `${last.san} is checkmate. The king cannot escape: its own pieces fill the row in front of it.`;
};

/** A smothered mate: a knight gives mate and every square around the king holds its own pieces. */
export const smotheredMate: Classifier = (pre, solution) => {
  const mate = mateOf(pre, solution);
  if (!mate || mate.last.piece !== 'n') return null;
  const { game, last, king } = mate;
  if (!around(king.square).every((s) => game.get(s)?.color === king.color)) return null;
  return `${last.san} is checkmate. The king has no escape: its own pieces fill every square around it.`;
};

/** Any checkmate that ends the line, for patterns Lichess' own tag already identifies. */
export const checkmate: Classifier = (pre, solution) => {
  const mate = mateOf(pre, solution);
  return mate ? `${mate.last.san} is checkmate.` : null;
};

// ── Forced mates and sacrifices ─────────────────────────────────────────────

const WORDS = ['', 'one', 'two', 'three', 'four'];

/** A forced mate in `n`: the whole line, ours and theirs, ends in checkmate on our nth move. */
export const mateIn = (n: number): Classifier => (pre, solution) => {
  if (solution.length !== 2 * n) return null;
  const mate = mateOf(pre, solution);
  if (!mate) return null;
  const { move } = firstMove(pre, solution);
  return `${move.san} starts a forced mate in ${WORDS[n]}, and ${mate.last.san} is checkmate.`;
};

/** We give up a piece worth at least a knight on the first move, they take it, and the attack still ends in checkmate. */
export const sacrificeMate: Classifier = (pre, solution) => {
  if (solution.length < 4) return null;
  const { move } = firstMove(pre, solution);
  if (VALUE[move.piece] < 3 || VALUE[move.piece] === 100) return null;
  // The reply has to take the piece that moved, or the move was not a sacrifice at all.
  if (solution[2].slice(2, 4) !== move.to) return null;
  const mate = mateOf(pre, solution);
  if (!mate) return null;
  return `${move.san} gives up the ${NAME[move.piece]} on ${move.to}, but the attack ends in checkmate with ${mate.last.san}.`;
};

// ── Openings ────────────────────────────────────────────────────────────────

/** The first of several checks that finds something, so one pool can accept any of several patterns. */
export const anyOf = (...checks: Classifier[]): Classifier => (pre, solution) => {
  for (const check of checks) {
    const note = check(pre, solution);
    if (note) return note;
  }
  return null;
};

/** We take something on f7 (or f2 for Black), the square beside the king that the opening so often attacks. */
export const takesOnF7: Classifier = (pre, solution) => {
  const { move, us } = firstMove(pre, solution);
  const square: Square = us === 'w' ? 'f7' : 'f2';
  if (move.to !== square || !move.captured) return null;
  return `${move.san} takes ${the({ type: move.captured, square })}, right beside the king.`;
};

/** Any pattern the Tactics courses teach, found on the first move: a mate, a check of a kind, a fork, pin, skewer or discovered attack. */
export const anyTactic: Classifier = anyOf(
  checkmate, doubleCheck, discoveredCheck,
  fork(['n', 'p', 'q', 'b', 'r']), pin(true), pin(false), skewer, discoveredAttack,
);
