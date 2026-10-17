// Convert It round-metadata + pool-picking tests.
//
// The heavy lifting (position generation, difficulty banding, legality)
// used to live here as a live procedural generator with its own
// validation. That's gone — positions now come from a static pool built
// offline by scripts/generate_convert_it_pool.py (real games, verified
// once at build time; see that script and convertIt.ts's file-level
// comment for why). This file now covers what's actually still client
// logic: round-order selection and picking an entry out of a pool.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CONVERT_CONFIGS,
  CONVERT_TYPE_POOL,
  pickRoundOrder,
  pickFromPool,
  MIN_START_CP,
  moveLostWinningAdvantage,
  type ConvertType,
  type ConvertPoolEntry,
} from './convertIt';

describe('moveLostWinningAdvantage', () => {
  it('flags a move that crosses the clear-win floor', () => {
    expect(moveLostWinningAdvantage(230, 80)).toBe(true);
    expect(moveLostWinningAdvantage(110, 99)).toBe(true);
  });

  it('does not blame a later move when the live eval was already below the floor', () => {
    expect(moveLostWinningAdvantage(80, 80)).toBe(false);
    expect(moveLostWinningAdvantage(80, 70)).toBe(false);
  });

  it('still flags losing the remaining positive edge', () => {
    expect(moveLostWinningAdvantage(80, 0)).toBe(true);
    expect(moveLostWinningAdvantage(80, -20)).toBe(true);
  });

  it('does not invent a failure when either evaluation is unavailable', () => {
    expect(moveLostWinningAdvantage(null, 0)).toBe(false);
    expect(moveLostWinningAdvantage(230, null)).toBe(false);
  });
});

describe('CONVERT_CONFIGS', () => {
  it('has an entry for every type in CONVERT_TYPE_POOL', () => {
    for (const type of CONVERT_TYPE_POOL) {
      expect(CONVERT_CONFIGS[type]).toBeDefined();
      expect(CONVERT_CONFIGS[type].type).toBe(type);
    }
  });

  it('every config has a label', () => {
    for (const type of CONVERT_TYPE_POOL) {
      expect(CONVERT_CONFIGS[type].label.length).toBeGreaterThan(0);
    }
  });
});

describe('pickRoundOrder', () => {
  it('returns the requested count, all valid types', () => {
    for (let i = 0; i < 50; i++) {
      const order = pickRoundOrder(5);
      expect(order).toHaveLength(5);
      for (const t of order) expect(CONVERT_TYPE_POOL).toContain(t);
    }
  });

  it('a 5-round order from a 4-type pool has exactly one repeat, never back-to-back', () => {
    for (let i = 0; i < 50; i++) {
      const order = pickRoundOrder(5);
      const counts = new Map<ConvertType, number>();
      for (const t of order) counts.set(t, (counts.get(t) ?? 0) + 1);
      // 4 distinct types across 5 slots means exactly one type appears
      // twice, the rest exactly once.
      expect(counts.size).toBe(4);
      expect([...counts.values()].sort()).toEqual([1, 1, 1, 2]);
      for (let j = 1; j < order.length; j++) {
        expect(order[j]).not.toBe(order[j - 1]);
      }
    }
  });

  it('is randomized across runs, not a fixed sequence', () => {
    const runs = Array.from({ length: 20 }, () => pickRoundOrder(5).join(','));
    expect(new Set(runs).size).toBeGreaterThan(1);
  });
});

