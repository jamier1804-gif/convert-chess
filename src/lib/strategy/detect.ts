// Strategic features a position either has or does not: an isolated pawn, an
// open file, a knight outpost. Each is a definition applied to the board, so a
// lesson can say "the pawn on d5 is isolated" and be right. Used to build the
// Strategy lessons' "spot it" questions and quiet-move puzzles
// (scripts/build-strategy-pools.mjs, scripts/tactics/pools.mjs), and run
// directly by Node, so this file imports only chess.js.

import { Chess } from 'chess.js';
import type { Color, PieceSymbol, Square } from 'chess.js';

const FILES = 'abcdefgh';
const NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const COLOR_NAME: Record<Color, string> = { w: 'White', b: 'Black' };

export interface Located { square: Square; type: PieceSymbol; color: Color }
type Pawn = { file: number; rank: number; square: Square; color: Color };

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const sq = (file: number, rank: number) => `${FILES[file]}${rank}` as Square;

export function piecesOf(game: Chess, color: Color, type?: PieceSymbol): Located[] {
  return game.board().flat().filter((c): c is NonNullable<typeof c> => !!c && c.color === color && (!type || c.type === type));
}

function pawnsOf(game: Chess, color: Color): Pawn[] {
  return piecesOf(game, color, 'p').map((p) => ({ file: FILES.indexOf(p.square[0]), rank: Number(p.square[1]), square: p.square, color }));
}

/** Ranks counted from a side's own back rank: 1 is its first rank, 8 the far one. */
const fromOwn = (rank: number, color: Color) => (color === 'w' ? rank : 9 - rank);

// ── Pawn structure ──────────────────────────────────────────────────────────

/** A pawn with no friendly pawn on either neighbouring file. */
export function isolatedPawns(game: Chess, color: Color): Located[] {
  const pawns = pawnsOf(game, color);
  return pawns.filter((p) => !pawns.some((q) => Math.abs(q.file - p.file) === 1))
    .map((p) => ({ square: p.square, type: 'p' as const, color }));
}

/** Pawns on a file where the same side has more than one. */
export function doubledPawns(game: Chess, color: Color): Located[] {
  const pawns = pawnsOf(game, color);
  return pawns.filter((p) => pawns.filter((q) => q.file === p.file).length > 1)
    .map((p) => ({ square: p.square, type: 'p' as const, color }));
}

/** A pawn with no enemy pawn ahead of it on its own or a neighbouring file. */
export function passedPawns(game: Chess, color: Color): Located[] {
  const enemy = pawnsOf(game, other(color));
  return pawnsOf(game, color).filter((p) =>
    !enemy.some((e) => Math.abs(e.file - p.file) <= 1 && fromOwn(e.rank, color) > fromOwn(p.rank, color)))
    .map((p) => ({ square: p.square, type: 'p' as const, color }));
}

/**
 * A pawn that has pawns beside it on a neighbouring file but none level with
 * or behind it, and whose way forward is covered by an enemy pawn: it cannot
 * advance safely and nothing can come up to support it.
 */
export function backwardPawns(game: Chess, color: Color): Located[] {
  const pawns = pawnsOf(game, color);
  const enemy = pawnsOf(game, other(color));
  const dir = color === 'w' ? 1 : -1;
  return pawns.filter((p) => {
    const neighbours = pawns.filter((q) => Math.abs(q.file - p.file) === 1);
    if (!neighbours.length) return false; // that is an isolated pawn
    if (neighbours.some((q) => fromOwn(q.rank, color) <= fromOwn(p.rank, color))) return false;
    // It sits on a half-open file (no enemy pawn in front of it) with the square ahead empty: it could advance, but not safely.
    if (enemy.some((e) => e.file === p.file && fromOwn(e.rank, color) > fromOwn(p.rank, color))) return false;
    if (game.get(sq(p.file, p.rank + dir))) return false;
    // An enemy pawn on a neighbouring file, two ranks ahead, covers the square in front.
    return enemy.some((e) => Math.abs(e.file - p.file) === 1 && e.rank === p.rank + 2 * dir);
  }).map((p) => ({ square: p.square, type: 'p' as const, color }));
}

