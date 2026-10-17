// Regression coverage for CC-001/CC-002: Convert It rounds that started
// from a drawn (or otherwise unverified) position because preFen used to
// be synthesized by flipping fen's side-to-move bit rather than coming
// from a real earlier ply (see scripts/generate_convert_it_pool.py and
// src/routes/convert-it/+page.svelte's startRound).
//
// Runs fully offline against a pre-fetched tablebase snapshot (see
// scripts/build-convert-pool-tb-fixture.mjs) rather than hitting
// tablebase.lichess.ovh at test time. The fixture is committed, so it's
// required for this suite to run.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { shouldPlayOpening, STILL_WINNING_CP, type ConvertPoolEntry } from './convertIt';

// The pool JSON also carries a `source` field (e.g. "study:..." or
// "mined") that ConvertPoolEntry doesn't model — convertIt.ts/pickFromPool
// never need it, but this test does, to distinguish curated entries.
type PoolEntry = ConvertPoolEntry & { source?: string };

const poolPath = fileURLToPath(new URL('../../../static/convert-it-pool.json', import.meta.url));
const pool: PoolEntry[] = JSON.parse(readFileSync(poolPath, 'utf-8'));

const fixturePath = fileURLToPath(new URL('./__fixtures__/convert-pool-tablebase.json', import.meta.url));
type TablebaseFixture = {
  preFen: Record<string, { category: string | null; moves: { uci: string; san: string; category: string | null }[] }>;
  fen: Record<string, { category: string | null }>;
};
const fixture: TablebaseFixture = JSON.parse(readFileSync(fixturePath, 'utf-8'));

const TABLEBASE_PIECE_LIMIT = 7;
function pieceCount(fen: string): number {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}
function boardPlacement(fen: string): string {
  return fen.split(' ')[0];
}
function sideToMove(fen: string): string {
  return fen.split(' ')[1];
}

// Lichess tablebase categories, from the POV of whoever is to move in the
// position the category describes. See src/lib/engine/tablebase.ts.
// cursed-win/blessed-loss are draws under the 50-move rule, and
// maybe-win/maybe-loss/syzygy-win/syzygy-loss are uncertain — only the
// strict win/loss categories actually confirm the result this suite
// checks for.
const WHITE_WIN_CATEGORIES = new Set(['win']);
const BLACK_LOSS_CATEGORIES = new Set(['loss']);

const preFenEligible = pool.filter((e) => e.preFen !== null && pieceCount(e.preFen) <= TABLEBASE_PIECE_LIMIT);
const studyEntries = pool.filter((e) => e.source?.startsWith('study:'));

describe('static/convert-it-pool.json preFen invariants', () => {
  it('every preFen is either null or Black to move', () => {
    for (const entry of pool) {
      if (entry.preFen === null) continue;
      expect(sideToMove(entry.preFen), `${entry.id} preFen`).toBe('b');
    }
  });

  it('no preFen is just fen with the side-to-move bit flipped (CC-001/CC-002)', () => {
    for (const entry of pool) {
      if (entry.preFen === null) continue;
      const samePlacement = boardPlacement(entry.preFen) === boardPlacement(entry.fen);
      const differentSide = sideToMove(entry.preFen) !== sideToMove(entry.fen);
      expect(samePlacement && differentSide, `${entry.id}: preFen looks like a turn-flipped fen`).toBe(false);
    }
  });
});

describe('static/convert-it-pool.json vs. the tablebase fixture', () => {
  it('every tablebase-range preFen is in the fixture', () => {
    for (const entry of preFenEligible) {
      expect(fixture.preFen[entry.preFen!], `${entry.id} missing fixture entry for preFen`).toBeDefined();
    }
  });

  it("the defender's move from preFen is legal and keeps the position a White win", () => {
    for (const entry of preFenEligible) {
      const tb = fixture.preFen[entry.preFen!];
      if (!tb) continue; // reported by the previous test
      expect(BLACK_LOSS_CATEGORIES.has(tb.category ?? ''), `${entry.id}: preFen root category "${tb.category}" is not a Black loss`).toBe(true);

      const move = tb.moves[0];
      expect(move, `${entry.id}: no defender move recorded for preFen`).toBeDefined();
      const chess = new Chess(entry.preFen!);
      const applied = chess.move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci.length >= 5 ? move.uci[4] : 'q' });
      expect(applied, `${entry.id}: defender move ${move.uci} is illegal from preFen`).toBeTruthy();
      expect(WHITE_WIN_CATEGORIES.has(move.category ?? ''), `${entry.id}: after the defender's move, category "${move.category}" is not a White win`).toBe(true);
    }
  });

  it('every study: entry\'s fen is a White win in the fixture', () => {
    for (const entry of studyEntries) {
      const tb = fixture.fen[entry.fen];
      expect(tb, `${entry.id} missing fixture entry for fen`).toBeDefined();
      expect(WHITE_WIN_CATEGORIES.has(tb?.category ?? ''), `${entry.id}: fen category "${tb?.category}" is not a White win`).toBe(true);
    }
  });

  it('the fixture has no stale keys the pool no longer references', () => {
    const poolPreFenKeys = new Set(preFenEligible.map((e) => e.preFen));
    const poolFenKeys = new Set(studyEntries.map((e) => e.fen));
    for (const key of Object.keys(fixture.preFen)) {
      expect(poolPreFenKeys.has(key), `fixture has a stale preFen key no longer in the pool: ${key}`).toBe(true);
    }
    for (const key of Object.keys(fixture.fen)) {
      expect(poolFenKeys.has(key), `fixture has a stale fen key no longer in the pool: ${key}`).toBe(true);
    }
  });

  it('covers at least one tablebase-range preFen and exactly 7 study fens', () => {
    expect(preFenEligible.length).toBeGreaterThan(0);
    expect(Object.keys(fixture.fen).length).toBe(7);
  });
});

describe('shouldPlayOpening', () => {
  it('does not play the opening when no eval is available', () => {
    expect(shouldPlayOpening(null, 'white')).toBe(false);
  });

  it('plays the opening when still clearly winning', () => {
    expect(shouldPlayOpening(500, 'white')).toBe(true);
  });

  it('does not play the opening when it would land on a dead draw', () => {
    expect(shouldPlayOpening(0, 'white')).toBe(false);
  });

  it('does not play the opening when it falls below the still-winning floor', () => {
    expect(shouldPlayOpening(STILL_WINNING_CP - 1, 'white')).toBe(false);
  });

  it('plays the opening when exactly on the still-winning floor', () => {
    expect(shouldPlayOpening(STILL_WINNING_CP, 'white')).toBe(true);
  });

  it('plays the opening on a tablebase mate sentinel', () => {
    expect(shouldPlayOpening(100000, 'white')).toBe(true);
  });

  it('does not play the opening for a non-white player, regardless of eval', () => {
    expect(shouldPlayOpening(500, 'black')).toBe(false);
  });
});