describe('pickFromPool', () => {
  const fakePool: ConvertPoolEntry[] = [
    { id: 'a', type: 'queen-vs-rook', fen: 'FEN_A', preFen: 'PRE_A', startCp: 500, difficulty: 0.2, timeLimitSecs: 90, moveCap: 50 },
    { id: 'b', type: 'queen-vs-rook', fen: 'FEN_B', preFen: 'PRE_B', startCp: 600, difficulty: 0.8, timeLimitSecs: 150, moveCap: 65 },
    { id: 'c', type: 'rook-pawn-vs-rook', fen: 'FEN_C', preFen: 'PRE_C', startCp: 99900, difficulty: 0.5, timeLimitSecs: 120, moveCap: 55 },
  ];

  it('only returns entries matching the requested type', () => {
    for (let i = 0; i < 20; i++) {
      const result = pickFromPool('queen-vs-rook', fakePool);
      expect(result).not.toBeNull();
      expect(['FEN_A', 'FEN_B']).toContain(result!.fen);
    }
  });

  it('maps the pool entry fields onto a ValidatedConvertPosition shape', () => {
    const result = pickFromPool('rook-pawn-vs-rook', fakePool);
    expect(result).toEqual({
      id: 'c', fen: 'FEN_C', playerColor: 'white', preFen: 'PRE_C', startCp: 99900,
      timeLimitSecs: 120, moveCap: 55,
    });
  });

  it('returns null when the pool has no entries for the requested type', () => {
    expect(pickFromPool('up-exchange-pieces', fakePool)).toBeNull();
  });

  it('returns null on an empty pool', () => {
    expect(pickFromPool('queen-vs-rook', [])).toBeNull();
  });

  it('skips entries that start below MIN_START_CP', () => {
    const mixed: ConvertPoolEntry[] = [
      { ...fakePool[0], id: 'low', fen: 'FEN_LOW', startCp: MIN_START_CP - 1, difficulty: 1 },
      { ...fakePool[0], id: 'ok', fen: 'FEN_OK', startCp: MIN_START_CP, difficulty: 0 },
    ];
    for (let i = 0; i < 20; i++) expect(pickFromPool('queen-vs-rook', mixed)!.fen).toBe('FEN_OK');
  });

  it('still returns something when every entry of a type is below MIN_START_CP', () => {
    const low: ConvertPoolEntry[] = [{ ...fakePool[0], startCp: 120 }];
    expect(pickFromPool('queen-vs-rook', low)).not.toBeNull();
  });

  it('excludes recently played entries when another eligible position exists', () => {
    for (let i = 0; i < 20; i++) {
      expect(pickFromPool('queen-vs-rook', fakePool, new Set(['a']))?.id).toBe('b');
    }
  });

  it('relaxes recent-position exclusions when they cover the whole archetype', () => {
    const result = pickFromPool('queen-vs-rook', fakePool, new Set(['a', 'b']));
    expect(['a', 'b']).toContain(result?.id);
  });
});

// Sanity-checks the actual shipped pool, not just pickFromPool's own
// logic — regression coverage for exactly the kind of thing that slipped
// through during generation (e.g. a real bug: a mined "queen vs rook"
// candidate that turned out to have two White queens from an in-game
// promotion, trivializing the whole position). If this ever fails, the
// pool needs regenerating (or re-auditing), not the code.
describe('static/convert-it-pool.json (the shipped pool)', () => {
  const poolPath = fileURLToPath(new URL('../../../static/convert-it-pool.json', import.meta.url));
  let pool: ConvertPoolEntry[];
  try {
    pool = JSON.parse(readFileSync(poolPath, 'utf-8'));
  } catch {
    pool = [];
  }

  it('the pool file exists and is non-empty', () => {
    expect(pool.length).toBeGreaterThan(0);
  });

  it('every archetype has at least one pool entry', () => {
    for (const type of CONVERT_TYPE_POOL) {
      const count = pool.filter((e) => e.type === type).length;
      expect(count, `expected at least 1 entry for ${type}`).toBeGreaterThan(0);
    }
  });

  it('every archetype has enough entries at or above MIN_START_CP', () => {
    for (const type of CONVERT_TYPE_POOL) {
      const count = pool.filter((e) => e.type === type && (e.startCp === null || e.startCp >= MIN_START_CP)).length;
      expect(count, `expected at least 10 comfortable entries for ${type}`).toBeGreaterThanOrEqual(10);
    }
  });

  it('every entry has legal-looking fen/preFen strings and a numeric startCp', () => {
    for (const entry of pool) {
      expect(entry.fen.split(' ')).toHaveLength(6);
      if (entry.preFen !== null) {
        expect(entry.preFen.split(' ')).toHaveLength(6);
        expect(entry.preFen.split(' ')[1]).toBe('b'); // opens with the defender to move
      }
      expect(typeof entry.startCp === 'number' || entry.startCp === null).toBe(true);
    }
  });

  it('every id is unique', () => {
    const ids = pool.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every entry has a difficulty in [0,1] and a positive time/move budget', () => {
    for (const entry of pool) {
      expect(entry.difficulty).toBeGreaterThanOrEqual(0);
      expect(entry.difficulty).toBeLessThanOrEqual(1);
      expect(entry.timeLimitSecs).toBeGreaterThan(0);
      expect(entry.moveCap).toBeGreaterThan(0);
    }
  });

  it('no entry exceeds the +5/500cp ceiling (non-tablebase entries)', () => {
    for (const entry of pool) {
      if (entry.startCp !== null && Math.abs(entry.startCp) < 90000) {
        expect(Math.abs(entry.startCp)).toBeLessThanOrEqual(500);
      }
    }
  });
});
