/**
 * Generate Level 1600 exam positions (Lucena + Philidor), checked against
 * the Lichess tablebase.
 *
 *   npm run generate-exam-positions               # write JSON + SQL seed
 *   npm run generate-exam-positions -- --write    # also upsert into Supabase
 *
 * Env: EXAM_TARGET (default 60 per theme), EXAM_MAX_KEEP_RATIO (0.5).
 *
 * Outputs:
 *   content/practice/exam-1600.json                 every accepted position
 *   supabase/exam_1600_positions_seed.sql           idempotent upsert
 *
 * Every position starts approved=false; only a human approves. Re-running
 * never duplicates: rows are keyed by (lesson_slug, fen), new ids are a hash
 * of the position, and an existing row keeps its id and its approval.
 *
 * A position is kept only when
 *   1. the tablebase result matches the theme (Lucena: the learner wins;
 *      Philidor: the learner draws, and is not simply winning), and
 *   2. technique is needed: at most MAX_KEEP_RATIO of the learner's legal
 *      moves keep that result (for wins: keep it *and* keep making progress,
 *      see WIN_PROGRESS_SLACK), at least MIN_BAD_MOVES don't, and no keeping
 *      move is a free capture or promotion.
 * When the computer moves first, at least half of its best replies must
 * hand the learner a position that passes the same test.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import {
  flipOutcome,
  outcomeForMoveMaker,
  outcomeForMover,
  tablebaseKey,
  type Outcome,
} from '../src/lib/practice/tablebase';

type Theme = 'lucena' | 'philidor' | 'rook-activity';
type Goal = 'win' | 'draw';

const TABLEBASE_URL = process.env.TABLEBASE_URL ?? 'https://tablebase.lichess.ovh/standard';
const CACHE_PATH = 'scripts/.practice-tbcache.json';
const LEGACY_CACHE_PATH = 'scripts/.lucena-practice-tbcache.json';
const JSON_PATH = 'content/practice/exam-1600.json';
const SQL_PATH = 'supabase/exam_1600_positions_seed.sql';
const TARGET = Number(process.env.EXAM_TARGET ?? 60);
const MAX_KEEP_RATIO = Number(process.env.EXAM_MAX_KEEP_RATIO ?? 0.5);
const MIN_BAD_MOVES = 3;
/**
 * Win themes: almost any rook shuffle still "wins" a Lucena eventually, so a
 * move only counts as keeping the win if it also keeps making progress: its
 * DTZ (plies to the next pawn move or capture, i.e. towards promotion) is
 * within this many plies of the best move's.
 */
const WIN_PROGRESS_SLACK = 4;
const COMPUTER_FIRST_SAMPLE = 4;
const MAX_PROBES_PER_THEME = Number(process.env.EXAM_MAX_PROBES ?? 6000);
const REQUEST_SPACING_MS = Number(process.env.EXAM_SPACING_MS ?? 150);
const LEVEL = 1600;
const FILES = 'abcdefgh';

const THEMES: Record<Theme, { goal: Goal; lessonSlug: string }> = {
  lucena: { goal: 'win', lessonSlug: 'rook-lucena-1' },
  philidor: { goal: 'draw', lessonSlug: 'rook-philidor-1' },
  // Rook Activity mixes both: a candidate carries its own goal and lesson.
  'rook-activity': { goal: 'win', lessonSlug: 'rook-passive-1' },
};

interface TbMove { uci: string; category: string; dtz: number | null }
interface TbResponse { category: string; dtz: number | null; moves: TbMove[] }
interface Piece { square: Square; type: PieceSymbol; color: Color }
interface Candidate { theme: Theme; fen: string; learner: Color; goal?: Goal; lessonSlug?: string }
interface Accepted {
  id: string;
  theme: Theme;
  level: number;
  lessonSlug: string;
  fen: string;
  sideToPlay: 'white' | 'black';
  sideToMove: 'white' | 'black';
  expectedResult: Goal;
  /** Share of the learner's moves that keep the result (first learner turn). */
  keepRatio: number;
}

// ── Tablebase with a local cache ─────────────────────────────────────────

let cache: Record<string, TbResponse> = {};
for (const path of [CACHE_PATH, LEGACY_CACHE_PATH]) {
  if (!existsSync(path)) continue;
  try { cache = { ...JSON.parse(readFileSync(path, 'utf8')), ...cache }; } catch { /* corrupt cache: refetch */ }
}
let lastRequest = 0;
let probes = 0;

