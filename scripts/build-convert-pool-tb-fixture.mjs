#!/usr/bin/env node
// Builds src/lib/endgame/__fixtures__/convert-pool-tablebase.json — an
// offline snapshot of the live Lichess tablebase answers that
// convertPool.test.ts checks static/convert-it-pool.json against, so that
// test doesn't need network access to run.
//
// Queries, for every entry in the pool:
//   - preFen, when non-null and <=7 pieces (the position the live app's
//     defender actually moves from).
//   - fen, for every curated "study:" entry (the position those entries
//     are offline-verified at; see scripts/generate_convert_it_pool.py).
//
// Rerunning only fetches keys missing from the existing fixture, so it's
// safe to run again after the pool gains new entries.
//
// Usage: node scripts/build-convert-pool-tb-fixture.mjs

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const POOL_PATH = join(__dirname, '..', 'static', 'convert-it-pool.json');
const FIXTURE_DIR = join(__dirname, '..', 'src', 'lib', 'endgame', '__fixtures__');
const FIXTURE_PATH = join(FIXTURE_DIR, 'convert-pool-tablebase.json');

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';
const TABLEBASE_PIECE_LIMIT = 7;
const REQUEST_INTERVAL_MS = 1100;

function pieceCount(fen) {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

async function fetchTablebase(fen) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`);
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1500 + 1000 * attempt));
      continue;
    }
    if (!res.ok) {
      throw new Error(`tablebase lookup failed for ${fen}: HTTP ${res.status}`);
    }
    return res.json();
  }
  throw new Error(`tablebase lookup for ${fen} kept getting rate-limited (429)`);
}

function sorted(obj) {
  const out = {};
  for (const key of Object.keys(obj).sort()) out[key] = obj[key];
  return out;
}

async function main() {
  const pool = JSON.parse(readFileSync(POOL_PATH, 'utf-8'));

  const existing = existsSync(FIXTURE_PATH)
    ? JSON.parse(readFileSync(FIXTURE_PATH, 'utf-8'))
    : { preFen: {}, fen: {} };
  const preFenCache = { ...existing.preFen };
  const fenCache = { ...existing.fen };

  const preFenKeys = new Set();
  const fenKeys = new Set();
  for (const entry of pool) {
    if (entry.preFen !== null && pieceCount(entry.preFen) <= TABLEBASE_PIECE_LIMIT) {
      preFenKeys.add(entry.preFen);
    }
    if (typeof entry.source === 'string' && entry.source.startsWith('study:')) {
      fenKeys.add(entry.fen);
    }
  }

  const missingPreFen = [...preFenKeys].filter((k) => !preFenCache[k]);
  const missingFen = [...fenKeys].filter((k) => !fenCache[k]);
  console.error(
    `${preFenKeys.size} preFen keys (${missingPreFen.length} missing), `
    + `${fenKeys.size} fen keys (${missingFen.length} missing).`,
  );

  let fetched = 0;
  for (const key of missingPreFen) {
    if (fetched > 0) await new Promise((r) => setTimeout(r, REQUEST_INTERVAL_MS));
    const data = await fetchTablebase(key);
    preFenCache[key] = {
      category: data.category ?? null,
      moves: (data.moves ?? []).map((m) => ({ uci: m.uci, san: m.san, category: m.category ?? null })),
    };
    fetched++;
    console.error(`[${fetched}/${missingPreFen.length + missingFen.length}] preFen ${key} -> ${preFenCache[key].category}`);
  }

  for (const key of missingFen) {
    if (fetched > 0) await new Promise((r) => setTimeout(r, REQUEST_INTERVAL_MS));
    const data = await fetchTablebase(key);
    fenCache[key] = { category: data.category ?? null };
    fetched++;
    console.error(`[${fetched}/${missingPreFen.length + missingFen.length}] fen ${key} -> ${fenCache[key].category}`);
  }

  // Prune cached entries the pool no longer references, so the fixture
  // never silently drifts from what convertPool.test.ts actually needs.
  const prunedPreFen = Object.fromEntries(Object.entries(preFenCache).filter(([k]) => preFenKeys.has(k)));
  const prunedFen = Object.fromEntries(Object.entries(fenCache).filter(([k]) => fenKeys.has(k)));

  const out = {
    _note: 'Offline snapshot of https://tablebase.lichess.ovh/standard answers for static/convert-it-pool.json, '
      + 'checked by src/lib/endgame/convertPool.test.ts. Regenerate after editing the pool with: '
      + 'node scripts/build-convert-pool-tb-fixture.mjs (only missing keys are re-fetched; stale keys are pruned).',
    preFen: sorted(prunedPreFen),
    fen: sorted(prunedFen),
  };

  mkdirSync(FIXTURE_DIR, { recursive: true });
  writeFileSync(FIXTURE_PATH, `${JSON.stringify(out, null, 2)}\n`);
  console.error(`Wrote ${FIXTURE_PATH} (${Object.keys(out.preFen).length} preFen, ${Object.keys(out.fen).length} fen).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
