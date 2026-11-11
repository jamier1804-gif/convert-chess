// Builds src/lib/review/peers.json: what players at each rating and speed
// score on the review's skills, from Lichess' public game database.
//
// Only games Lichess has analysed carry engine scores ([%eval]); those are
// read with the same statsOf/addGame the review uses on a player's own games,
// once for each side, so a player and their peers are measured the same way.
//
//   curl -r 0-629145599 -o slice.pgn.zst https://database.lichess.org/standard/lichess_db_standard_rated_2026-09.pgn.zst
//   npx esbuild scripts/review/build-peers.ts --bundle --platform=node --format=esm --outfile=/tmp/build-peers.mjs
//   zstd -dc slice.pgn.zst 2>/dev/null | node /tmp/build-peers.mjs "Lichess rated games, September 2026" > src/lib/review/peers.json
//
// A cut-off download ends mid-game; the last partial game is dropped.
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { phaseOf, scoreToCp } from '../../src/lib/review/grade';
import { addGame, bandOf, baseSeconds, emptyTotals, statsOf, type PeerFile, type SpeedGroup, type Totals } from '../../src/lib/review/skills';

const source = process.argv[2] ?? 'Lichess rated games';
const cells: Record<string, Totals> = {};
let read = 0, used = 0;

/** Lichess' own speed buckets, from the estimated game length (base + 40 × increment). */
function speedOf(tc: string): SpeedGroup | null {
  const m = /^(\d+)\+(\d+)$/.exec(tc);
  if (!m) return null;
  const est = Number(m[1]) + 40 * Number(m[2]);
  if (est < 30) return null; // ultrabullet
  return est < 180 ? 'bullet' : est < 480 ? 'blitz' : 'rapid';
}

function take(headers: Record<string, string>, movetext: string) {
  read++;
  if (!movetext.includes('%eval')) return;
  const speed = speedOf(headers.TimeControl ?? '');
  const we = Number(headers.WhiteElo), be = Number(headers.BlackElo);
  if (!speed || !we || !be || headers.Variant) return;
  const result = headers.Result;
  if (result !== '1-0' && result !== '0-1' && result !== '1/2-1/2') return;

  // Moves, each with the comment that follows it.
  const sans: string[] = [];
  const evals: Array<number | null> = [];
  const clocks: number[] = [];
  const re = /(\d+\.(?:\.\.)?\s*)?([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?|O-O-O[+#]?|O-O[+#]?)[?!]*\s*(\{[^}]*\})?/g;
  for (const m of movetext.matchAll(re)) {
    sans.push(m[2]);
    const c = m[3] ?? '';
    const ev = /\[%eval (#?)(-?[\d.]+)\]/.exec(c);
    evals.push(ev ? (ev[1] ? scoreToCp(null, Number(ev[2])) : scoreToCp(Math.round(Number(ev[2]) * 100), null)) : null);
    const ck = /\[%clk (\d+):(\d+):(\d+)\]/.exec(c);
    if (ck) clocks.push(Number(ck[1]) * 3600 + Number(ck[2]) * 60 + Number(ck[3]));
  }
  if (sans.length < 10) return;

  const chess = new Chess();
  const phases = [];
  const cps = [15];
  try {
    for (let i = 0; i < sans.length; i++) {
      chess.move(sans[i]);
      phases.push(phaseOf(chess.fen(), i + 1));
      let cp = evals[i];
      // The position after a mate carries no score.
      if (cp === null) {
        if (i === sans.length - 1 && chess.isCheckmate()) cp = chess.turn() === 'w' ? -10000 : 10000;
        else if (i === sans.length - 1 && chess.isDraw()) cp = 0;
        else return;
      }
      cps.push(cp);
    }
  } catch { return; }

  const base = baseSeconds((headers.TimeControl ?? '').split('+')[0]);
  const timeout = headers.Termination === 'Time forfeit';
  for (const color of ['w', 'b'] as const) {
    const rating = color === 'w' ? we : be;
    const s = statsOf({
      color, first: 'w', cps, phases, clocks: clocks.length === sans.length ? clocks : null, base,
      timeout: timeout && result === (color === 'w' ? '0-1' : '1-0'),
      rating, platform: 'lichess-db', speed, grader: 'lichess',
    });
    const won = result === (color === 'w' ? '1-0' : '0-1');
    const key = `${speed}:${bandOf(rating)}`;
    addGame((cells[key] ??= emptyTotals()), s, won ? 'win' : result === '1/2-1/2' ? 'draw' : 'loss');
  }
  used++;
  if (used % 2000 === 0) process.stderr.write(`${used} analysed of ${read} read\n`);
}

let headers: Record<string, string> = {};
let moves = '';
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (line.startsWith('[')) {
    if (moves) { take(headers, moves); headers = {}; moves = ''; }
    const m = /^\[(\w+) "(.*)"\]$/.exec(line);
    if (m) headers[m[1]] = m[2];
  } else if (line.trim()) moves += `${line} `;
});
rl.on('close', () => {
  // The last game may be cut off by the download, so it is not counted.
  const round = (t: Totals) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v * 10) / 10])) as unknown as Totals;
  const out: PeerFile = {
    source: `${source}: ${used.toLocaleString('en-GB')} analysed games`,
    cells: Object.fromEntries(Object.entries(cells).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, round(v)])),
  };
  process.stderr.write(`done: ${used} analysed of ${read} read\n`);
  process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
});
