/**
 * Generate exam positions for the pawn-ending levels, checked against the
 * local Syzygy tablebase. Nothing here calls Lichess.
 *   1200: rule of the square, opposition, passed pawns, pawn races
 *   1400: king and pawn draws, king manoeuvres, pawn majorities, queen v pawn
 *   1800: corresponding squares, queen against rook and bishop pawns
 *
 *   npm run generate-pawn-exam-positions                          # Level 1200
 *   npm run generate-pawn-exam-positions -- --level 1400          # Level 1400
 *   npm run generate-pawn-exam-positions -- --level 1400 --write  # also insert into Supabase
 *
 * Env: EXAM_TARGET (default 60 per theme), EXAM_SEED (default: the level).
 *
 * Outputs:
 *   content/practice/exam-<level>.json              every accepted position
 *   supabase/exam_<level>_positions_seed.sql        idempotent upsert
 *
 * Every position starts approved=false. The learner is always to move. Each
 * theme samples its textbook shape (see the samplers), and a position is kept
 * only when the tablebase result matches what the learner is asked to do (win
 * as the side with the extra pawn, or draw as the defender) and technique is
 * needed: at most MAX_KEEP_RATIO of the learner's moves keep that result (for
 * wins, keep it *and* keep making progress, see WIN_PROGRESS_SLACK) and at
 * least MIN_BAD_MOVES don't, and no move that keeps it is a capture (a free
 * pawn on move one is no test). Win positions never start with the learner's
 * pawn on its seventh rank, so promotion is never the first move.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, type Color } from 'chess.js';
import {
  closeTablebase, distance, fenFor, fileOf, other, positionId, rankOf, seedSql, seededRandom, sq, swapColours,
  tablebase, writeToSupabase, type AcceptedPosition, type Piece,
} from './exam-positions-shared';

type Theme =
  | 'square' | 'opposition' | 'passed-pawn' | 'pawn-race'
  | 'kp-draw' | 'king-manoeuvre' | 'pawn-majority' | 'queen-vs-pawn'
  | 'corresponding-squares' | 'queen-vs-pawn-draw';

const levelArg = process.argv.indexOf('--level');
const LEVEL = levelArg > 0 ? Number(process.argv[levelArg + 1]) : 1200;
if (LEVEL !== 1200 && LEVEL !== 1400 && LEVEL !== 1800) throw new Error('--level must be 1200, 1400 or 1800');
const JSON_PATH = `content/practice/exam-${LEVEL}.json`;
const SQL_PATH = `supabase/exam_${LEVEL}_positions_seed.sql`;
const TARGET = Number(process.env.EXAM_TARGET ?? 60);
const MAX_TRIES = 1_000_000;
const MAX_KEEP_RATIO = 0.5;
const MIN_BAD_MOVES = 2;
/** A winning move counts as progress if its DTZ is within this many plies of the best. */
const WIN_PROGRESS_SLACK = 4;
/** In a theme that mixes wins and draws, at most this share may be either. */
const MAX_RESULT_SHARE = 0.65;
/** At most this many positions per theme share a pawn file, result and learner colour. */
const MAX_PER_BUCKET = 6;

const random = seededRandom(Number(process.env.EXAM_SEED ?? LEVEL));
const int = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
const pick = <T>(values: T[]): T => values[Math.floor(random() * values.length)];

/**
 * A setup drawn with White as the side with the extra or faster pawn, and
 * whether the learner plays that side. Swapped to Black half the time.
 */
interface Setup { pieces: Piece[]; learnerAttacks: boolean }
type Sampler = () => Setup | null;

const queen = (file: number, rank: number, color: Color): Piece => ({ square: sq(file, rank), type: 'q', color });
const king = (file: number, rank: number, color: Color): Piece | null =>
  file < 0 || file > 7 || rank < 1 || rank > 8 ? null : { square: sq(file, rank), type: 'k', color };
const pawn = (file: number, rank: number, color: Color): Piece => ({ square: sq(file, rank), type: 'p', color });

/**
 * Rule of the square: White's king is out of play; Black's king is close to
 * the edge of the pawn's square. The learner either races the pawn home or
 * steps into the square.
 */
