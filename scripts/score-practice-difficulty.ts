// Offline difficulty for Mastery, Convert It, and Safe or Blunder.
//
//   npx tsx scripts/score-practice-difficulty.ts
//
// Uses the Stockfish 16 binary (the same major version the site ships).
// It does not download tablebases and it does not read a database.
// Re-running overwrites the two JSON files under src/lib/practice/data/.
//
// DTZ and tablebase DTM are not computed. See difficultyScore.ts.

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { MASTERY_SETS } from '../src/lib/journey/masterySets';
import {
  AMBIGUOUS_CP,
  BANDS,
  DECISIVE_CP,
  DRAW_LOSS_CP,
  ENGINE_DEPTH,
  ENGINE_NAME,
  SCORE_VERSION,
  WIN_KEEP_CP,
  assignBands,
  decisiveDepth,
  positionHardness,
  retainingDrawMoves,
  retainingWinMoves,
  scoreValue,
  sobHardness,
  type MoveScore,
} from '../src/lib/practice/difficultyScore';

const STOCKFISH = process.env.STOCKFISH_BIN || '/usr/games/stockfish';
const WORKERS = Number(process.env.SCORE_WORKERS || 4);
const MULTIPV_CAP = 48;

interface Job {
  mode: 'convert-it' | 'safe-or-blunder' | 'mastery';
  id: string;
  theme: string;
  fen: string;
  goal: 'win' | 'draw';
  learnerToMove: boolean;
  proposed?: string;
  isSafe?: boolean;
}

interface Pv extends MoveScore {
  uci: string | null;
}

class Fish {
  private readonly proc: ChildProcessWithoutNullStreams;
  private buf = '';
  private pending: { token: string; resolve: (text: string) => void } | null = null;

