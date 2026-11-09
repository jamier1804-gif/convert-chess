// Guess the Elo pool: real Lichess arena games with two similarly rated players, banded by rating.
// Arena game exports are public (unlike a user's history), so no token is needed. Runs accumulate:
// the existing pool is kept and new games are added, deduped by id.
//   node scripts/build-guess-elo.mjs [tournaments=40]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Chess } from 'chess.js';

const OUT = 'static/guess-elo-pool.json';
const BAND = 200, MIN = 800, MAX = 2600, CAP = 30;
const wanted = Number(process.argv[2]) || 40;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pool = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).games : [];
const seen = new Set(pool.map((g) => g.id));
const band = (avg) => Math.floor(avg / BAND);
const counts = new Map();
for (const g of pool) counts.set(band(g.avg), (counts.get(band(g.avg)) ?? 0) + 1);

async function get(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(url, { headers: { Accept: 'application/x-ndjson, application/json' } });
    if (response.status === 429) { console.log('rate limited, waiting 65s'); await sleep(65000); continue; }
    if (!response.ok) return null;
    return response;
  }
  return null;
}

const listing = await (await get('https://lichess.org/api/tournament'))?.json();
const finished = (listing?.finished ?? []).filter((t) => ['blitz', 'rapid', 'classical'].includes(t.perf?.key) && t.variant?.key === 'standard');
console.log(`${finished.length} finished blitz/rapid arenas, using up to ${wanted}`);

let added = 0;
for (const t of finished.slice(0, wanted)) {
  const response = await get(`https://lichess.org/api/tournament/${t.id}/games?max=600&moves=true&opening=true&tags=false&clocks=false&evals=false`);
  if (!response) continue;
  const text = await response.text();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let g; try { g = JSON.parse(line); } catch { continue; }
    if (seen.has(g.id) || g.variant !== 'standard' || !['blitz', 'rapid', 'classical'].includes(g.speed)) continue;
    const w = g.players?.white, b = g.players?.black;
    if (!w?.rating || !b?.rating || w.provisional || b.provisional) continue;
    if (Math.abs(w.rating - b.rating) > 90) continue;
    const avg = Math.round((w.rating + b.rating) / 2);
    if (avg < MIN || avg >= MAX) continue;
    if ((counts.get(band(avg)) ?? 0) >= CAP) continue;
    const moves = (g.moves ?? '').trim();
    const plies = moves ? moves.split(' ').length : 0;
    if (plies < 24 || plies > 140) continue;
    try { const c = new Chess(); for (const m of moves.split(' ')) c.move(m); } catch { continue; }
    pool.push({ id: g.id, whiteElo: w.rating, blackElo: b.rating, avg, winner: g.winner ?? null, speed: g.speed, opening: g.opening?.name ?? '', moves, plies });
    seen.add(g.id); counts.set(band(avg), (counts.get(band(avg)) ?? 0) + 1); added++;
  }
  console.log(`${t.fullName}: pool ${pool.length}`);
  await sleep(1500);
}
pool.sort((a, b) => a.avg - b.avg);
writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), count: pool.length, games: pool }));
console.log(`added ${added}, pool ${pool.length}; per band:`, [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k * BAND}:${v}`).join(' '));