const squareSampler: Sampler = () => {
  const file = int(0, 7);
  const rank = int(2, 5);
  const queening = sq(file, 8);
  const defender = king(int(0, 7), int(3, 8), 'b');
  const attacker = king(int(0, 7), int(1, 8), 'w');
  if (!defender || !attacker) return null;
  const pawnSquare = sq(file, rank);
  // Moves the pawn needs (a pawn on its 2nd rank can jump two).
  const pawnMoves = 8 - rank - (rank === 2 ? 1 : 0);
  if (Math.abs(distance(defender.square, queening) - pawnMoves) > 1) return null;
  if (distance(attacker.square, pawnSquare) < 4 || distance(defender.square, pawnSquare) < 2) return null;
  return { pieces: [attacker, pawn(file, rank, 'w'), defender], learnerAttacks: random() < 0.5 };
};

/** Opposition: king and pawn against king, both kings near the pawn. */
const oppositionSampler: Sampler = () => {
  const file = int(1, 6);
  const rank = int(2, 5);
  const attacker = king(file + int(-1, 1), rank + int(0, 2), 'w');
  const defender = king(file + int(-1, 1), rank + int(2, 4), 'b');
  if (!attacker || !defender) return null;
  return { pieces: [attacker, pawn(file, rank, 'w'), defender], learnerAttacks: random() < 0.5 };
};

/**
 * Passed pawns: two connected pawns against one, kings in the area. The
 * learner has to turn the majority into a passed pawn and promote it.
 */
const passedPawnSampler: Sampler = () => {
  const file = int(0, 6);
  const rank = int(2, 4);
  const lead = random() < 0.5 ? 0 : 1;
  const whitePawns = [pawn(file, rank + (lead === 0 ? 1 : 0), 'w'), pawn(file + 1, rank + lead, 'w')];
  const blackFile = file + int(0, 1);
  const blackPawn = pawn(blackFile, int(rank + 2, 6), 'b');
  const attacker = king(int(Math.max(0, file - 2), Math.min(7, file + 3)), int(1, rank + 2), 'w');
  const defender = king(int(Math.max(0, file - 2), Math.min(7, file + 3)), int(rank + 2, 8), 'b');
  if (!attacker || !defender) return null;
  return { pieces: [attacker, ...whitePawns, blackPawn, defender], learnerAttacks: true };
};

/**
 * Pawn races: one pawn each on files far apart, kings away from both. The
 * learner either wins the race or makes sure it ends in a draw.
 */
const pawnRaceSampler: Sampler = () => {
  const whiteFile = int(0, 7);
  const blackFile = int(0, 7);
  if (Math.abs(whiteFile - blackFile) < 3) return null;
  const whitePawn = pawn(whiteFile, int(2, 5), 'w');
  const blackPawn = pawn(blackFile, int(4, 7), 'b');
  const attacker = king(int(0, 7), int(1, 8), 'w');
  const defender = king(int(0, 7), int(1, 8), 'b');
  if (!attacker || !defender) return null;
  for (const kingPiece of [attacker, defender]) {
    for (const pawnPiece of [whitePawn, blackPawn]) {
      if (distance(kingPiece.square, pawnPiece.square) < 3) return null;
    }
  }
  return { pieces: [attacker, whitePawn, blackPawn, defender], learnerAttacks: random() < 0.5 };
};

/**
 * King and pawn draws: an advanced pawn (often a rook pawn) with the
 * defending king in front of it. Mostly the learner defends; sometimes they
 * have the pawn and must find the win (e.g. king on the sixth).
 */
const kpDrawSampler: Sampler = () => {
  const file = random() < 0.4 ? pick([0, 7]) : int(1, 6);
  const rank = int(4, 6);
  const attacker = king(file + int(-2, 2), rank + int(-1, 1), 'w');
  const defender = king(file + int(-1, 1), rank + int(1, 3), 'b');
  if (!attacker || !defender) return null;
  return { pieces: [attacker, pawn(file, rank, 'w'), defender], learnerAttacks: random() < 0.4 };
};

/**
 * King manoeuvres: blocked pawns on one file, kings close. Pushing does
 * nothing; the win (or the hold) is all about where the kings go.
 */