async function tablebase(fen: string): Promise<TbResponse | null> {
  const key = tablebaseKey(fen);
  if (cache[key]) return cache[key];
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const wait = Math.max(0, REQUEST_SPACING_MS - (Date.now() - lastRequest));
    if (wait) await sleep(wait);
    lastRequest = Date.now();
    probes += 1;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: controller.signal });
      if (response.status === 429) {
        // Lichess asks clients to back off a full minute after a 429.
        process.stdout.write('  429 from tablebase, waiting 60s\n');
        await sleep(60_000);
        continue;
      }
      if (!response.ok) return null;
      const data = await response.json() as any;
      if (typeof data?.category !== 'string' || !Array.isArray(data.moves)) return null;
      const cleaned: TbResponse = {
        category: data.category,
        dtz: typeof data.dtz === 'number' ? data.dtz : null,
        moves: data.moves.map((move: any) => ({
          uci: move.uci,
          category: move.category,
          dtz: typeof move.dtz === 'number' ? move.dtz : null,
        })),
      };
      cache[key] = cleaned;
      if (probes % 50 === 0) saveCache();
      return cleaned;
    } catch {
      await sleep(1000 * (attempt + 1));
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

function saveCache(): void { writeFileSync(CACHE_PATH, JSON.stringify(cache)); }
function sleep(ms: number): Promise<void> { return new Promise((resolve) => setTimeout(resolve, ms)); }

// ── Board helpers ────────────────────────────────────────────────────────

const sq = (file: number, rank: number): Square => `${FILES[file]}${rank}` as Square;
const fileOf = (square: Square) => FILES.indexOf(square[0]);
const rankOf = (square: Square) => Number(square[1]);
const mirror = (square: Square): Square => sq(7 - fileOf(square), rankOf(square));
const rotate = (square: Square): Square => sq(7 - fileOf(square), 9 - rankOf(square));
const other = (color: Color): Color => (color === 'w' ? 'b' : 'w');

/** A legal FEN, or null (bad placement, or the side not to move in check). */
function fenFor(pieces: Piece[], turn: Color): string | null {
  if (pieces.some((piece) => piece.type === 'p' && (rankOf(piece.square) === 1 || rankOf(piece.square) === 8))) return null;
  if (new Set(pieces.map((piece) => piece.square)).size !== pieces.length) return null;
  const board = new Chess();
  board.clear();
  for (const piece of pieces) if (!board.put({ type: piece.type, color: piece.color }, piece.square)) return null;
  const placement = board.fen().split(' ')[0];
  try {
    const game = new Chess(`${placement} ${turn} - - 0 1`);
    // chess.js accepts a position where the side that just moved is in
    // check; that can't arise in a game, so probe the other turn too.
    if (new Chess(`${placement} ${other(turn)} - - 0 1`).inCheck()) return null;
    return game.fen();
  } catch {
    return null;
  }
}

/** Every variant of a white-attacker setup: mirrored, colour-swapped, both turns. */
function variants(theme: Theme, original: Piece[], learnerIsAttacker: boolean, extra: Partial<Candidate> = {}): Candidate[] {
  const out: Candidate[] = [];
  for (const mirrored of [false, true]) {
    for (const swapped of [false, true]) {
      const pieces = original.map((piece) => {
        let square = mirrored ? mirror(piece.square) : piece.square;
        if (swapped) square = rotate(square);
        return { ...piece, square, color: swapped ? other(piece.color) : piece.color };
      });
      const attacker: Color = swapped ? 'b' : 'w';
      const learner = learnerIsAttacker ? attacker : other(attacker);
      for (const turn of [learner, other(learner)]) {
        const fen = fenFor(pieces, turn);
        if (fen) out.push({ theme, fen, learner, ...extra });
      }
    }
  }
  return out;
}

// ── Textbook setups ──────────────────────────────────────────────────────

/**
 * Lucena: attacking king on the queening square in front of its pawn on the
 * 7th, defending king cut off two or three files away, rooks spread over
 * ranks/files. The learner wins.
 */
function lucenaSetups(): Candidate[] {
  const out: Candidate[] = [];
  for (let pawnFile = 1; pawnFile <= 6; pawnFile += 1) {
    for (const kingDelta of [-3, -2, 2, 3]) {
      const defenderKingFile = pawnFile + kingDelta;
      if (defenderKingFile < 0 || defenderKingFile > 7) continue;
      const rookFiles = new Set([0, 7, pawnFile - 1, pawnFile + 1, pawnFile + Math.sign(kingDelta)]);
      for (const attackerRookFile of rookFiles) {
        for (const attackerRookRank of [1, 2, 3]) {
          for (const defenderRookFile of [0, 7]) {
            for (const defenderRookRank of [1, 2, 3, 4]) {
              out.push(...variants('lucena', [
                { square: sq(pawnFile, 8), type: 'k', color: 'w' },
                { square: sq(pawnFile, 7), type: 'p', color: 'w' },
                { square: sq(attackerRookFile, attackerRookRank), type: 'r', color: 'w' },
                { square: sq(defenderKingFile, 7), type: 'k', color: 'b' },
                { square: sq(defenderRookFile, defenderRookRank), type: 'r', color: 'b' },
              ], true));
            }
          }
        }
      }
    }
  }
  return out;
}

/**
 * Philidor: defending king on the back rank in front of the pawn, defending
 * rook on its third rank, attacker's pawn and king not yet past it. Varied by
 * pawn file, a one-rank shift of the attacker's pawn and king, rook placement
 * and side to move. The learner defends.
 */
function philidorSetups(): Candidate[] {
  const out: Candidate[] = [];
  for (let pawnFile = 1; pawnFile <= 6; pawnFile += 1) {
    for (const pawnRank of [4, 5]) {
      const kingSquares: Square[] = [];
      for (const kingFile of [pawnFile - 1, pawnFile, pawnFile + 1]) {
        if (kingFile < 0 || kingFile > 7) continue;
        if (kingFile !== pawnFile) kingSquares.push(sq(kingFile, pawnRank));
        if (pawnRank === 4) kingSquares.push(sq(kingFile, 5));
      }
      for (const attackerKing of kingSquares) {
        for (const defenderKingFile of [pawnFile - 1, pawnFile, pawnFile + 1]) {
          if (defenderKingFile < 0 || defenderKingFile > 7) continue;
          for (let defenderRookFile = 0; defenderRookFile <= 7; defenderRookFile += 1) {
            for (const attackerRook of [
              ...[0, 1, 2, 3, 4, 5, 6, 7].map((file) => sq(file, 7)),
              sq(0, 1), sq(7, 1), sq(0, 2), sq(7, 2),
            ]) {
              out.push(...variants('philidor', [
                { square: attackerKing, type: 'k', color: 'w' },
                { square: sq(pawnFile, pawnRank), type: 'p', color: 'w' },
                { square: attackerRook, type: 'r', color: 'w' },
                { square: sq(defenderKingFile, 8), type: 'k', color: 'b' },
                { square: sq(defenderRookFile, 6), type: 'r', color: 'b' },
              ], false));
            }
          }
        }
      }
    }
  }
  return out;
}

/**
 * Rook Activity, passive defence: an a-, b- or c-pawn on the 5th to 7th rank,
 * the defending king on the back rank beside it with its rook passive on the
 * back rank too. The learner is either side: the attacker where the pawn's
 * file wins, the defender where it holds. Tablebase decides which rows exist.
 */
function passiveSetups(): Candidate[] {
  const out: Candidate[] = [];
  for (let pawnFile = 0; pawnFile <= 2; pawnFile += 1) {
    for (const pawnRank of [5, 6, 7]) {
      for (let kingFile = Math.max(0, pawnFile - 1); kingFile <= pawnFile + 1; kingFile += 1) {
        for (const kingRank of [pawnRank - 1, pawnRank, pawnRank + 1]) {
          if (kingRank < 4 || kingRank > 8 || (kingFile === pawnFile && kingRank === pawnRank)) continue;
          for (const defenderKingFile of [pawnFile, pawnFile + 1, pawnFile + 2]) {
            for (let defenderRookFile = 0; defenderRookFile <= 7; defenderRookFile += 1) {
              for (const attackerRook of [sq(7, 6), sq(7, 7), sq(6, 7), sq(5, 7), sq(4, 6), sq(7, 5), sq(3, 7), sq(5, 6)]) {
                const pieces: Piece[] = [
                  { square: sq(kingFile, kingRank), type: 'k', color: 'w' },
                  { square: sq(pawnFile, pawnRank), type: 'p', color: 'w' },
                  { square: attackerRook, type: 'r', color: 'w' },
                  { square: sq(defenderKingFile, 8), type: 'k', color: 'b' },
                  { square: sq(defenderRookFile, 8), type: 'r', color: 'b' },
                ];
                for (const learnerIsAttacker of [true, false]) {
                  out.push(...variants('rook-activity', pieces, learnerIsAttacker, {
                    goal: learnerIsAttacker ? 'win' : 'draw', lessonSlug: 'rook-passive-1',
                  }));
                }
              }
            }
          }
        }
      }
    }
  }
  return out;
}

/**
 * Rook Activity, rook in front of the pawn: an a- or b-pawn on the 7th with
 * its own rook on the queening square, the defender's rook on the 7th or far
 * behind, the defending king off to the kingside. Either side can be the
 * learner; the tablebase keeps whichever side the position is decided for.
 */
function seventhSetups(): Candidate[] {
  const out: Candidate[] = [];
  for (let pawnFile = 0; pawnFile <= 1; pawnFile += 1) {
    for (const attackerKing of [sq(7, 1), sq(6, 2), sq(6, 1), sq(5, 2), sq(7, 3), sq(1, 5), sq(2, 6), sq(2, 5), sq(3, 4)]) {
      for (const defenderKing of [sq(5, 7), sq(6, 7), sq(7, 7), sq(5, 6), sq(6, 6), sq(7, 6), sq(4, 7), sq(5, 8), sq(6, 8)]) {
        for (const defenderRook of [sq(0, 1), sq(1, 1), sq(0, 2), sq(2, 2), sq(1, 7), sq(2, 7), sq(3, 7), sq(0, 6), sq(4, 1), sq(7, 1), sq(3, 3)]) {
          const pieces: Piece[] = [
            { square: attackerKing, type: 'k', color: 'w' },
            { square: sq(pawnFile, 7), type: 'p', color: 'w' },
            { square: sq(pawnFile, 8), type: 'r', color: 'w' },
            { square: defenderKing, type: 'k', color: 'b' },
            { square: defenderRook, type: 'r', color: 'b' },
          ];
          for (const learnerIsAttacker of [true, false]) {
            out.push(...variants('rook-activity', pieces, learnerIsAttacker, {
              goal: learnerIsAttacker ? 'win' : 'draw', lessonSlug: 'rook-seventh-1',
            }));
          }
        }
      }
    }
  }
  return out;
}

// ── Acceptance ───────────────────────────────────────────────────────────

const meets = (goal: Goal, outcome: Outcome | null) =>
  outcome !== null && (goal === 'win' ? outcome === 'win' : outcome === 'draw');
const keeps = (goal: Goal, outcome: Outcome | null) =>
  outcome !== null && (goal === 'win' ? outcome === 'win' : outcome !== 'loss');

const goalOf = (candidate: Candidate): Goal => candidate.goal ?? THEMES[candidate.theme].goal;

function play(fen: string, uci: string): Chess | null {
  const game = new Chess(fen);
  try {
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return game;
  } catch {
    return null;
  }
}

/** Lucena-specific: the win must go through building the bridge (rook to the 4th/5th). */
function lucenaShape(fen: string, keeping: TbMove[]): boolean {
  const game = new Chess(fen);
  const attackerFourth = game.turn() === 'w' ? ['4', '5'] : ['5', '4'];
  return keeping.some((move) => {
    const piece = game.get(move.uci.slice(0, 2) as Square);
    return piece?.type === 'r' && attackerFourth.includes(move.uci[3]);
  });
}

/** Learner to move: does this position need the technique? Returns the keep ratio. */
async function techniqueNeeded(candidate: Candidate, fen: string): Promise<number | null> {
  const goal = goalOf(candidate);
  const game = new Chess(fen);
  if (game.turn() !== candidate.learner || game.isGameOver()) return null;
  const lookup = await tablebase(fen);
  if (!lookup || !meets(goal, outcomeForMover(lookup.category))) return null;
  const total = lookup.moves.length;
  const rootDtz = Math.abs(lookup.dtz ?? 0);
  const keeping = lookup.moves.filter((move) =>
    keeps(goal, outcomeForMoveMaker(move.category)) &&
    (goal === 'draw' || Math.abs(move.dtz ?? 0) <= rootDtz - 1 + WIN_PROGRESS_SLACK));
  const bad = total - keeping.length;
  if (!total || !keeping.length || bad < MIN_BAD_MOVES) return null;
  const ratio = keeping.length / total;
  if (ratio > MAX_KEEP_RATIO) return null;

  for (const move of keeping) {
    const played = new Chess(fen).move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci[4] });
    // A free capture or an immediate promotion means nothing is being tested.
    if (played.captured || played.promotion) return null;
  }
  if (candidate.theme === 'lucena' && !lucenaShape(fen, keeping)) return null;
  return ratio;
}

