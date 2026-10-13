// Lesson-concept geometry for Lesson Challenges. The tablebase proves a
// challenge is chess-correct; these prove it is about the LESSON — that the
// result really is decided by the rule the lesson taught, not by something
// else in the position. The build compares both and rejects the challenge
// when they disagree.

import { Chess } from 'chess.js';

const FILES = 'abcdefgh';

function pieces(fen) {
  const out = [];
  const game = new Chess(fen);
  for (const row of game.board()) {
    for (const piece of row) if (piece) out.push(piece);
  }
  return out;
}

const chebyshev = (a, b) => Math.max(
  Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0])),
  Math.abs(Number(a[1]) - Number(b[1])),
);

/**
 * Rule of the Square for king + pawn vs king: does the lone king catch the
 * pawn? Returns 'catch' or 'promote', or null when the position is not a
 * single pawn against a bare king.
 *
 * The pawn needs n moves to promote (one fewer from its starting square,
 * because of the two-square first move). The king catches it when its
 * distance to the promotion square is at most n with the pawn's side to
 * move, or n + 1 with the king's side to move (it gets the first step).
 */
export function squareVerdict(fen) {
  const all = pieces(fen);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 1 || all.length !== 3) return null;
  const pawn = pawns[0];
  const defenderColor = pawn.color === 'w' ? 'b' : 'w';
  const defenderKing = all.find((p) => p.type === 'k' && p.color === defenderColor);

  const rank = Number(pawn.square[1]);
  const advanced = pawn.color === 'w' ? rank : 9 - rank; // 2..7 from the pawn's side
  const movesToPromote = 8 - advanced - (advanced === 2 ? 1 : 0);
  const promotionSquare = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  const distance = chebyshev(defenderKing.square, promotionSquare);
  const defenderToMove = new Chess(fen).turn() === defenderColor;
  return distance <= movesToPromote + (defenderToMove ? 1 : 0) ? 'catch' : 'promote';
}

/** The pawn side's king moved to each corner, farthest from the pawn first.
 * If the result is unchanged with that king far away, it was only a
 * bystander and the square alone decides the race. Callers must still
 * legality-check each candidate. */
export function attackerKingFarAwayCandidates(fen) {
  const all = pieces(fen);
  const pawn = all.find((p) => p.type === 'p');
  const attackerKing = all.find((p) => p.type === 'k' && p.color === pawn.color);
  return ['a1', 'a8', 'h1', 'h8']
    .filter((sq) => sq !== pawn.square && !all.some((p) => p.square === sq && p !== attackerKing))
    .sort((a, b) => chebyshev(b, pawn.square) - chebyshev(a, pawn.square))
    .map((corner) => {
      const game = new Chess(fen);
      game.remove(attackerKing.square);
      game.put({ type: 'k', color: pawn.color }, corner);
      return game.fen();
    });
}

// Squares between two kings facing each other on a file or rank, or null
// when they don't share one.
function squaresBetweenFacingKings(fen) {
  const [a, b] = pieces(fen).filter((p) => p.type === 'k').map((p) => p.square);
  const df = Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0]));
  const dr = Math.abs(Number(a[1]) - Number(b[1]));
  if (df === 0) return dr - 1;
  if (dr === 0) return df - 1;
  return null;
}

/** Kings on the same file or rank with exactly one square between them. */
export function kingsInDirectOpposition(fen) {
  return squaresBetweenFacingKings(fen) === 1;
}

/** Kings on the same file or rank with three or five squares between them. */
export function kingsInDistantOpposition(fen) {
  const between = squaresBetweenFacingKings(fen);
  return between === 3 || between === 5;
}

/** Whether `color` ('w'|'b') has a passed pawn: no enemy pawn ahead of it on
 *  its own or an adjacent file. */
export function hasPassedPawn(fen, color) {
  const all = pieces(fen);
  const enemy = all.filter((p) => p.type === 'p' && p.color !== color);
  return all.some((p) => {
    if (p.type !== 'p' || p.color !== color) return false;
    const file = FILES.indexOf(p.square[0]);
    const rank = Number(p.square[1]);
    return !enemy.some((e) => Math.abs(FILES.indexOf(e.square[0]) - file) <= 1
      && (color === 'w' ? Number(e.square[1]) > rank : Number(e.square[1]) < rank));
  });
}