// ── Files, squares and pieces ───────────────────────────────────────────────

/** Files (as letters) with no pawn of either colour. */
export function openFiles(game: Chess): string[] {
  const all = [...pawnsOf(game, 'w'), ...pawnsOf(game, 'b')];
  return [...FILES].filter((_, file) => !all.some((p) => p.file === file));
}

/**
 * Squares where a knight of this colour cannot be driven away by a pawn and is
 * held by one of its own: on the 4th to 6th rank from its own side, supported
 * by a pawn, with no enemy pawn on a neighbouring file that could ever attack it.
 * A square counts if it is empty or already holds that side's knight.
 */
export function outposts(game: Chess, color: Color): Square[] {
  const mine = pawnsOf(game, color);
  const enemy = pawnsOf(game, other(color));
  const out: Square[] = [];
  for (let file = 1; file <= 6; file++) {
    for (let rank = 1; rank <= 8; rank++) {
      const own = fromOwn(rank, color);
      if (own < 4 || own > 6) continue;
      const square = sq(file, rank);
      const there = game.get(square);
      if (there && !(there.type === 'n' && there.color === color)) continue;
      const supported = mine.some((p) => Math.abs(p.file - file) === 1 && fromOwn(p.rank, color) === own - 1);
      const attackable = enemy.some((e) => Math.abs(e.file - file) === 1 && fromOwn(e.rank, color) > own);
      if (supported && !attackable) out.push(square);
    }
  }
  return out;
}

/** a1 is dark and h1 is light, so a square is light when file and rank numbers add to an even number. */
const isLight = (square: Square) => (FILES.indexOf(square[0]) + Number(square[1])) % 2 === 0;

/** Squares a bishop can reach: along its diagonals until something blocks it, counting a capture. */
export function bishopMobility(game: Chess, bishop: Located): number {
  let count = 0;
  for (const [df, dr] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    let f = FILES.indexOf(bishop.square[0]) + df;
    let r = Number(bishop.square[1]) + dr;
    while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
      const there = game.get(sq(f, r));
      if (there?.color === bishop.color) break;
      count++;
      if (there) break;
      f += df;
      r += dr;
    }
  }
  return count;
}

/** A bishop hemmed in by its own pawns: most of them stand on the colour it moves on, and it has few squares. */
export function badBishops(game: Chess, color: Color): Located[] {
  const pawns = pawnsOf(game, color);
  return piecesOf(game, color, 'b').filter((bishop) => {
    const same = pawns.filter((p) => isLight(p.square) === isLight(bishop.square)).length;
    return same >= 4 && same - (pawns.length - same) >= 2 && bishopMobility(game, bishop) <= 4;
  });
}

/** Pawns on the colour of a square, for a bishop's note. */
export const pawnsOnColourOf = (game: Chess, bishop: Located) =>
  pawnsOf(game, bishop.color).filter((p) => isLight(p.square) === isLight(bishop.square)).length;

// ── Spot-it questions ───────────────────────────────────────────────────────

export interface SpotQuestion {
  fen: string;
  /** Which side the board is shown from. */
  side: Color;
  prompt: string;
  /** Any of these squares is a right answer. */
  answers: Square[];
  /** Why, from the position. */
  note: string;
}

export type SpotMaker = (game: Chess) => Omit<SpotQuestion, 'fen'> | null;

const both = (game: Chess, find: (g: Chess, c: Color) => Located[]) =>
  (['w', 'b'] as Color[]).flatMap((color) => find(game, color).map((p) => ({ ...p })));

const pawnCount = (game: Chess) => game.board().flat().filter((c) => c?.type === 'p').length;

/** Exactly one isolated pawn in the whole position. */
export const spotIsolated: SpotMaker = (game) => {
  const found = both(game, isolatedPawns);
  if (found.length !== 1 || pawnCount(game) < 10) return null;
  const [pawn] = found;
  const files = [FILES[FILES.indexOf(pawn.square[0]) - 1], FILES[FILES.indexOf(pawn.square[0]) + 1]].filter(Boolean);
  return {
    side: pawn.color, prompt: 'Find the isolated pawn.', answers: [pawn.square],
    note: `The ${COLOR_NAME[pawn.color]} pawn on ${pawn.square} is isolated: ${COLOR_NAME[pawn.color]} has no pawns on the ${files.join(' or ')}-file to protect it.`,
  };
};

