// Hold the Draw round-metadata + pool-picking tests. Mirrors
// convertIt.test.ts — the heavy lifting (position mining + tablebase
// verification) lives in scripts/generate-hold-the-draw-pool.mjs and runs
// offline; this covers the client logic: round-order selection, weighted
// pool picking, and the scoring / rating-delta maths.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  HOLD_CONFIGS,
  ALL_HOLD_TYPES,
  pickRoundOrder,
  pickFromPool,
  availableTypes,
  runTypes,
  THIN_TYPE_POSITIONS,
  chooseDrawPreservingMove,
  findOpeningMove,
  positionKey,
  computeHoldRoundScore,
  computeRatingDelta,
  surviveTarget,
  MIN_SURVIVE_MOVES,
  HELD_BASE_MIN,
  HELD_BASE_MAX,
  type HoldType,
  type HoldPoolEntry,
} from './holdTheDraw';

describe('HOLD_CONFIGS', () => {
  it('has a labelled, described config for every HoldType', () => {
    for (const type of ALL_HOLD_TYPES) {
      expect(HOLD_CONFIGS[type]).toBeDefined();
      expect(HOLD_CONFIGS[type].type).toBe(type);
      expect(HOLD_CONFIGS[type].label.length).toBeGreaterThan(0);
      expect(HOLD_CONFIGS[type].blurb.length).toBeGreaterThan(0);
    }
  });
});

describe('pickRoundOrder', () => {
  const some: HoldType[] = ['pawn_ending_opposition', 'philidor_rook_defence', 'wrong_bishop_rook_pawn'];

  it('returns the requested count, all drawn from the available set', () => {
    for (let i = 0; i < 50; i++) {
      const order = pickRoundOrder(5, some);
      expect(order).toHaveLength(5);
      for (const t of order) expect(some).toContain(t);
    }
  });

  it('never repeats a type back-to-back when more than one is available', () => {
    for (let i = 0; i < 50; i++) {
      const order = pickRoundOrder(5, some);
      for (let j = 1; j < order.length; j++) expect(order[j]).not.toBe(order[j - 1]);
    }
  });

  it('degrades gracefully to a single available type', () => {
    const order = pickRoundOrder(5, ['fortress']);
    expect(order).toEqual(['fortress', 'fortress', 'fortress', 'fortress', 'fortress']);
  });

  it('falls back to all types when the available list is empty', () => {
    const order = pickRoundOrder(5, []);
    expect(order).toHaveLength(5);
    for (const t of order) expect(ALL_HOLD_TYPES).toContain(t);
  });

  it('is randomised across runs', () => {
    const runs = Array.from({ length: 20 }, () => pickRoundOrder(5, some).join(','));
    expect(new Set(runs).size).toBeGreaterThan(1);
  });
});

describe('pickFromPool / availableTypes', () => {
  const fakePool: HoldPoolEntry[] = [
    mkEntry('a', 'pawn_ending_opposition', 0.2),
    mkEntry('b', 'pawn_ending_opposition', 0.9),
    mkEntry('c', 'philidor_rook_defence', 0.5),
  ];

  it('only returns entries matching the requested archetype', () => {
    for (let i = 0; i < 20; i++) {
      const r = pickFromPool('pawn_ending_opposition', fakePool);
      expect(r).not.toBeNull();
      expect(['a-fen', 'b-fen']).toContain(r!.fen);
    }
  });

  it('maps pool fields onto the ValidatedHoldPosition shape', () => {
    const r = pickFromPool('philidor_rook_defence', fakePool);
    expect(r).toMatchObject({
      fen: 'c-fen',
      playerColor: 'white',
      preFen: 'c-pre',
      drawnBy: 'tablebase',
      savingMoves: ['e1e2'],
    });
  });

  it('returns null for an archetype with no entries and for an empty pool', () => {
    expect(pickFromPool('fortress', fakePool)).toBeNull();
    expect(pickFromPool('pawn_ending_opposition', [])).toBeNull();
  });

  it('availableTypes lists present archetypes in declaration order', () => {
    expect(availableTypes(fakePool)).toEqual(['philidor_rook_defence', 'pawn_ending_opposition']);
  });
  it('skips recently seen entries, and falls back to all of them once every one was seen', () => {
    for (let i = 0; i < 20; i++) expect(pickFromPool('pawn_ending_opposition', fakePool, new Set(['a']))!.fen).toBe('b-fen');
    expect(pickFromPool('philidor_rook_defence', fakePool, new Set(['c']))!.fen).toBe('c-fen');
  });
});

