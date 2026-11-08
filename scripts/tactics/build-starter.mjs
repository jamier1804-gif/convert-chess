// Build a small, reproducible starter set from the local Lichess CC0 puzzle database.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { writeFileSync } from 'node:fs';
const wanted = ['fork', 'pin', 'skewer'];
const pools = Object.fromEntries(wanted.map(k => [k, []]));
const seen = new Set();
const source = spawn('zstd', ['-dc', 'lichess_db_puzzle.csv.zst']);
const lines = createInterface({ input: source.stdout, crlfDelay: Infinity });
for await (const line of lines) {
  const [id, fen, moves, rating, deviation, popularity, plays, tags, url] = line.split(',');
  const theme = wanted.find(t => tags?.split(' ').includes(t) && pools[t].length < 8);
  if (!theme || +rating < 800 || +rating > 1600 || +popularity < 85 || +plays < 1000 || seen.has(id)) continue;
  const uci = moves?.split(' ') ?? [];
  if (uci.length < 2 || uci.length > 7) continue;
  try {
    const chess = new Chess(fen);
    for (const move of uci) chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
    pools[theme].push({ id, fen, moves: uci, rating: +rating, theme, url });
    seen.add(id);
  } catch { continue; }
  if (wanted.every(t => pools[t].length === 8)) break;
}
source.kill();
if (!wanted.every(t => pools[t].length === 8)) throw new Error('Not enough valid puzzles');
writeFileSync('static/pools/tactics-starter.json', JSON.stringify(pools, null, 2) + '\n');