const kingManoeuvreSampler: Sampler = () => {
  const file = int(0, 7);
  const rank = int(3, 5);
  const attacker = king(file + int(-3, 3), rank + int(-1, 2), 'w');
  const defender = king(file + int(-3, 3), rank + int(0, 3), 'b');
  if (!attacker || !defender) return null;
  return { pieces: [attacker, pawn(file, rank, 'w'), pawn(file, rank + 1, 'b'), defender], learnerAttacks: random() < 0.7 };
};

/**
 * Pawn majorities: two pawns against one with the extra pawn on the other
 * wing (an outside passer), kings in the middle.
 */
const pawnMajoritySampler: Sampler = () => {
  const mainFile = int(0, 7);
  const outsideFile = mainFile + pick([-1, 1]) * int(3, 5);
  if (outsideFile < 0 || outsideFile > 7) return null;
  const rank = int(2, 4);
  const pieces: Piece[] = [
    pawn(mainFile, rank, 'w'),
    pawn(outsideFile, int(2, 4), 'w'),
    pawn(mainFile + pick([-1, 0, 1]), int(rank + 1, 6), 'b'),
  ];
  if (fileOf(pieces[2].square) < 0 || fileOf(pieces[2].square) > 7) return null;
  const attacker = king(int(2, 5), int(2, 5), 'w');
  const defender = king(int(2, 5), int(4, 7), 'b');
  if (!attacker || !defender) return null;
  return { pieces: [attacker, ...pieces, defender], learnerAttacks: random() < 0.75 };
};

/**
 * Queen against pawn: their pawn on the seventh with its king beside it,
 * the learner's king far away. Centre and knight pawns only; rook and
 * bishop pawns are the drawn cases (Level 1800).
 */
const queenVsPawnSampler: Sampler = () => {
  const file = pick([1, 3, 4, 6]);
  const pawnPiece = pawn(file, 2, 'b');
  const defender = king(file + int(-1, 1), int(1, 3), 'b');
  const attacker = king(int(0, 7), int(1, 8), 'w');
  const queenPiece = queen(int(0, 7), int(1, 8), 'w');
  if (!defender || !attacker) return null;
  if (distance(attacker.square, pawnPiece.square) < 4 || distance(defender.square, queenPiece.square) < 2) return null;
  return { pieces: [attacker, queenPiece, pawnPiece, defender], learnerAttacks: true };
};

/**
 * Corresponding squares: blocked pawns (sometimes with an extra pawn behind)
 * and kings facing off. Kept only when one or two king moves keep the result
 * and, for wins, the king walk is long before anything can be pushed or taken.
 */
const correspondingSampler: Sampler = () => {
  const file = int(0, 7);
  const rank = int(3, 5);
  const pieces: Piece[] = [pawn(file, rank, 'w'), pawn(file, rank + 1, 'b')];
  if (random() < 0.5) {
    const extraFile = file + pick([-1, 1]);
    if (extraFile < 0 || extraFile > 7) return null;
    pieces.push(pawn(extraFile, int(2, rank), 'w'));
  }
  const attacker = king(file + int(-3, 3), rank + int(-2, 2), 'w');
  const defender = king(file + int(-3, 3), rank + int(0, 3), 'b');
  if (!attacker || !defender) return null;
  return { pieces: [attacker, ...pieces, defender], learnerAttacks: random() < 0.6 };
};

/**
 * Queen against a rook or bishop pawn on the seventh: the drawn cases. The
 * learner usually holds with the pawn (corner for a rook pawn, the stalemate
 * trick for a bishop pawn); sometimes their queen's king is close enough to
 * win and they must find it.
 */
const queenVsPawnDrawSampler: Sampler = () => {
  const file = pick([0, 2, 5, 7]);
  const pawnPiece = pawn(file, 2, 'b');
  const defender = king(file + int(-2, 2), int(1, 3), 'b');
  const learnerAttacks = random() < 0.35;
  const attacker = king(int(0, 7), int(1, 8), 'w');
  const queenPiece = queen(int(0, 7), int(1, 8), 'w');
  if (!defender || !attacker) return null;
  const kingGap = distance(attacker.square, pawnPiece.square);
  if (learnerAttacks ? kingGap < 2 || kingGap > 4 : kingGap < 4) return null;
  if (distance(defender.square, queenPiece.square) < 2) return null;
  return { pieces: [attacker, queenPiece, pawnPiece, defender], learnerAttacks };
};

