// Build the rating test's quick rounds from the approved rating-test
// positions. Every verdict comes from our local 3-4-5 Syzygy files (bin/syzygy,
// probed by bin/tbserve) and every "would a player find it" from Maia
// (bin/maia3.onnx via scripts/maia-server.mjs), so nothing here guesses.
//
//  - Puzzles (src/lib/server/ratingPuzzles.json): within the first few moves
//    of best play, the moment the learner has exactly one move that keeps the
//    result (in the mate themes: exactly one move that mates). It only counts
//    if a player at the position's level often misses it: an only move that
//    everyone plays (the one natural king move) is no test.
//  - Convert rounds (src/lib/server/ratingConvert.json): won positions that
//    best play finishes (promotes, mates, wins the rook or the pawn) within a
//    few moves, so the round can be played to the end and still be quick.
//
// Holds the answers, so both files stay on the server. Re-run after
// approving positions:  npx tsx scripts/build-rating-rounds.ts

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { maiaMoveIndex, maiaProbabilities, maiaTokens, MAIA_MOVE_COUNT } from '../src/lib/engine/maiaEncoding';
import { afterComputerMove, afterUserMove, boardFacts, type PracticeGoal } from '../src/lib/practice/finish';
import { goalFor, isPracticeThemeId } from '../src/lib/practice/themes';

const PUZZLES_OUT = resolve('src/lib/server/ratingPuzzles.json');
const CONVERT_OUT = resolve('src/lib/server/ratingConvert.json');
const MATE_THEMES = new Set(['queen-mate', 'rook-mate', 'ladder-mate', 'bn-mate']);
/**
 * Learner moves to follow when looking for a puzzle. The mate themes stay the
 * theme all the way to mate; anything else drifts away from its technique
 * within a few moves (a Lucena line ends with a pawn promoting).
 */
const PUZZLE_WALK = { mate: 60, other: 3 };
/** An only move out of one or two legal moves is no puzzle. */
const MIN_LEGAL = 3;
/** A puzzle a player at its level finds more often than this is too easy. */
const MAX_FOUND = 0.7;
/** A convert round finishes within this many learner moves of best play. */
const CONVERT_MAX_MOVES = 8;

interface Row { id: string; fen: string; theme: string; level: number; side_to_play: 'white' | 'black'; expected_result: 'win' | 'draw' }
interface Lookup { category: string; dtz: number | null; moves: { uci: string; category: string; dtz: number | null }[] }

const env = Object.fromEntries(readFileSync('.env', 'utf8').split('\n').filter((l) => l.includes('='))
  .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };

const rows: Row[] = [];
for (let from = 0; ; from += 1000) {
  const response = await fetch(`${env.PUBLIC_SUPABASE_URL}/rest/v1/practice_positions?select=id,fen,theme,level,side_to_play,expected_result&approved=eq.true`, { headers: { ...headers, Range: `${from}-${from + 999}` } });
  const page = await response.json() as Row[];
  rows.push(...page);
  if (page.length < 1000) break;
}