describe('runTypes', () => {
  const stocked = Array.from({ length: THIN_TYPE_POSITIONS }, (_, i) => mkEntry(`s${i}`, 'stalemate_resource', 0.5));
  const thin = Array.from({ length: 5 }, (_, i) => mkEntry(`p${i}`, 'philidor_rook_defence', 0.5));

  it('always includes a fully stocked archetype', () => {
    expect(runTypes(stocked, () => 0.99)).toEqual(['stalemate_resource']);
  });

  it('includes a thin archetype only in proportion to its size', () => {
    const pool = [...stocked, ...thin];
    expect(runTypes(pool, () => 0.2)).toEqual(['philidor_rook_defence', 'stalemate_resource']); // 0.2 < 5/15
    expect(runTypes(pool, () => 0.5)).toEqual(['stalemate_resource']);
  });

  it('never returns an empty list', () => {
    expect(runTypes(thin, () => 0.99)).toEqual(['philidor_rook_defence']);
  });
});

describe('computeHoldRoundScore', () => {
  it('a clean hold is full marks (difficulty-scaled); a cracked round is zero', () => {
    expect(computeHoldRoundScore('held', 0)).toBe(HELD_BASE_MIN);
    expect(computeHoldRoundScore('held', 1)).toBe(HELD_BASE_MAX);
    expect(computeHoldRoundScore('cracked', 0.5)).toBe(0);
  });

  it('a harder position scores more than an easier one held equally cleanly', () => {
    expect(computeHoldRoundScore('held', 0.9)).toBeGreaterThan(computeHoldRoundScore('held', 0.1));
  });

  it('surviving the move target scores the same as any other hold', () => {
    expect(computeHoldRoundScore('moveCap', 0.5)).toBe(computeHoldRoundScore('held', 0.5));
  });
});

describe('surviveTarget', () => {
  it('covers the accurate moves plus a margin, never below the floor', () => {
    expect(surviveTarget({ min_accurate_moves: 6 })).toBe(MIN_SURVIVE_MOVES);
    expect(surviveTarget({ min_accurate_moves: 16 })).toBe(18);
  });

  it('is what pickFromPool hands the round', () => {
    const entry = { ...mkEntry('t', ALL_HOLD_TYPES[0], 0.5), min_accurate_moves: 14 };
    expect(pickFromPool(entry.archetype, [entry])?.moveCap).toBe(16);
  });
});

describe('computeRatingDelta', () => {
  it('goes negative on a bad run', () => {
    expect(computeRatingDelta(0)).toBeLessThan(0);
    expect(computeRatingDelta(1)).toBeLessThan(0);
  });

  it('is roughly neutral at 3/5 clean and positive on a strong run', () => {
    expect(Math.abs(computeRatingDelta(3))).toBeLessThanOrEqual(5);
    expect(computeRatingDelta(5)).toBeGreaterThan(0);
  });

  it('is clamped to +/-40', () => {
    expect(computeRatingDelta(5)).toBeLessThanOrEqual(40);
    expect(computeRatingDelta(0)).toBe(-40);
  });
});