async function accept(candidate: Candidate): Promise<number | null> {
  const game = new Chess(candidate.fen);
  if (game.turn() === candidate.learner) return techniqueNeeded(candidate, candidate.fen);

  // Computer moves first: its result must match the theme from its side, and
  // most of its best replies must hand the learner a real test.
  const goal = goalOf(candidate);
  const root = await tablebase(candidate.fen);
  if (!root || outcomeForMover(root.category) !== flipOutcome(goal)) return null;
  const best = root.moves
    .filter((move) => outcomeForMoveMaker(move.category) === flipOutcome(goal))
    .sort((a, b) => Math.abs(b.dtz ?? 0) - Math.abs(a.dtz ?? 0))
    .slice(0, COMPUTER_FIRST_SAMPLE);
  if (!best.length) return null;
  let passing = 0;
  let firstRatio: number | null = null;
  for (const move of best) {
    const child = play(candidate.fen, move.uci);
    if (!child) continue;
    const ratio = await techniqueNeeded(candidate, child.fen());
    if (ratio !== null) { passing += 1; firstRatio ??= ratio; }
  }
  return passing * 2 >= best.length ? firstRatio : null;
}

// ── Output ───────────────────────────────────────────────────────────────

function hash(value: string): number {
  let result = 2166136261;
  for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  return result >>> 0;
}