/** A pure pawn race: each side has one pawn, and with the other pawn taken
 *  off the board each pawn would outrun the enemy king (rule of the square,
 *  same side to move). Null when that board can't be set up legally. */
export function isPureRace(fen) {
  const all = pieces(fen);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 2 || pawns[0].color === pawns[1].color || all.length !== 4) return false;
  return pawns.every((keep) => {
    const game = new Chess(fen);
    const other = pawns.find((p) => p !== keep);
    game.remove(other.square);
    return squareVerdict(game.fen()) === 'promote';
  });
}

export function isPawnMove(fen, uci) {
  return new Chess(fen).get(uci.slice(0, 2))?.type === 'p';
}

/** A pawn stepping straight forward onto a square an enemy pawn attacks:
 *  offering itself to break through. */
export function isPawnSacrifice(fen, uci) {
  const game = new Chess(fen);
  const piece = game.get(uci.slice(0, 2));
  if (piece?.type !== 'p' || uci[0] !== uci[2]) return false;
  const to = uci.slice(2, 4);
  const ahead = piece.color === 'w' ? 1 : -1;
  return [-1, 1].some((df) => {
    const file = FILES.indexOf(to[0]) + df;
    if (file < 0 || file > 7) return false;
    const attacker = game.get(FILES[file] + (Number(to[1]) + ahead));
    return attacker?.type === 'p' && attacker.color !== piece.color;
  });
}

/** Outflanking: a king move by the side to move that gets closer to the
 *  enemy's pawn (its target) without getting any closer to the enemy king —
 *  going round it rather than straight at it. Needs exactly one enemy pawn. */
export function goesRound(fen, uci) {
  const game = new Chess(fen);
  const color = game.turn();
  const all = pieces(fen);
  const king = all.find((p) => p.type === 'k' && p.color === color);
  if (uci.slice(0, 2) !== king.square) return false;
  const enemyKing = all.find((p) => p.type === 'k' && p.color !== color);
  const targets = all.filter((p) => p.type === 'p' && p.color !== color);
  if (targets.length !== 1) return false;
  const to = uci.slice(2, 4);
  return chebyshev(to, targets[0].square) < chebyshev(king.square, targets[0].square)
    && chebyshev(to, enemyKing.square) >= chebyshev(king.square, enemyKing.square);
}

// Squares `color`'s king may not step onto: next to the enemy king or
// attacked by an enemy pawn.
function forbiddenFor(fen, color) {
  const out = new Set();
  for (const p of pieces(fen)) {
    if (p.color === color) continue;
    const f = FILES.indexOf(p.square[0]);
    const r = Number(p.square[1]);
    if (p.type === 'k') {
      for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
        if (f + df >= 0 && f + df < 8 && r + dr >= 1 && r + dr <= 8) out.add(FILES[f + df] + (r + dr));
      }
    } else if (p.type === 'p') {
      const ahead = p.color === 'w' ? 1 : -1;
      for (const df of [-1, 1]) if (f + df >= 0 && f + df < 8) out.add(FILES[f + df] + (r + ahead));
    }
  }
  return out;
}

/** How many king moves `color`'s king needs to reach `target`, walking round
 *  the squares the enemy king and pawns control (pieces stay where they are).
 *  Infinity when it can't get there. */
export function kingRouteLength(fen, color, target) {
  const start = pieces(fen).find((p) => p.type === 'k' && p.color === color).square;
  const blocked = forbiddenFor(fen, color);
  const seen = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const sq = queue.shift();
    if (sq === target) return seen.get(sq);
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]);
    for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
      const nf = f + df;
      const nr = r + dr;
      if ((!df && !dr) || nf < 0 || nf > 7 || nr < 1 || nr > 8) continue;
      const next = FILES[nf] + nr;
      if (seen.has(next) || (blocked.has(next) && next !== target)) continue;
      seen.set(next, seen.get(sq) + 1);
      queue.push(next);
    }
  }
  return Infinity;
}

