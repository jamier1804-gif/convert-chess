// Grades the peer sample (scripts/review/build-peers-browser.ts `sample` output) with the review's own browser engine
// and code, in headless Chromium against the dev server, so peers.json's browser baseline is graded exactly the way a
// player's games are: same Stockfish build (stockfishClient's analysis engine), same node budgets, same statistics.
//
//   npx vite dev --port 5174 &          (the dev server serves the engine and the TypeScript modules)
//   node scripts/review/grade-peers.mjs sample.jsonl 8 > shards.json
//   node bpb.mjs merge "Lichess rated games, October 2026" shard-*.json > browser-cells.json
//
// Writes one shard file per page next to the sample (shard-<i>.json) in the format `merge` reads.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

const [file, pagesArg = '8', base = 'http://localhost:5174'] = process.argv.slice(2);
const pages = Number(pagesArg);
const games = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const browser = await chromium.launch();

async function shard(i) {
  const page = await browser.newPage();
  await page.goto(`${base}/about`);
  const mine = games.filter((_, k) => k % pages === i);
  const result = await page.evaluate(async (list) => {
    const { createStockfishClient } = await import('/src/lib/engine/stockfishClient.ts');
    const { phaseOf, refineSwings, scoreToCp } = await import('/src/lib/review/grade.ts');
    const { addGame, bandOf, baseSeconds, emptyTotals, statsOf } = await import('/src/lib/review/skills.ts');
    const { REVIEW_NODES } = await import('/src/lib/review/nodes.ts');
    const { Chess } = await import('/node_modules/.vite/deps/chess__js.js');
    const speedOf = (tc) => {
      const m = /^(\d+)\+(\d+)$/.exec(tc);
      if (!m) return null;
      const est = Number(m[1]) + 40 * Number(m[2]);
      return est < 30 ? null : est < 180 ? 'bullet' : est < 480 ? 'blitz' : 'rapid';
    };
    const engine = createStockfishClient({ nnue: true });
    await engine.init();
    const search = async (fen, nodes) => {
      const [line] = await engine.analyze(fen, { nodes, multipv: 1 });
      return scoreToCp(line?.cp ?? null, line?.mate ?? null);
    };
    const cells = {};
    let done = 0;
    for (const g of list) {
      await engine.newGame();
      const chess = new Chess();
      const fens = [chess.fen()], phases = [];
      try { for (let i = 0; i < g.sans.length; i++) { chess.move(g.sans[i]); fens.push(chess.fen()); phases.push(phaseOf(chess.fen(), i + 1)); } } catch { continue; }
      const cps = [], skip = [];
      for (const f of fens) {
        const c = new Chess(f);
        skip.push(c.isCheckmate() || c.isDraw());
        cps.push(c.isCheckmate() ? (c.turn() === 'w' ? -10000 : 10000) : c.isDraw() ? 0 : await search(f, REVIEW_NODES.quick));
      }
      await refineSwings(cps, skip, async (i) => { cps[i] = await search(fens[i], REVIEW_NODES.deep); });
      const speed = speedOf(g.tc);
      for (const color of ['w', 'b']) {
        const rating = color === 'w' ? g.we : g.be;
        const s = statsOf({
          color, first: 'w', cps, phases, clocks: g.clocks.length === g.sans.length ? g.clocks : null, base: baseSeconds(g.tc.split('+')[0]),
          timeout: g.timeout && g.result === (color === 'w' ? '0-1' : '1-0'), rating, platform: 'lichess-db', speed, grader: 'browser',
        });
        const won = g.result === (color === 'w' ? '1-0' : '0-1');
        addGame((cells[`${speed}:${bandOf(rating)}`] ??= emptyTotals()), s, won ? 'win' : g.result === '1/2-1/2' ? 'draw' : 'loss');
      }
      done++;
    }
    engine.destroy();
    return { games: done, cells };
  }, mine);
  writeFileSync(join(dirname(file), `shard-${i}.json`), JSON.stringify(result));
  process.stderr.write(`shard ${i}: ${result.games} games\n`);
  await page.close();
}

const t = Date.now();
await Promise.all(Array.from({ length: pages }, (_, i) => shard(i)));
process.stderr.write(`all shards in ${Math.round((Date.now() - t) / 1000)}s\n`);
await browser.close();