  constructor() {
    this.proc = spawn(STOCKFISH, [], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc.stdout.on('data', (chunk: Buffer) => {
      this.buf += chunk.toString();
      if (this.pending && this.buf.includes(this.pending.token)) {
        const text = this.buf;
        this.buf = '';
        const resolve = this.pending.resolve;
        this.pending = null;
        resolve(text);
      }
    });
  }

  private wait(token: string): Promise<string> {
    if (this.buf.includes(token)) {
      const text = this.buf;
      this.buf = '';
      return Promise.resolve(text);
    }
    return new Promise((resolve) => {
      this.pending = { token, resolve };
    });
  }

  async init(): Promise<void> {
    this.proc.stdin.write('uci\nisready\n');
    await this.wait('readyok');
    this.proc.stdin.write('setoption name Threads value 1\nsetoption name Hash value 16\nisready\n');
    await this.wait('readyok');
  }

  async search(fen: string, multipv: number): Promise<string> {
    this.buf = '';
    this.proc.stdin.write(`setoption name MultiPV value ${multipv}\nisready\n`);
    await this.wait('readyok');
    this.buf = '';
    this.proc.stdin.write(`ucinewgame\nposition fen ${fen}\ngo depth ${ENGINE_DEPTH}\n`);
    return this.wait('bestmove');
  }

  quit(): void {
    this.proc.stdin.write('quit\n');
  }
}

function parseSearch(text: string): { pvs: Pv[]; depths: { depth: number; score: MoveScore }[] } {
  const atDepth = new Map<number, Map<number, Pv>>();
  const bestByDepth = new Map<number, MoveScore>();
  for (const line of text.split('\n')) {
    const match = line.match(/ depth (\d+) .* multipv (\d+) score (cp|mate) (-?\d+)/);
    if (!match) continue;
    const depth = Number(match[1]);
    const pv = Number(match[2]);
    const score: MoveScore = match[3] === 'cp'
      ? { cp: Number(match[4]), mate: null }
      : { cp: null, mate: Number(match[4]) };
    if (pv === 1) bestByDepth.set(depth, score);
    const bucket = atDepth.get(depth) ?? new Map<number, Pv>();
    bucket.set(pv, { ...score, uci: line.match(/ pv (\S+)/)?.[1] ?? null });
    atDepth.set(depth, bucket);
  }
  const final = atDepth.get(ENGINE_DEPTH) ?? new Map<number, Pv>();
  const pvs = [...final.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
  const depths = [...bestByDepth.entries()].map(([depth, score]) => ({ depth, score }));
  return { pvs, depths };
}

function piecesOf(fen: string): number {
  return fen.split(' ')[0].replace(/[^pnbrqkPNBRQK]/g, '').length;
}

function sideChar(side: string): 'w' | 'b' {
  return side.startsWith('b') ? 'b' : 'w';
}

function learnerToMove(fen: string, side: string): boolean {
  return fen.split(' ')[1] === sideChar(side);
}

function uciOf(move: { from: string; to: string; promotion?: string }): string {
  return move.from + move.to + (move.promotion ?? '');
}

function collectMastery(): { jobs: Job[]; missing: string[] } {
  const wanted = new Map<string, string>();
  for (const [skill, ids] of Object.entries(MASTERY_SETS)) {
    for (const id of ids) wanted.set(id, skill);
  }
  const found = new Map<string, Job>();
  const labelled = JSON.parse(readFileSync('scripts/drills/mastery-positions.json', 'utf8')) as {
    set: string; n: number; fen: string; theme: string; side_to_play: string; expected_result: 'win' | 'draw';
  }[];
  for (const row of labelled) {
    const id = `mastery-${row.set}-${String(row.n).padStart(2, '0')}`;
    if (!wanted.has(id)) continue;
    found.set(id, {
      mode: 'mastery', id, theme: row.theme, fen: row.fen,
      goal: row.expected_result, learnerToMove: learnerToMove(row.fen, row.side_to_play),
    });
  }
  const tri = JSON.parse(readFileSync('scripts/drills/triangulation-mastery.json', 'utf8')) as { id: string; fen: string }[];
  for (const row of tri) {
    if (!wanted.has(row.id)) continue;
    found.set(row.id, {
      mode: 'mastery', id: row.id, theme: 'king-manoeuvre', fen: row.fen, goal: 'win', learnerToMove: true,
    });
  }
  const seed = readFileSync('scripts/drills/seed-mastery-positions.mjs', 'utf8');
  const philidor = seed.split('const FENS = [')[1].split('];')[0];
  const philidorFens = [...philidor.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  if (philidorFens.length !== 30) throw new Error(`expected 30 philidor fens, found ${philidorFens.length}`);
  philidorFens.forEach((fen, index) => {
    const id = `mastery-philidor-${String(index + 1).padStart(2, '0')}`;
    const side = /P/.test(fen.split(' ')[0]) ? 'black' : 'white';
    found.set(id, { mode: 'mastery', id, theme: 'philidor', fen, goal: 'draw', learnerToMove: learnerToMove(fen, side) });
  });
  const square = seed.split('const SQUARE = [')[1].split('];')[0];
  const squareRows = [...square.matchAll(/\['([^']+)', '(\w+)', '(\w+)'\]/g)];
  if (squareRows.length !== 12) throw new Error(`expected 12 square positions, found ${squareRows.length}`);
  squareRows.forEach((match, index) => {
    const id = `mastery-square-${String(index + 1).padStart(2, '0')}`;
    const fen = match[1];
    found.set(id, {
      mode: 'mastery', id, theme: 'square', fen,
      goal: match[3] === 'draw' ? 'draw' : 'win',
      learnerToMove: learnerToMove(fen, match[2]),
    });
  });
  for (const file of readdirSync('content/practice').filter((name) => name.endsWith('.json'))) {
    const rows = JSON.parse(readFileSync(`content/practice/${file}`, 'utf8')) as {
      id?: string; fen?: string; theme?: string; sideToPlay?: string; expectedResult?: string;
    }[];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (!row.id || !row.fen || !wanted.has(row.id) || found.has(row.id)) continue;
      const side = row.sideToPlay ?? 'white';
      found.set(row.id, {
        mode: 'mastery', id: row.id, theme: row.theme ?? wanted.get(row.id)!, fen: row.fen,
        goal: row.expectedResult === 'draw' ? 'draw' : 'win',
        learnerToMove: learnerToMove(row.fen, side),
      });
    }
  }
  const missing = [...wanted.keys()].filter((id) => !found.has(id)).sort();
  return { jobs: [...found.values()], missing };
}

function collect(): { jobs: Job[]; missing: string[] } {
  const convert = JSON.parse(readFileSync('static/convert-it-levels.json', 'utf8')) as {
    id: string; theme?: string; fen: string;
  }[];
  const sob = JSON.parse(readFileSync('static/pools/course-sob-pool.json', 'utf8')) as {
    id: string | number; theme?: string; fen: string; proposed_move_uci: string; is_safe: boolean;
  }[];
  const mastery = collectMastery();
  const jobs: Job[] = [
    ...convert.filter((row) => row.theme).map((row) => ({
      mode: 'convert-it' as const, id: row.id, theme: row.theme!, fen: row.fen,
      goal: 'win' as const, learnerToMove: row.fen.split(' ')[1] === 'w',
    })),
    ...sob.filter((row) => row.theme).map((row) => ({
      mode: 'safe-or-blunder' as const, id: String(row.id), theme: row.theme!, fen: row.fen,
      goal: 'win' as const, learnerToMove: true,
      proposed: row.proposed_move_uci, isSafe: row.is_safe,
    })),
    ...mastery.jobs,
  ];
  return { jobs, missing: mastery.missing };
}

async function scoreJob(fish: Fish, job: Job): Promise<Record<string, unknown> | { error: string }> {
  let chess: Chess;
  try {
    chess = new Chess(job.fen);
  } catch {
    return { error: 'illegal_fen' };
  }
  const legal = chess.moves({ verbose: true }).map(uciOf);
  if (!legal.length) return { error: 'no_legal_moves' };
  const text = await fish.search(job.fen, Math.min(legal.length, MULTIPV_CAP));
  const parsed = parseSearch(text);
  if (!parsed.pvs.length) return { error: 'no_score' };
  const best = parsed.pvs[0];
  const second = parsed.pvs[1] ?? null;
  const margin = second ? scoreValue(best) - scoreValue(second) : 0;
  const pieces = piecesOf(job.fen);
  const base = {
    id: job.id,
    mode: job.mode,
    theme: job.theme,
    pieces,
    dtz: null,
    dtm: null,
    engine: ENGINE_NAME,
    depth: ENGINE_DEPTH,
    learnerToMove: job.learnerToMove,
    legalMoves: legal.length,
    movesSearched: parsed.pvs.length,
    searchTruncated: legal.length > parsed.pvs.length,
    bestCp: best.cp,
    bestMate: best.mate,
    secondCp: second?.cp ?? null,
    secondMate: second?.mate ?? null,
    margin: Math.round(margin),
  };
  if (job.mode === 'safe-or-blunder') {
    let shown = parsed.pvs.find((row) => row.uci === job.proposed) ?? null;
    if (!shown && job.proposed) shown = await searchMove(fish, job.fen, job.proposed);
    if (!shown) return { error: 'shown_move_unscored' };
    const swing = Math.round(scoreValue(shown) - scoreValue(best));
    const plausible = parsed.pvs.filter((row) => Math.abs(scoreValue(best) - scoreValue(row)) <= AMBIGUOUS_CP).length;
    const raw = sobHardness({ isSafe: !!job.isSafe, swing, plausible, bestGap: Math.round(margin) });
    return { ...base, goal: null, isSafe: !!job.isSafe, swing, plausible, bestGap: Math.round(margin), engineMatePly: null, decisiveDepth: null, retainingMoves: null, raw };
  }
  const scores = parsed.pvs;
  const retaining = job.goal === 'win'
    ? retainingWinMoves(scores, job.learnerToMove)
    : retainingDrawMoves(scores, job.learnerToMove);
  const mate = best.mate != null && best.mate > 0 ? best.mate : null;
  const late = decisiveDepth(parsed.depths);
  const raw = positionHardness({
    retainingMoves: retaining,
    legalMoves: legal.length,
    decisiveDepth: job.goal === 'win' ? late : null,
    engineMatePly: job.goal === 'win' ? mate : null,
    margin,
    goal: job.goal,
  });
  return {
    ...base,
    goal: job.goal,
    isSafe: null,
    swing: null,
    plausible: null,
    bestGap: null,
    engineMatePly: mate,
    decisiveDepth: job.goal === 'win' ? late : null,
    retainingMoves: retaining,
    raw,
  };
}

async function searchMove(fish: Fish, fen: string, uci: string): Promise<Pv | null> {
  // MultiPV 1 with the move played: search the child, then flip the score
  // back to the parent's side to move.
  const chess = new Chess(fen);
  const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (!move) return null;
  const text = await fish.search(chess.fen(), 1);
  const parsed = parseSearch(text);
  const child = parsed.pvs[0];
  if (!child) return null;
  const flipped: Pv = {
    uci,
    cp: child.cp == null ? null : -child.cp,
    mate: child.mate == null ? null : -child.mate,
  };
  return flipped;
}

async function main(): Promise<void> {
  const { jobs, missing } = collect();
  console.log(`scoring ${jobs.length} positions, ${missing.length} mastery ids have no local fen`);
  const engines = await Promise.all(Array.from({ length: WORKERS }, async () => {
    const fish = new Fish();
    await fish.init();
    return fish;
  }));
  const records: Record<string, unknown>[] = [];
  const failed: { id: string; error: string }[] = [];
  let cursor = 0;
  let done = 0;
  async function worker(fish: Fish): Promise<void> {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= jobs.length) return;
      const job = jobs[index];
      try {
        const record = await scoreJob(fish, job);
        if ('error' in record && typeof record.error === 'string' && !('id' in record)) {
          failed.push({ id: job.id, error: record.error });
        } else if ('error' in record && record.error && !record.raw) {
          failed.push({ id: job.id, error: String(record.error) });
        } else {
          records.push(record);
        }
      } catch (error) {
        failed.push({ id: job.id, error: error instanceof Error ? error.message : 'search_failed' });
      }
      done += 1;
      if (done % 100 === 0) console.log(`scored ${done}/${jobs.length}`);
    }
  }
  await Promise.all(engines.map((fish) => worker(fish)));
  for (const fish of engines) fish.quit();

  const scored = records.filter((row) => typeof row.raw === 'number') as { id: string; theme: string; raw: number; mode: string }[];
  const bands = assignBands(scored);
  for (const row of records) {
    if (typeof row.raw === 'number') (row as { band?: number | null }).band = bands.get(String(row.id)) ?? null;
  }
  records.sort((a, b) => String(a.mode).localeCompare(String(b.mode)) || String(a.theme).localeCompare(String(b.theme)) || String(a.id).localeCompare(String(b.id)));

  const byMode = (mode: string) => records.filter((row) => row.mode === mode);
  const coverage = {
    convertIt: { wanted: jobs.filter((job) => job.mode === 'convert-it').length, scored: byMode('convert-it').length },
    safeOrBlunder: { wanted: jobs.filter((job) => job.mode === 'safe-or-blunder').length, scored: byMode('safe-or-blunder').length },
    mastery: {
      wanted: Object.values(MASTERY_SETS).reduce((sum, ids) => sum + ids.length, 0),
      scored: byMode('mastery').length,
      missingFens: missing,
    },
    failed,
    pieces: countPieces(records),
    maxLegal: Math.max(0, ...records.map((row) => Number(row.legalMoves) || 0)),
  };
  const full = {
    version: SCORE_VERSION,
    engine: ENGINE_NAME,
    depth: ENGINE_DEPTH,
    threads: 1,
    hashMb: 16,
    syzygy: false,
    dtz: null,
    dtm: null,
    note: 'Search scores only. dtz and dtm are null because no Syzygy tables were used. engineMatePly is not tablebase DTM.',
    limits: { decisiveCp: DECISIVE_CP, winKeepCp: WIN_KEEP_CP, drawLossCp: DRAW_LOSS_CP, ambiguousCp: AMBIGUOUS_CP, bands: BANDS, multipvCap: MULTIPV_CAP },
    coverage,
    records,
  };
  const index = {
    version: SCORE_VERSION,
    engine: ENGINE_NAME,
    depth: ENGINE_DEPTH,
    dtz: null as null,
    dtm: null as null,
    note: full.note,
    modes: {
      'convert-it': Object.fromEntries(byMode('convert-it').map((row) => [row.id, row.band])),
      'safe-or-blunder': Object.fromEntries(byMode('safe-or-blunder').map((row) => [row.id, row.band])),
      mastery: Object.fromEntries(byMode('mastery').map((row) => [row.id, row.band])),
    },
  };
  writeFileSync('src/lib/practice/data/practice-difficulty.json', JSON.stringify(full));
  writeFileSync('src/lib/practice/data/practice-difficulty-index.json', JSON.stringify(index));
  console.log(JSON.stringify(coverage, null, 2));
}

function countPieces(records: Record<string, unknown>[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of records) {
    const key = String(row.pieces);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