/** Body-checking: after the move at `fenAfterMove`, the enemy king's route to
 *  `target` is longer than the straight-line distance — the mover's king is
 *  in its way. */
export function forcesDetour(fenAfterMove, enemyColor, target) {
  const enemy = pieces(fenAfterMove).find((p) => p.type === 'k' && p.color === enemyColor).square;
  return kingRouteLength(fenAfterMove, enemyColor, target) > chebyshev(enemy, target);
}

// The single enemy pawn of the side to move at `fen`, if there is one.
function lonePawnOfEnemy(fen) {
  const color = new Chess(fen).turn();
  const enemy = pieces(fen).filter((p) => p.type === 'p' && p.color !== color);
  return enemy.length === 1 ? enemy[0] : null;
}

/** Queen against pawn, from the queen side's point of view at `fen`: does
 *  the enemy pawn threaten to queen next move (one step away, promotion
 *  square empty)? */
export function pawnThreatensToQueen(fen) {
  const pawn = lonePawnOfEnemy(fen);
  if (!pawn) return false;
  const promo = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  const oneStep = pawn.color === 'w' ? pawn.square[1] === '7' : pawn.square[1] === '2';
  return oneStep && !new Chess(fen).get(promo);
}

/** The queen-against-pawn rule for the queen side's move `uci` at `fen`:
 *  when the pawn threatens to queen, check, attack the pawn or control its
 *  promotion square; when it doesn't, bring the king closer (a check or an
 *  attacking queen move is fine too). */
export function followsQueenRule(fen, uci) {
  const pawn = lonePawnOfEnemy(fen);
  if (!pawn) return false;
  const promo = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  const me = new Chess(fen).turn();
  const after = new Chess(fen);
  after.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const queen = after.board().flat().find((p) => p?.type === 'q' && p.color === me);
  const queenHits = (sq) => !!queen && after.attackers(sq, me).includes(queen.square);
  const forcing = after.inCheck() || (after.get(pawn.square)?.type !== 'p') || queenHits(pawn.square) || queenHits(promo);
  if (pawnThreatensToQueen(fen)) return forcing;
  const king = pieces(fen).find((p) => p.type === 'k' && p.color === me).square;
  const kingCloser = uci.slice(0, 2) === king && chebyshev(uci.slice(2, 4), pawn.square) < chebyshev(king, pawn.square);
  return forcing || kingCloser;
}

/** Queen against a rook or bishop pawn on the brink: the only pawn on the
 *  board is on the a-, c-, f- or h-file one step from promotion, its king
 *  is beside it or on the promotion square, and the other side has a queen.
 *  Returns { pawn, promo, pawnColor } or null. */
export function queenStalemateStructure(fen) {
  const all = pieces(fen);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 1 || !'acfh'.includes(pawns[0].square[0])) return null;
  const pawn = pawns[0];
  const oneStep = pawn.color === 'w' ? pawn.square[1] === '7' : pawn.square[1] === '2';
  const promo = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  const king = all.find((p) => p.type === 'k' && p.color === pawn.color).square;
  const hasQueen = all.some((p) => p.type === 'q' && p.color !== pawn.color);
  if (!oneStep || !hasQueen || (king !== promo && chebyshev(king, pawn.square) !== 1)) return null;
  return { pawn: pawn.square, promo, pawnColor: pawn.color };
}

/** The same position with `color`'s king on the legal corner farthest from
 *  `from` (a square), or null if no corner is free and legal. */
export function withKingFarFrom(fen, color, from, isLegal) {
  const all = pieces(fen);
  const king = all.find((p) => p.type === 'k' && p.color === color);
  const corners = ['a1', 'a8', 'h1', 'h8']
    .filter((sq) => !all.some((p) => p.square === sq))
    .sort((a, b) => chebyshev(b, from) - chebyshev(a, from));
  for (const corner of corners) {
    const game = new Chess(fen);
    game.remove(king.square);
    game.put({ type: 'k', color }, corner);
    if (isLegal(game.fen())) return game.fen();
  }
  return null;
}

const relRank = (sq, color) => (color === 'w' ? Number(sq[1]) : 9 - Number(sq[1]));

