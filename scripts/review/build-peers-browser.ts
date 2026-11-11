// Builds the "browser" half of src/lib/review/peers.json: what players at each
// rating and speed score when their games are graded the way the review grades
// games in the browser (analyze.ts with node budgets), not with Lichess' own,
// much deeper analysis.
//
// The two graders disagree: on the same games a short search finds about a
// fifth fewer blunders than Lichess' analysis, because it misses the deeper
// refutations. A player graded one way must be compared with peers graded the
// same way, so the review keeps a baseline for each.
//
// Any rated game will do here (not only the analysed ones), so the sample is
// spread evenly over speeds and rating bands:
//
//   npx esbuild scripts/review/build-peers-browser.ts --bundle --platform=node --format=esm --outfile=/tmp/bpb.mjs
//   zstd -dc slice.pgn.zst | node /tmp/bpb.mjs sample > sample.jsonl
//   for i in 0..7: node /tmp/bpb.mjs grade sample.jsonl $i 8 > shard-$i.json &
//   node /tmp/bpb.mjs merge "source text" shard-*.json > browser-cells.json
//
// `grade` here uses native Stockfish. Since November 2026 the baseline is graded
// instead with the browser's own engine and code (scripts/review/grade-peers.mjs,
// which writes the shard files `merge` reads), so a player and their peers are
// graded by exactly the same Stockfish build at the same node budgets.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { phaseOf, refineSwings, scoreToCp } from '../../src/lib/review/grade';
import { addGame, bandOf, baseSeconds, emptyTotals, statsOf, type SpeedGroup, type Totals } from '../../src/lib/review/skills';
import { REVIEW_NODES } from '../../src/lib/review/nodes';

const [mode, ...args] = process.argv.slice(2);
const PER_CELL = 200;

function speedOf(tc: string): SpeedGroup | null {
  const m = /^(\d+)\+(\d+)$/.exec(tc);
  if (!m) return null;
  const est = Number(m[1]) + 40 * Number(m[2]);
  if (est < 30) return null;
  return est < 180 ? 'bullet' : est < 480 ? 'blitz' : 'rapid';
}

interface Sampled { tc: string; we: number; be: number; result: string; timeout: boolean; sans: string[]; clocks: number[] }