/** Exactly one file where a side has doubled pawns (two pawns, no more). */
export const spotDoubled: SpotMaker = (game) => {
  const found = both(game, doubledPawns);
  if (found.length !== 2 || found[0].color !== found[1].color || found[0].square[0] !== found[1].square[0] || pawnCount(game) < 10) return null;
  const [a, b] = [...found].sort((x, y) => x.square.localeCompare(y.square));
  return {
    side: a.color, prompt: 'Find the doubled pawns.', answers: [a.square, b.square],
    note: `${COLOR_NAME[a.color]} has doubled pawns on the ${a.square[0]}-file, on ${a.square} and ${b.square}. They cannot protect each other.`,
  };
};

/** Exactly one passed pawn in the whole position. */
export const spotPassed: SpotMaker = (game) => {
  const found = both(game, passedPawns);
  if (found.length !== 1 || pawnCount(game) < 8) return null;
  const [pawn] = found;
  return {
    side: pawn.color, prompt: 'Find the passed pawn.', answers: [pawn.square],
    note: `The ${COLOR_NAME[pawn.color]} pawn on ${pawn.square} is passed: no ${COLOR_NAME[other(pawn.color)]} pawn can stop it on its own file or the files beside it.`,
  };
};

/** Exactly one backward pawn in the whole position, and it is not also isolated or passed. */
export const spotBackward: SpotMaker = (game) => {
  const found = both(game, backwardPawns);
  if (found.length !== 1 || pawnCount(game) < 10) return null;
  const [pawn] = found;
  const stop = sq(FILES.indexOf(pawn.square[0]), Number(pawn.square[1]) + (pawn.color === 'w' ? 1 : -1));
  return {
    side: pawn.color, prompt: 'Find the backward pawn.', answers: [pawn.square],
    note: `The ${COLOR_NAME[pawn.color]} pawn on ${pawn.square} is backward: the pawns beside it have moved ahead, and ${stop} in front of it is covered by an enemy pawn.`,
  };
};

/** One side has a knight and the position has one or two outposts for it. */
export const spotOutpost: SpotMaker = (game) => {
  for (const color of ['w', 'b'] as Color[]) {
    const knights = piecesOf(game, color, 'n');
    const spots = outposts(game, color);
    const enemyHasOne = outposts(game, other(color)).length > 0;
    if (!knights.length || spots.length < 1 || spots.length > 2 || enemyHasOne || pawnCount(game) < 10) continue;
    const where = spots.length === 1 ? spots[0] : `${spots[0]} or ${spots[1]}`;
    return {
      side: color, prompt: `Find an outpost for a ${COLOR_NAME[color]} knight.`, answers: spots,
      note: `${where} ${spots.length === 1 ? 'is an outpost' : 'are outposts'} for ${COLOR_NAME[color]}: a pawn supports ${spots.length === 1 ? 'it' : 'them'}, and no ${COLOR_NAME[other(color)]} pawn can ever attack ${spots.length === 1 ? 'it' : 'them'}.`,
    };
  }
  return null;
};

/** Exactly one open file, and both sides have a rook. */
export const spotOpenFile: SpotMaker = (game) => {
  const open = openFiles(game);
  if (open.length !== 1 || !piecesOf(game, 'w', 'r').length || !piecesOf(game, 'b', 'r').length || pawnCount(game) < 10) return null;
  const file = open[0];
  return {
    side: 'w', prompt: 'Click the open file.', answers: [1, 2, 3, 4, 5, 6, 7, 8].map((rank) => `${file}${rank}` as Square),
    note: `The ${file}-file is open: there is no pawn of either colour on it, so rooks can use it.`,
  };
};