describe('draw integrity helpers', () => {
  it('replays the exact transition into the verified root', () => {
    const pre = '8/8/p7/2pK4/1kP5/1P6/8/8 b - - 0 1';
    const root = '8/8/p7/2pK4/2P5/1k6/8/8 w - - 0 1';
    expect(findOpeningMove(pre, root)).toBe('b4b3');
  });

  it('uses engine preference only when it preserves the exact draw', () => {
    const moves = [
      { uci: 'a1a2', category: 'draw' },
      { uci: 'a1b1', category: 'win' },
      { uci: 'a1b2', category: 'draw' },
    ];
    expect(chooseDrawPreservingMove('draw', moves, 'a1b1')).toBe('a1a2');
    expect(chooseDrawPreservingMove('draw', moves, 'a1a1')).toBe('a1a2');
    expect(chooseDrawPreservingMove('draw', moves, 'a1b2')).toBe('a1b2');
    expect(chooseDrawPreservingMove('win', moves, 'a1a2')).toBeNull();
  });
});

// Lenient sanity check on the shipped pool: it is built asynchronously by
// the offline miner, so this asserts the schema of whatever is present
// rather than a fixed count or full archetype coverage. If entries exist
// they must be well-formed.
describe('static/pools/hold-the-draw-pool.json (shipped pool)', () => {
  const poolPath = fileURLToPath(new URL('../../../static/pools/hold-the-draw-pool.json', import.meta.url));
  let pool: HoldPoolEntry[] = [];
  try {
    pool = JSON.parse(readFileSync(poolPath, 'utf-8'));
  } catch {
    pool = [];
  }

  it('is a JSON array', () => {
    expect(Array.isArray(pool)).toBe(true);
  });

  const ROOK_HOLD_ARCHETYPES = new Set(['philidor_rook_defence', 'passive_vs_active_rook']);

  it('every entry is well-formed', () => {
    for (const e of pool) {
      expect(ALL_HOLD_TYPES).toContain(e.archetype);
      expect(e.fen.split(' ')).toHaveLength(6);
      expect(e.fen.split(' ')[1]).toBe('w'); // defender (player) is always White to move
      if (e.preFen !== null) {
        expect(e.preFen.split(' ')).toHaveLength(6);
        expect(e.preFen.split(' ')[1]).toBe('b'); // predecessor is the attacker to move
        expect(e.opening_move).toBe(findOpeningMove(e.preFen, e.fen));
      } else {
        expect(e.opening_move).toBeNull();
      }
      expect(Array.isArray(e.saving_moves)).toBe(true);
      expect(e.saving_moves.length).toBeGreaterThanOrEqual(1);
      // The "narrow draw" ceiling is archetype-dependent: rook endings allow up
      // to 5 holding moves because the Philidor third-rank defence is rarely
      // narrower than that, and a flat 3 rejected nearly every rook position.
      // See maxSaversFor() in scripts/generate-hold-the-draw-pool.mjs.
      const saverCap = ROOK_HOLD_ARCHETYPES.has(e.archetype) ? 5 : 3;
      expect(e.saving_moves.length).toBeLessThanOrEqual(saverCap);
      expect(e.shallow_eval).toBeLessThanOrEqual(-100);
      expect(e.min_accurate_moves).toBeGreaterThanOrEqual(6);
      expect(e.difficulty).toBeGreaterThanOrEqual(0);
      expect(e.difficulty).toBeLessThanOrEqual(1);
      expect(e.timeLimitSecs).toBeGreaterThan(0);
      expect(e.moveCap).toBeGreaterThan(0);
      expect(['tablebase', 'deep_search']).toContain(e.drawn_by);
    }
  });

  it('every id is unique', () => {
    const ids = pool.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('contains no duplicate starting positions', () => {
    const positions = pool.map((e) => positionKey(e.fen));
    expect(new Set(positions).size).toBe(positions.length);
  });
});

function mkEntry(id: string, archetype: HoldType, difficulty: number): HoldPoolEntry {
  return {
    id,
    archetype,
    fen: `${id}-fen`,
    preFen: `${id}-pre`,
    opening_move: null,
    shallow_eval: -180,
    deep_eval: 0,
    saving_moves: ['e1e2'],
    drawn_by: 'tablebase',
    min_accurate_moves: 8,
    source_game_url: null,
    difficulty,
    timeLimitSecs: 100,
    moveCap: 44,
  };
}