if (mode === 'sample') {
  const taken = new Map<string, number>();
  let headers: Record<string, string> = {};
  let moves = '';
  const take = () => {
    const speed = speedOf(headers.TimeControl ?? '');
    const we = Number(headers.WhiteElo), be = Number(headers.BlackElo);
    if (!speed || !we || !be || headers.Variant || !['1-0', '0-1', '1/2-1/2'].includes(headers.Result)) return;
    const key = `${speed}:${bandOf((we + be) / 2)}`;
    if ((taken.get(key) ?? 0) >= PER_CELL) return;
    const sans: string[] = [], clocks: number[] = [];
    for (const m of moves.matchAll(/([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?|O-O-O[+#]?|O-O[+#]?)[?!]*\s*\{[^}]*\[%clk (\d+):(\d+):(\d+)\][^}]*\}/g)) {
      sans.push(m[1]);
      clocks.push(Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4]));
    }
    if (sans.length < 20) return;
    taken.set(key, (taken.get(key) ?? 0) + 1);
    const g: Sampled = { tc: headers.TimeControl, we, be, result: headers.Result, timeout: headers.Termination === 'Time forfeit', sans, clocks };
    process.stdout.write(`${JSON.stringify(g)}\n`);
  };
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    if (line.startsWith('[')) {
      if (moves) { take(); headers = {}; moves = ''; }
      const m = /^\[(\w+) "(.*)"\]$/.exec(line);
      if (m) headers[m[1]] = m[2];
    } else if (line.trim()) moves += `${line} `;
  });
  rl.on('close', () => process.stderr.write(`sampled ${[...taken.values()].reduce((a, b) => a + b, 0)} games in ${taken.size} cells\n`));
} else if (mode === 'grade') {
  const [file, shard, of] = [args[0], Number(args[1]), Number(args[2])];
  const games = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Sampled).filter((_, i) => i % of === shard);
  const sf = spawn('stockfish');
  let buf = '', waiter: ((l: string) => void) | null = null;
  let last: { cp: number | null; mate: number | null } = { cp: 0, mate: null };
  sf.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      const m = / score (cp|mate) (-?\d+)/.exec(line);
      if (m && line.startsWith('info')) last = m[1] === 'cp' ? { cp: +m[2], mate: null } : { cp: null, mate: +m[2] };
      if (line.startsWith('bestmove') || line === 'readyok') waiter?.(line);
    }
  });
  const send = (s: string) => sf.stdin.write(`${s}\n`);
  const wait = () => new Promise<string>((r) => (waiter = r));
  const search = async (fen: string, nodes: number) => {
    send(`position fen ${fen}`); send(`go nodes ${nodes}`);
    await wait();
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
    return scoreToCp(last.cp === null ? null : sign * last.cp, last.mate === null ? null : sign * last.mate);
  };
  send('uci'); send('setoption name Threads value 1'); send('isready'); await wait();
  const cells: Record<string, Totals> = {};
  let done = 0;
  for (const g of games) {
    send('ucinewgame'); send('isready'); await wait();
    const chess = new Chess();
    const fens = [chess.fen()], phases = [];
    try { for (let i = 0; i < g.sans.length; i++) { chess.move(g.sans[i]); fens.push(chess.fen()); phases.push(phaseOf(chess.fen(), i + 1)); } } catch { continue; }
    const cps: number[] = [], skip: boolean[] = [];
    for (const f of fens) {
      const c = new Chess(f);
      skip.push(c.isCheckmate() || c.isDraw());
      cps.push(c.isCheckmate() ? (c.turn() === 'w' ? -10000 : 10000) : c.isDraw() ? 0 : await search(f, REVIEW_NODES.quick));
    }
    await refineSwings(cps, skip, async (i) => { cps[i] = await search(fens[i], REVIEW_NODES.deep); });
    const speed = speedOf(g.tc)!;
    for (const color of ['w', 'b'] as const) {
      const rating = color === 'w' ? g.we : g.be;
      const s = statsOf({
        color, first: 'w', cps, phases, clocks: g.clocks.length === g.sans.length ? g.clocks : null, base: baseSeconds(g.tc.split('+')[0]),
        timeout: g.timeout && g.result === (color === 'w' ? '0-1' : '1-0'), rating, platform: 'lichess-db', speed, grader: 'browser',
      });
      const won = g.result === (color === 'w' ? '1-0' : '0-1');
      addGame((cells[`${speed}:${bandOf(rating)}`] ??= emptyTotals()), s, won ? 'win' : g.result === '1/2-1/2' ? 'draw' : 'loss');
    }
    if (++done % 50 === 0) process.stderr.write(`shard ${shard}: ${done}/${games.length}\n`);
  }
  sf.kill();
  process.stdout.write(JSON.stringify({ games: done, cells }));
} else if (mode === 'merge') {
  const [source, ...files] = args;
  const cells: Record<string, Totals> = {};
  let games = 0;
  for (const f of files) {
    const part = JSON.parse(readFileSync(f, 'utf8')) as { games: number; cells: Record<string, Totals> };
    games += part.games;
    for (const [k, t] of Object.entries(part.cells)) {
      const into = (cells[k] ??= emptyTotals());
      for (const key of Object.keys(t) as Array<keyof Totals>) into[key] += t[key];
    }
  }
  const round = (t: Totals) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v * 10) / 10])) as unknown as Totals;
  process.stdout.write(`${JSON.stringify({
    source: `${source}: ${games.toLocaleString('en-GB')} games graded the way this review grades`,
    cells: Object.fromEntries(Object.entries(cells).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, round(v)])),
  }, null, 1)}\n`);
}