/** Exactly one bad bishop in the position, and no other bishop that is. */
export const spotBadBishop: SpotMaker = (game) => {
  const found = both(game, badBishops);
  if (found.length !== 1 || pawnCount(game) < 10) return null;
  const [bishop] = found;
  const total = pawnsOf(game, bishop.color).length;
  const same = pawnsOnColourOf(game, bishop);
  const moves = bishopMobility(game, bishop);
  return {
    side: bishop.color, prompt: 'Find the bad bishop.', answers: [bishop.square],
    note: `The ${COLOR_NAME[bishop.color]} bishop on ${bishop.square} is hemmed in by its own pawns: ${same} of ${COLOR_NAME[bishop.color]}'s ${total} pawns stand on squares of its colour, and it ${moves === 0 ? 'has nowhere to go' : `can reach only ${moves} ${moves === 1 ? 'square' : 'squares'}`}.`,
  };
};

// ── Quiet-move puzzles ──────────────────────────────────────────────────────

export type Classifier = (pre: Chess, solution: string[]) => string | null;

function firstQuietMove(pre: Chess, solution: string[]) {
  const post = new Chess(pre.fen());
  const uci = solution[1];
  const move = post.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (move.captured || post.inCheck()) return null;
  return { post, move, us: move.color, them: other(move.color) };
}

/** The best move quietly puts a knight on an outpost. */
export const knightToOutpost: Classifier = (pre, solution) => {
  const found = firstQuietMove(pre, solution);
  if (!found || found.move.piece !== 'n') return null;
  const { post, move, us, them } = found;
  if (!outposts(post, us).includes(move.to)) return null;
  return `${move.san} puts the knight on ${move.to}, an outpost: a pawn supports it and no ${COLOR_NAME[them]} pawn can attack it.`;
};

/** The best move quietly puts a rook on a file with no pawns, from one that was not open for it. */
export const rookToOpenFile: Classifier = (pre, solution) => {
  const found = firstQuietMove(pre, solution);
  if (!found || found.move.piece !== 'r') return null;
  const { post, move } = found;
  const file = move.to[0];
  if (!openFiles(post).includes(file) || openFiles(pre).includes(move.from[0])) return null;
  return `${move.san} puts the rook on the open ${file}-file, where no pawn can block it.`;
};

/** The best move quietly puts a rook on the seventh rank, attacking enemy pawns there. */
export const rookToSeventh: Classifier = (pre, solution) => {
  const found = firstQuietMove(pre, solution);
  if (!found || found.move.piece !== 'r') return null;
  const { post, move, us, them } = found;
  if (fromOwn(Number(move.to[1]), us) !== 7) return null;
  const hit = piecesOf(post, them, 'p').filter((p) => Number(p.square[1]) === Number(move.to[1]) && post.attackers(p.square, us).includes(move.to));
  if (!hit.length) return null;
  const names = hit.map((p) => p.square);
  return `${move.san} puts the rook on the seventh rank, where it attacks the ${NAME.p}${names.length > 1 ? 's' : ''} on ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}.`;
};

/** The best move quietly plays a pawn that attacks an enemy pawn: a pawn break, which changes the structure. */
export const pawnBreak: Classifier = (pre, solution) => {
  const found = firstQuietMove(pre, solution);
  if (!found || found.move.piece !== 'p') return null;
  const { post, move, us, them } = found;
  const rank = Number(move.to[1]);
  // Two squares diagonally ahead of the pawn's new square.
  const ahead = us === 'w' ? rank + 1 : rank - 1;
  const hit = [FILES.indexOf(move.to[0]) - 1, FILES.indexOf(move.to[0]) + 1]
    .filter((f) => f >= 0 && f < 8)
    .map((f) => sq(f, ahead))
    .filter((target) => post.get(target)?.type === 'p' && post.get(target)?.color === them);
  if (!hit.length) return null;
  return `${move.san} is a pawn break: the pawn attacks the ${NAME.p} on ${hit[0]}, so the structure has to change.`;
};

/** The best move quietly pushes a passed pawn, one that no enemy pawn can stop. */
export const pushPassedPawn: Classifier = (pre, solution) => {
  const found = firstQuietMove(pre, solution);
  if (!found || found.move.piece !== 'p' || found.move.from[0] !== found.move.to[0]) return null;
  const { move, us } = found;
  if (!passedPawns(pre, us).some((p) => p.square === move.from)) return null;
  return `${move.san} pushes the passed pawn: no ${COLOR_NAME[other(us)]} pawn can stop it, so only a piece can.`;
};