// ── Line-protocol child processes (tablebase, Maia) ─────────────────────
function lineServer(command: string, args: string[]) {
  const proc = spawn(command, args, { stdio: ['pipe', 'pipe', 'inherit'] });
  const waiting = new Map<number, (message: any) => void>();
  let nextId = 1;
  createInterface({ input: proc.stdout }).on('line', (line) => {
    const message = JSON.parse(line);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  return {
    ask: (body: object) => new Promise<any>((done) => {
      const id = nextId++;
      waiting.set(id, done);
      proc.stdin.write(`${JSON.stringify({ ...body, id })}\n`);
    }),
    kill: () => proc.kill(),
  };
}
const tablebase = lineServer(resolve('bin/tbserve'), ['--path', resolve('bin/syzygy')]);
const maia = lineServer(process.execPath, [resolve('scripts/maia-server.mjs'), resolve('bin/maia3.onnx')]);

const lookups = new Map<string, Promise<Lookup>>();
function probe(fen: string): Promise<Lookup> {
  const key = fen.split(' ').slice(0, 4).join(' ');
  if (!lookups.has(key)) {
    lookups.set(key, tablebase.ask({ fen }).then((message) => {
      if (message.error) throw new Error(message.error);
      return message as Lookup;
    }));
  }
  return lookups.get(key)!;
}

/** How likely a player of `elo` is to play `uci` here (null if Maia can't say). */
async function chanceOfPlaying(fen: string, uci: string, elo: number): Promise<number | null> {
  const legal = new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
  const blackToMove = fen.split(' ')[1] === 'b';
  const pieces: number[] = [];
  maiaTokens(fen).forEach((value, index) => { if (value) pieces.push(index); });
  const indexes = legal.map((move) => maiaMoveIndex(move, blackToMove));
  const reply = await maia.ask({ pieces, elo, moves: indexes.filter((index) => index >= 0) });
  if (reply.error || !reply.logits) return null;
  const full = new Float32Array(MAIA_MOVE_COUNT);
  indexes.filter((index) => index >= 0).forEach((index, i) => { full[index] = reply.logits[i]; });
  return maiaProbabilities(full, legal, blackToMove).get(uci) ?? 0;
}

// Move categories are from the side to move after the move.
const keepsWin = (category: string) => category === 'loss';
const keepsDraw = (category: string) => !['win', 'maybe-win', 'syzygy-win'].includes(category);
const rank = (category: string) => (category === 'loss' ? 2 : keepsDraw(category) ? 1 : 0);

function play(fen: string, uci: string) {
  const game = new Chess(fen);
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return { fen: game.fen(), game, move };
}

/** The opponent's best reply: its best result, resisting longest. */
function opponentMove(lookup: Lookup): string | undefined {
  const best = Math.max(...lookup.moves.map((m) => rank(m.category)));
  return lookup.moves.filter((m) => rank(m.category) === best)
    .sort((a, b) => Math.abs(b.dtz ?? 0) - Math.abs(a.dtz ?? 0))[0]?.uci;
}

/**
 * Answers that aren't the technique: taking a hanging piece is an only move
 * nobody has to find, and once a pawn promotes the ending is a different one.
 */
function notTheTechnique(fen: string, uci: string): boolean {
  const { move } = play(fen, uci);
  return !!move.promotion || ['r', 'q', 'b', 'n'].includes(move.captured ?? '');
}
const pieceCount = (fen: string) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
const levelElo = (row: Row) => row.level - 100;

async function puzzleFor(row: Row) {
  const mate = MATE_THEMES.has(row.theme) && row.expected_result === 'win';
  const goal = row.expected_result;
  const learner = row.side_to_play === 'white' ? 'w' : 'b';
  let fen = row.fen;
  let setup: { fen: string; uci: string } | null = null;
  for (let step = 0; step < (mate ? PUZZLE_WALK.mate : PUZZLE_WALK.other) * 2; step++) {
    const game = new Chess(fen);
    if (game.isGameOver()) return null;
    const lookup = await probe(fen);
    if (game.turn() !== learner) {
      const uci = opponentMove(lookup);
      if (!uci) return null;
      setup = { fen, uci };
      fen = play(fen, uci).fen;
      continue;
    }
    const keeping = lookup.moves.filter((m) => (goal === 'win' ? keepsWin : keepsDraw)(m.category));
    if (!keeping.length) return null; // the bank's verdict and the tablebase disagree: skip it
    let answer: string | null = null;
    let kind: 'mate-in-1' | 'only-move' = 'only-move';
    if (mate) {
      const mating = keeping.filter((m) => play(fen, m.uci).game.isCheckmate());
      if (mating.length > 1) return null; // mate in one with several answers: past the point
      if (mating.length === 1) { answer = mating[0].uci; kind = 'mate-in-1'; }
    } else if (keeping.length === 1 && !notTheTechnique(fen, keeping[0].uci) && pieceCount(fen) === pieceCount(row.fen)) {
      answer = keeping[0].uci;
    }
    if (answer && lookup.moves.length >= MIN_LEGAL) {
      const found = await chanceOfPlaying(fen, answer, levelElo(row));
      if (found !== null && found <= MAX_FOUND) return { fen, setup, answers: [answer], kind };
      if (mate) return null; // the mate in one is the end of the line
    }
    // Carry on along best play: the fastest win, or any holding move.
    const next = goal === 'win' ? [...keeping].sort((a, b) => Math.abs(a.dtz ?? 0) - Math.abs(b.dtz ?? 0))[0] : keeping[0];
    const after = play(fen, next.uci);
    if (after.move.promotion || after.game.isGameOver()) return null;
    setup = null;
    fen = after.fen;
  }
  return null;
}

/** Learner moves best play needs to finish a win the way the round grades it, or null past CONVERT_MAX_MOVES. */
async function convertLength(row: Row, goal: PracticeGoal): Promise<number | null> {
  const learner = row.side_to_play === 'white' ? 'w' : 'b';
  const attacker = row.side_to_play;
  const game = new Chess(row.fen);
  let userMoves = 0;
  while (userMoves <= CONVERT_MAX_MOVES) {
    if (game.isGameOver()) return null;
    const fen = game.fen();
    const lookup = await probe(fen);
    if (game.turn() !== learner) {
      const uci = opponentMove(lookup);
      if (!uci) return null;
      game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      if (afterComputerMove(goal, boardFacts(game, attacker)).status === 'pass') return userMoves;
      continue;
    }
    const keeping = lookup.moves.filter((m) => keepsWin(m.category));
    if (!keeping.length) return null;
    // Prefer a move that finishes it now, then the fastest win.
    const finishing = keeping.find((m) => {
      const after = play(fen, m.uci);
      return afterUserMove({ goal, outcomeAfter: 'win', userMoves: userMoves + 1, promoted: !!after.move.promotion, facts: boardFacts(after.game, attacker) }).status === 'pass';
    });
    const move = finishing ?? [...keeping].sort((a, b) => Math.abs(a.dtz ?? 0) - Math.abs(b.dtz ?? 0))[0];
    const played = game.move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci[4] });
    userMoves += 1;
    if (finishing || afterUserMove({ goal, outcomeAfter: 'win', userMoves, promoted: !!played.promotion, facts: boardFacts(game, attacker) }).status === 'pass') return userMoves;
  }
  return null;
}