/** Philidor, for the defender's rook move `uci` at `fen`: while the enemy
 *  pawn has not reached the defender's third rank, the rook goes to that
 *  rank (the wall); once it has, the rook goes far away (fifth rank or
 *  beyond, ready to check from behind) or gives check. */
export function followsPhilidor(fen, uci) {
  const game = new Chess(fen);
  const me = game.turn();
  if (game.get(uci.slice(0, 2))?.type !== 'r') return false;
  const pawn = lonePawnOfEnemy(fen);
  if (!pawn) return false;
  const to = uci.slice(2, 4);
  if (relRank(pawn.square, me) !== 3) return relRank(to, me) === 3;
  const after = new Chess(fen);
  after.move({ from: uci.slice(0, 2), to });
  return relRank(to, me) >= 5 || after.inCheck();
}

/** Rook in front of its pawn on the seventh: the only pawn is one step from
 *  promotion with its own rook on the promotion square, and the other rook
 *  is behind the pawn on its file. Returns { pawn, promo, pawnColor } or null. */
export function rookInFrontStructure(fen) {
  const all = pieces(fen);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 1) return null;
  const pawn = pawns[0];
  const promo = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  if (relRank(pawn.square, pawn.color) !== 7) return null;
  const front = all.find((p) => p.square === promo);
  const behind = all.find((p) => p.type === 'r' && p.color !== pawn.color && p.square[0] === pawn.square[0]
    && relRank(p.square, pawn.color) < 7);
  if (front?.type !== 'r' || front.color !== pawn.color || !behind) return null;
  return { pawn: pawn.square, promo, pawnColor: pawn.color };
}

/** The defender's sound moves against a rook stuck in front: keep the rook
 *  behind the pawn (or check), or keep the king far from the pawn on the
 *  pawn's rank or the promotion rank — where the attacking rook can never
 *  leave with check. */
export function holdsRookInFront(fen, uci) {
  const structure = rookInFrontStructure(fen);
  if (!structure) return false;
  const game = new Chess(fen);
  const piece = game.get(uci.slice(0, 2));
  const to = uci.slice(2, 4);
  const after = new Chess(fen);
  after.move({ from: uci.slice(0, 2), to, promotion: uci[4] });
  if (piece?.type === 'r') {
    return after.inCheck() || (to[0] === structure.pawn[0] && relRank(to, structure.pawnColor) < 7);
  }
  if (piece?.type === 'k') {
    const fileGap = Math.abs(FILES.indexOf(to[0]) - FILES.indexOf(structure.pawn[0]));
    return fileGap >= 6 && relRank(to, structure.pawnColor) >= 7;
  }
  return false;
}

/** Every piece moved `df` files sideways (castling and en passant cleared),
 *  or null if any piece would fall off the board. */
export function shiftFiles(fen, df) {
  const all = pieces(fen);
  if (all.some((p) => FILES.indexOf(p.square[0]) + df < 0 || FILES.indexOf(p.square[0]) + df > 7)) return null;
  const game = new Chess(fen);
  game.clear();
  for (const p of all) game.put({ type: p.type, color: p.color }, FILES[FILES.indexOf(p.square[0]) + df] + p.square[1]);
  const parts = game.fen().split(' ');
  parts[1] = fen.split(' ')[1];
  parts[2] = '-';
  parts[3] = '-';
  return parts.join(' ');
}

// ── Basic checkmates ─────────────────────────────────────────────────────

/** The queen box: `color`'s queen stands a knight's move from the enemy
 *  king, fencing it in without giving it a way out or a stalemate. */
export function queenKnightsMoveAway(fen, color) {
  const all = pieces(fen);
  const queen = all.find((p) => p.type === 'q' && p.color === color)?.square;
  const king = all.find((p) => p.type === 'k' && p.color !== color).square;
  if (!queen) return false;
  const df = Math.abs(FILES.indexOf(queen[0]) - FILES.indexOf(king[0]));
  const dr = Math.abs(Number(queen[1]) - Number(king[1]));
  return (df === 1 && dr === 2) || (df === 2 && dr === 1);
}