const positionId = (theme: Theme, fen: string) =>
  `${theme}-${hash(tablebaseKey(fen)).toString(36).padStart(7, '0')}`;
const side = (color: Color) => (color === 'w' ? 'white' : 'black') as 'white' | 'black';

async function generate(theme: Theme, candidates: Candidate[]): Promise<Accepted[]> {
  const seen = new Set<string>();
  // Stable shuffle so files, colours and sides to move all appear early.
  const ordered = candidates
    .filter((candidate) => !process.env.EXAM_GOAL || goalOf(candidate) === process.env.EXAM_GOAL)
    .filter((candidate) => {
      const key = tablebaseKey(candidate.fen);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => hash(a.fen) - hash(b.fen));
  process.stdout.write(`\n${theme}: ${ordered.length} legal candidates\n`);

  const out: Accepted[] = [];
  const startProbes = probes;
  for (const candidate of ordered) {
    if (out.length >= TARGET) break;
    if (probes - startProbes > MAX_PROBES_PER_THEME) {
      process.stdout.write(`  stopping: probe budget (${MAX_PROBES_PER_THEME}) spent\n`);
      break;
    }
    const ratio = await accept(candidate);
    if (ratio === null) continue;
    const game = new Chess(candidate.fen);
    out.push({
      id: positionId(theme, candidate.fen),
      theme,
      level: LEVEL,
      lessonSlug: candidate.lessonSlug ?? THEMES[theme].lessonSlug,
      fen: candidate.fen,
      sideToPlay: side(candidate.learner),
      sideToMove: side(game.turn()),
      expectedResult: goalOf(candidate),
      keepRatio: Math.round(ratio * 100) / 100,
    });
    process.stdout.write(`  ${theme} ${out.length}/${TARGET}  keep ${Math.round(ratio * 100)}%  ${candidate.fen}\n`);
  }
  saveCache();
  return out;
}

function summarise(rows: Accepted[]): string {
  const count = (pick: (row: Accepted) => string) =>
    Object.entries(rows.reduce<Record<string, number>>((acc, row) => {
      acc[pick(row)] = (acc[pick(row)] ?? 0) + 1;
      return acc;
    }, {})).map(([key, value]) => `${key}:${value}`).join(' ');
  const pawnFile = (row: Accepted) => {
    const game = new Chess(row.fen);
    const pawn = game.board().flat().find((piece) => piece?.type === 'p');
    return pawn ? pawn.square[0] : '?';
  };
  return `plays ${count((row) => row.sideToPlay)} | to move ${count((row) => row.sideToPlay === row.sideToMove ? 'learner' : 'computer')} | pawn file ${count(pawnFile)}`;
}

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;

function seedSql(rows: Accepted[]): string {
  const values = rows.map((row) =>
    `  (${[row.id, row.lessonSlug, row.fen, row.sideToMove, row.theme].map(sqlString).join(', ')}, ${row.level}, ` +
    `${sqlString(row.sideToPlay)}, ${sqlString(row.expectedResult)}, false)`,
  ).join(',\n');
  return (
    `-- Generated by scripts/generate-exam-positions.ts. Do not edit by hand.\n` +
    `-- Idempotent: keyed by (lesson_slug, fen). Existing rows keep their id and\n` +
    `-- their approval; only a human sets approved = true.\n` +
    `insert into public.practice_positions\n` +
    `  (id, lesson_slug, fen, side_to_move, theme, level, side_to_play, expected_result, approved)\n` +
    `values\n${values}\n` +
    `on conflict (lesson_slug, fen) do update set\n` +
    `  side_to_move = excluded.side_to_move,\n` +
    `  theme = excluded.theme,\n` +
    `  level = excluded.level,\n` +
    `  side_to_play = excluded.side_to_play,\n` +
    `  expected_result = excluded.expected_result;\n`
  );
}

async function writeToSupabase(rows: Accepted[]): Promise<void> {
  const { createClient } = await import('@supabase/supabase-js');
  const env = Object.fromEntries(
    readFileSync('.env', 'utf8').split('\n')
      .filter((line) => line.includes('=') && !line.trimStart().startsWith('#'))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, '')];
      }),
  );
  const url = process.env.PUBLIC_SUPABASE_URL ?? env.PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('--write needs PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const existing = await db.from('practice_positions').select('id, lesson_slug, fen');
  if (existing.error) throw new Error(existing.error.message);
  const byKey = new Map(existing.data.map((row) => [`${row.lesson_slug}|${row.fen}`, row.id as string]));
  const fresh = rows.filter((row) => !byKey.has(`${row.lessonSlug}|${row.fen}`));
  const known = rows.filter((row) => byKey.has(`${row.lessonSlug}|${row.fen}`));

  if (fresh.length) {
    const inserted = await db.from('practice_positions').insert(fresh.map((row) => ({
      id: row.id, lesson_slug: row.lessonSlug, fen: row.fen, side_to_move: row.sideToMove,
      theme: row.theme, level: row.level, side_to_play: row.sideToPlay,
      expected_result: row.expectedResult, approved: false,
    })));
    if (inserted.error) throw new Error(inserted.error.message);
  }
  for (const row of known) {
    // Metadata only: never touch an existing id or approval.
    const updated = await db.from('practice_positions').update({
      side_to_move: row.sideToMove, theme: row.theme, level: row.level,
      side_to_play: row.sideToPlay, expected_result: row.expectedResult,
    }).eq('id', byKey.get(`${row.lessonSlug}|${row.fen}`)!);
    if (updated.error) throw new Error(updated.error.message);
  }
  process.stdout.write(`Supabase: inserted ${fresh.length}, refreshed ${known.length}.\n`);
}