const puzzles: Record<string, unknown> = {};
const convert: Record<string, { moves: number }> = {};
const tally: Record<string, { positions: number; puzzles: number; convert: number }> = {};
let done = 0;
for (const row of rows) {
  const key = `${row.level} ${row.theme} (${row.expected_result})`;
  tally[key] ??= { positions: 0, puzzles: 0, convert: 0 };
  tally[key].positions += 1;
  try {
    const puzzle = await puzzleFor(row);
    if (puzzle) { puzzles[row.id] = puzzle; tally[key].puzzles += 1; }
    const goal = isPracticeThemeId(row.theme) ? goalFor(row.theme, row.expected_result) : row.expected_result;
    if (row.expected_result === 'win' && goal !== 'mate') {
      const moves = await convertLength(row, goal);
      if (moves !== null) { convert[row.id] = { moves }; tally[key].convert += 1; }
    }
  } catch (error) {
    console.warn(row.id, error instanceof Error ? error.message : error);
  }
  if (++done % 100 === 0) console.log(`${done}/${rows.length}`);
}
tablebase.kill();
maia.kill();
writeFileSync(PUZZLES_OUT, `${JSON.stringify(puzzles)}\n`);
writeFileSync(CONVERT_OUT, `${JSON.stringify(convert)}\n`);
console.log(`${'level / theme'.padEnd(40)} puzzles  convert`);
for (const [key, value] of Object.entries(tally).sort()) console.log(`${key.padEnd(40)} ${String(value.puzzles).padStart(3)}/${value.positions}  ${String(value.convert).padStart(3)}`);
console.log(`wrote ${Object.keys(puzzles).length} puzzles, ${Object.keys(convert).length} convert rounds`);