/** The rook barrier: one of `color`'s rooks stands on a file or rank that
 *  lies strictly between the two kings, so the enemy king cannot cross. */
export function rookBarrier(fen, color) {
  const all = pieces(fen);
  const own = all.find((p) => p.type === 'k' && p.color === color).square;
  const enemy = all.find((p) => p.type === 'k' && p.color !== color).square;
  const between = (a, b, x) => x > Math.min(a, b) && x < Math.max(a, b);
  return all.some((p) => p.type === 'r' && p.color === color
    && (between(FILES.indexOf(own[0]), FILES.indexOf(enemy[0]), FILES.indexOf(p.square[0]))
      || between(Number(own[1]), Number(enemy[1]), Number(p.square[1]))));
}

/** The ladder: two of `color`'s major pieces on adjacent ranks (or adjacent
 *  files), with the enemy king beyond both. */
export function ladder(fen, color) {
  const all = pieces(fen);
  const majors = all.filter((p) => (p.type === 'q' || p.type === 'r') && p.color === color).map((p) => p.square);
  const king = all.find((p) => p.type === 'k' && p.color !== color).square;
  if (majors.length !== 2) return false;
  const [a, b] = majors;
  const ranks = [Number(a[1]), Number(b[1])];
  const files = [FILES.indexOf(a[0]), FILES.indexOf(b[0])];
  const beyond = (lines, k) => Math.abs(lines[0] - lines[1]) === 1 && (k > Math.max(...lines) || k < Math.min(...lines));
  return beyond(ranks, Number(king[1])) || beyond(files, FILES.indexOf(king[0]));
}

/** The enemy (of the side to move)'s rook pawn's promotion square, if the
 *  enemy has exactly one pawn and it is on the a- or h-file. */
export function enemyRookPawnCorner(fen) {
  const color = new Chess(fen).turn();
  const enemyPawns = pieces(fen).filter((p) => p.type === 'p' && p.color !== color);
  if (enemyPawns.length !== 1 || !'ah'.includes(enemyPawns[0].square[0])) return null;
  const pawn = enemyPawns[0];
  return pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
}

/** Distance from the side to move's king to `square`. */
export function kingDistanceTo(fen, color, square) {
  const king = pieces(fen).find((p) => p.type === 'k' && p.color === color).square;
  return chebyshev(king, square);
}

/** Réti's double threat: a king move by the side to move that gets closer
 *  to BOTH the enemy pawn and its own pawn's promotion square. Needs one pawn
 *  each. */
export function doubleThreat(fen, uci) {
  const color = new Chess(fen).turn();
  const all = pieces(fen);
  const king = all.find((p) => p.type === 'k' && p.color === color);
  if (uci.slice(0, 2) !== king.square) return false;
  const own = all.filter((p) => p.type === 'p' && p.color === color);
  const enemy = all.filter((p) => p.type === 'p' && p.color !== color);
  if (own.length !== 1 || enemy.length !== 1) return false;
  const promo = own[0].square[0] + (color === 'w' ? '8' : '1');
  const to = uci.slice(2, 4);
  return chebyshev(to, enemy[0].square) < chebyshev(king.square, enemy[0].square)
    && chebyshev(to, promo) < chebyshev(king.square, promo);
}

/** `color`'s outside passed pawn: a passed pawn on a rook or knight file,
 *  at least three files from all of `color`'s other pawns — out on the wing,
 *  away from the main fight. Null if there is none. */
export function outsidePasser(fen, color) {
  const own = pieces(fen).filter((p) => p.type === 'p' && p.color === color);
  return own.find((p) => 'abgh'.includes(p.square[0]) && isPassed(fen, p) && own.length > 1
    && own.every((o) => o === p || Math.abs(FILES.indexOf(o.square[0]) - FILES.indexOf(p.square[0])) >= 3))?.square ?? null;
}

/** Whether `color` ('w'|'b') has two passed pawns on next-door files. */
export function hasConnectedPassers(fen, color) {
  const passed = pieces(fen).filter((p) => p.type === 'p' && p.color === color && isPassed(fen, p));
  return passed.some((a) => passed.some((b) => Math.abs(FILES.indexOf(a.square[0]) - FILES.indexOf(b.square[0])) === 1));
}