async function main(): Promise<void> {
  // EXAM_THEMES=rook-activity regenerates only those themes and keeps the
  // other rows already in the JSON file as they are.
  const only = process.env.EXAM_THEMES ? new Set(process.env.EXAM_THEMES.split(',')) : null;
  const want = (theme: Theme) => !only || only.has(theme);
  const kept: Accepted[] = only && existsSync(JSON_PATH)
    ? (JSON.parse(readFileSync(JSON_PATH, 'utf8')) as Accepted[]).filter((row) => !only.has(row.theme))
    : [];
  const lucena = want('lucena') ? await generate('lucena', lucenaSetups()) : [];
  const philidor = want('philidor') ? await generate('philidor', philidorSetups()) : [];
  const activity = want('rook-activity') ? await generate('rook-activity', [...passiveSetups(), ...seventhSetups()]) : [];
  const rows = [...kept, ...lucena, ...philidor, ...activity];

  mkdirSync(dirname(JSON_PATH), { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(rows, null, 2)}\n`);
  writeFileSync(SQL_PATH, seedSql(rows));
  saveCache();

  for (const [name, list] of [['lucena', lucena], ['philidor', philidor], ['rook-activity', activity]] as const) {
    if (list.length) process.stdout.write(`\n${name} ${list.length}  ${summarise(list)}`);
  }
  process.stdout.write(`\nWrote ${JSON_PATH} and ${SQL_PATH} (${probes} new tablebase probes).\n`);

  if (process.argv.includes('--write')) await writeToSupabase(rows);
  if ((want('lucena') && lucena.length < TARGET) || (want('philidor') && philidor.length < TARGET)
    || (want('rook-activity') && activity.length < TARGET)) process.exitCode = 1;
}

void main();