interface ThemeConfig {
  lessonSlug: string;
  sample: Sampler;
  /** Mixes wins and draws (each capped at MAX_RESULT_SHARE). */
  mixed: boolean;
  perBucket?: number;
  /** Stricter technique test than the default MAX_KEEP_RATIO / MIN_BAD_MOVES. */
  maxKeepRatio?: number;
  minBad?: number;
  /** Wins only: the learner's DTZ must be at least this (a long king walk). */
  minWinDtz?: number;
  /** The defending learner may start with its pawn on the seventh. */
  learnerPawnMayBeOnSeventh?: boolean;
}

const THEMES_BY_LEVEL: Record<1200 | 1400 | 1800, Partial<Record<Theme, ThemeConfig>>> = {
  1200: {
    square: { lessonSlug: 'rule-of-the-square-box', sample: squareSampler, mixed: true },
    opposition: { lessonSlug: 'opposition-white-to-move', sample: oppositionSampler, mixed: true },
    'passed-pawn': { lessonSlug: 'promoting-passed-pawn-1', sample: passedPawnSampler, mixed: false },
    'pawn-race': { lessonSlug: 'pawn-race-1', sample: pawnRaceSampler, mixed: true },
  },
  1400: {
    'kp-draw': { lessonSlug: 'pawn-draws-1', sample: kpDrawSampler, mixed: true },
    'king-manoeuvre': { lessonSlug: 'outflank-round-1', sample: kingManoeuvreSampler, mixed: true },
    'pawn-majority': { lessonSlug: 'outside-passer-1', sample: pawnMajoritySampler, mixed: true },
    // Only four pawn files, so allow more per bucket.
    'queen-vs-pawn': { lessonSlug: 'queen-pawn-1', sample: queenVsPawnSampler, mixed: false, perBucket: 10 },
  },
  1800: {
    'corresponding-squares': {
      lessonSlug: 'corresponding-squares-1', sample: correspondingSampler, mixed: true,
      maxKeepRatio: 0.25, minBad: 3, minWinDtz: 9,
    },
    'queen-vs-pawn-draw': {
      lessonSlug: 'queen-rook-pawn-1', sample: queenVsPawnDrawSampler, mixed: true, perBucket: 10,
      learnerPawnMayBeOnSeventh: true, minWinDtz: 5,
    },
  },
};
const THEMES = THEMES_BY_LEVEL[LEVEL];
/** Positions already used by a lower level's exam are never dealt again. */
const lowerLevelFens = new Set(
  ([1200, 1400] as const).filter((level) => level < LEVEL && existsSync(`content/practice/exam-${level}.json`))
    .flatMap((level) => (JSON.parse(readFileSync(`content/practice/exam-${level}.json`, 'utf8')) as AcceptedPosition[]).map((row) => row.fen)),
);

/** Share of the learner's moves that keep the result, and how many don't. */
function technique(moves: { category: string; dtz: number | null }[], goal: 'win' | 'draw'): { ratio: number; bad: number } {
  // Each move's category is from the opponent's side: 'loss' means the learner wins.
  if (goal === 'draw') {
    const keep = moves.filter((move) => move.category !== 'win').length;
    return { ratio: keep / moves.length, bad: moves.length - keep };
  }
  const wins = moves.filter((move) => move.category === 'loss');
  if (!wins.length) return { ratio: 0, bad: moves.length };
  const best = Math.min(...wins.map((move) => Math.abs(move.dtz ?? 0)));
  const keep = wins.filter((move) => Math.abs(move.dtz ?? 0) <= best + WIN_PROGRESS_SLACK).length;
  return { ratio: keep / moves.length, bad: moves.length - wins.length };
}