function isPassed(fen, pawn) {
  const file = FILES.indexOf(pawn.square[0]);
  const rank = Number(pawn.square[1]);
  return !pieces(fen).some((e) => e.type === 'p' && e.color !== pawn.color
    && Math.abs(FILES.indexOf(e.square[0]) - file) <= 1
    && (pawn.color === 'w' ? Number(e.square[1]) > rank : Number(e.square[1]) < rank));
}

/** Distance from `color`'s king to its nearest own pawn. */
export function kingToOwnPawns(fen, color) {
  const all = pieces(fen);
  const king = all.find((p) => p.type === 'k' && p.color === color).square;
  return Math.min(...all.filter((p) => p.type === 'p' && p.color === color).map((p) => chebyshev(king, p.square)));
}

/** The enemy king of `color` stands next to one of `color`'s pawns. */
export function enemyKingTouchesPawns(fen, color) {
  const all = pieces(fen);
  const enemyKing = all.find((p) => p.type === 'k' && p.color !== color).square;
  return all.some((p) => p.type === 'p' && p.color === color && chebyshev(enemyKing, p.square) === 1);
}

/** The sixth-rank rule's set-up for `color` ('w'|'b'): its king on its own
 *  sixth rank, on or beside the file of one of its non-rook pawns, ahead of
 *  that pawn. */
export function kingOnSixthAhead(fen, color) {
  const all = pieces(fen);
  const king = all.find((p) => p.type === 'k' && p.color === color);
  const relRank = (sq) => (color === 'w' ? Number(sq[1]) : 9 - Number(sq[1]));
  if (relRank(king.square) !== 6) return false;
  return all.some((p) => p.type === 'p' && p.color === color && !'ah'.includes(p.square[0])
    && Math.abs(FILES.indexOf(p.square[0]) - FILES.indexOf(king.square[0])) <= 1
    && relRank(p.square) < 6);
}

/** Whether the enemy king of `color` stands ahead of (closer to promotion
 *  than) every one of `color`'s pawns — the defender is in front, which is
 *  the situation the sixth-rank rule is about. */
export function enemyKingInFront(fen, color) {
  const all = pieces(fen);
  const enemyKing = all.find((p) => p.type === 'k' && p.color !== color).square;
  const relRank = (sq) => (color === 'w' ? Number(sq[1]) : 9 - Number(sq[1]));
  return all.filter((p) => p.type === 'p' && p.color === color).every((p) => relRank(enemyKing) > relRank(p.square));
}

/** Whether `color`'s king ('w'|'b') stands on an enemy pawn's file, between
 *  that pawn and its promotion square — blocking it. */
export function inFrontOfEnemyPawn(fen, color) {
  const all = pieces(fen);
  const king = all.find((p) => p.type === 'k' && p.color === color);
  return all.some((p) => p.type === 'p' && p.color !== color && p.square[0] === king.square[0]
    && (p.color === 'w' ? Number(king.square[1]) > Number(p.square[1]) : Number(king.square[1]) < Number(p.square[1])));
}

const RANK = { loss: 0, draw: 1, win: 2 };

/**
 * Whether the side to move at `fen` is in zugzwang: its result with the move
 * is worse than it would be if the other side had to move instead. `resultOf`
 * is the tablebase result function (fen, side) => 'win' | 'draw' | 'loss'.
 * False when the position with the other side to move would be illegal.
 */
export async function leavesZugzwang(fen, resultOf, validate = () => true) {
  const toMove = new Chess(fen).turn() === 'w' ? 'white' : 'black';
  const flipped = withOtherSideToMove(fen);
  if (!validate(flipped)) return false;
  try {
    return RANK[await resultOf(fen, toMove)] < RANK[await resultOf(flipped, toMove)];
  } catch {
    return false;
  }
}

/** The same position with the other side to move (en passant cleared). */
export function withOtherSideToMove(fen) {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  return parts.join(' ');
}

/** The position after `uci`, or null if the move is illegal there. */
export function fenAfter(fen, uci) {
  try {
    const game = new Chess(fen);
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return game.fen();
  } catch {
    return null;
  }
}