async function generate(theme: Theme): Promise<AcceptedPosition[]> {
  const config = THEMES[theme]!;
  const out: AcceptedPosition[] = [];
  const seen = new Set<string>();
  const buckets = new Map<string, number>();
  const results = { win: 0, draw: 0 };
  for (let tries = 0; tries < MAX_TRIES && out.length < TARGET; tries += 1) {
    const setup = config.sample();
    if (!setup) continue;
    const swapped = random() < 0.5;
    const pieces = swapped ? swapColours(setup.pieces) : setup.pieces;
    const attackerColor: Color = swapped ? 'b' : 'w';
    const learner = setup.learnerAttacks ? attackerColor : other(attackerColor);
    const goal = setup.learnerAttacks ? 'win' : 'draw';
    // The learner's own pawn on its seventh would make promotion the first move.
    const learnerPawnOnSeventh = pieces.some((piece) =>
      piece.type === 'p' && piece.color === learner && rankOf(piece.square) === (learner === 'w' ? 7 : 2));
    if (learnerPawnOnSeventh && !(goal === 'draw' && config.learnerPawnMayBeOnSeventh)) continue;

    const fen = fenFor(pieces, learner);
    if (!fen || seen.has(fen) || lowerLevelFens.has(fen)) continue;
    seen.add(fen);
    if (config.mixed && results[goal] >= TARGET * MAX_RESULT_SHARE) continue;
    const firstPawn = pieces.find((piece) => piece.type === 'p' && piece.color === attackerColor)
      ?? pieces.find((piece) => piece.type === 'p')!;
    const bucket = `${goal}|${learner}|${fileOf(firstPawn.square)}`;
    if ((buckets.get(bucket) ?? 0) >= (config.perBucket ?? MAX_PER_BUCKET)) continue;

    const tb = await tablebase(fen);
    if (!tb || tb.category !== goal || !tb.moves.length) continue;
    const { ratio, bad } = technique(tb.moves, goal);
    if (ratio > (config.maxKeepRatio ?? MAX_KEEP_RATIO) || bad < (config.minBad ?? MIN_BAD_MOVES)) continue;
    if (goal === 'win' && config.minWinDtz && Math.abs(tb.dtz ?? 0) < config.minWinDtz) continue;
    const captures = new Set(new Chess(fen).moves({ verbose: true }).filter((move) => move.captured).map((move) => move.from + move.to));
    const keepsByCapture = tb.moves.some((move) =>
      captures.has(move.uci.slice(0, 4)) && (goal === 'draw' ? move.category !== 'win' : move.category === 'loss'));
    if (keepsByCapture) continue;

    buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
    results[goal] += 1;
    const side = learner === 'w' ? 'white' : 'black';
    out.push({
      id: positionId(theme, fen), theme, level: LEVEL, lessonSlug: config.lessonSlug, fen,
      sideToPlay: side, sideToMove: side, expectedResult: goal, dtz: tb.dtz ?? 0,
    });
    process.stdout.write(`  ${theme} ${out.length}/${TARGET}  ${goal}  keep ${Math.round(ratio * 100)}%  ${fen}\n`);
  }
  return out;
}

async function main(): Promise<void> {
  const rows: AcceptedPosition[] = [];
  for (const theme of Object.keys(THEMES) as Theme[]) rows.push(...await generate(theme));

  mkdirSync(dirname(JSON_PATH), { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(rows, null, 2)}\n`);
  writeFileSync(SQL_PATH, seedSql(rows, `scripts/generate-pawn-exam-positions.ts --level ${LEVEL}`));
  for (const theme of Object.keys(THEMES) as Theme[]) {
    const themed = rows.filter((row) => row.theme === theme);
    const wins = themed.filter((row) => row.expectedResult === 'win').length;
    const white = themed.filter((row) => row.sideToPlay === 'white').length;
    process.stdout.write(`${theme.padEnd(12)} ${themed.length}  win ${wins} / draw ${themed.length - wins}  white ${white} / black ${themed.length - white}\n`);
  }
  process.stdout.write(`Wrote ${JSON_PATH} and ${SQL_PATH}.\n`);

  if (process.argv.includes('--write')) await writeToSupabase(rows, LEVEL);
  closeTablebase();
  if (rows.length < TARGET * Object.keys(THEMES).length) process.exitCode = 1;
}

void main();
