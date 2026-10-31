// Convert It round-metadata + pool-picking tests: the adaptive level
// ladder (start level, one rung per result, picking by level), level-scaled
// scoring, and sanity checks on the two shipped position files.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CONVERT_CONFIGS,
  CONVERT_LEVELS,
  pickForLevel,
  pickGentleFirstPosition,
  isGentleFirstRun,
  isFirstEverRun,
  applyRunCounts,
  completedRuns,
  nextRunLevel,
  startLevel,
  nextLevel,
  levelOf,
  computeConvertRoundScore,
  MIN_START_CP,
  moveLostWinningAdvantage,
  type ConvertType,
  type ConvertPoolEntry,
} from './convertIt';

// The four mined archetypes in static/convert-it-pool.json.
const MINED_TYPES: ConvertType[] = ['rook-pawn-vs-rook', 'up-pawn-rook-endgame', 'up-exchange-pieces', 'queen-vs-rook'];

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
  it('every type has a matching, labelled config', () => {
    for (const [type, config] of Object.entries(CONVERT_CONFIGS)) {
      expect(config.type).toBe(type);
      expect(config.label.length).toBeGreaterThan(0);
    }
  });
});

describe('startLevel', () => {
  it('starts at the highest rung at or below the player\'s Elo', () => {
    expect(startLevel(1130)).toBe(1000);
    expect(startLevel(1200)).toBe(1200);
    expect(startLevel(1799)).toBe(1600);
    expect(startLevel(2450)).toBe(2000);
  });

  it('starts below-ladder players on the bottom rung', () => {
    expect(startLevel(700)).toBe(1000);
  });

  it('starts at 1200 with no rating to go on', () => {
    expect(startLevel(null)).toBe(1200);
    expect(startLevel(Number.NaN)).toBe(1200);
  });
});

describe('nextLevel', () => {
  it('moves one rung up after a conversion and one down after a miss', () => {
    expect(nextLevel(1200, true)).toBe(1400);
    expect(nextLevel(1200, false)).toBe(1000);
  });

  it('stays within the ladder', () => {
    expect(nextLevel(2000, true)).toBe(2000);
    expect(nextLevel(1000, false)).toBe(1000);
  });
});

describe('levelOf', () => {
  it('uses an entry\'s own level, else its mined archetype\'s', () => {
    expect(levelOf({ type: 'queen-mate', level: 1000 })).toBe(1000);
    expect(levelOf({ type: 'rook-pawn-vs-rook' })).toBe(1600);
    expect(levelOf({ type: 'queen-vs-rook' })).toBe(2000);
  });
});

describe('pickForLevel', () => {
  const entry = (id: string, type: ConvertType, level: number, extra: Partial<ConvertPoolEntry> = {}): ConvertPoolEntry => ({
    id, type, level, fen: `FEN_${id}`, preFen: null, startCp: 99900, difficulty: 0.5, timeLimitSecs: 90, moveCap: 60, ...extra,
  });
  const pool: ConvertPoolEntry[] = [
    entry('qm1', 'queen-mate', 1000),
    entry('rm1', 'rook-mate', 1000),
    entry('pp1', 'passed-pawn', 1200),
    { ...entry('lu1', 'rook-pawn-vs-rook', 1600), level: undefined },
  ];

  it('picks at the requested level and reports the type and level', () => {
    for (let i = 0; i < 20; i++) {
      const picked = pickForLevel(1000, pool)!;
      expect(['qm1', 'rm1']).toContain(picked.id);
      expect(picked.level).toBe(1000);
      expect(['queen-mate', 'rook-mate']).toContain(picked.type);
    }
  });

  it('counts mined archetypes at their implied level', () => {
    expect(pickForLevel(1600, pool)!.id).toBe('lu1');
  });

  it('falls back to the nearest level the pool has, the lower one on a tie', () => {
    expect(pickForLevel(1400, pool)!.level).toBe(1200);
    expect(pickForLevel(1800, pool)!.level).toBe(1600);
  });

  it('prefers a type the run has not had yet', () => {
    for (let i = 0; i < 20; i++) expect(pickForLevel(1000, pool, new Set(), new Set(['queen-mate']))!.id).toBe('rm1');
  });

  it('prefers positions not played recently, but never comes back empty', () => {
    for (let i = 0; i < 20; i++) expect(pickForLevel(1000, pool, new Set(['qm1']))!.id).toBe('rm1');
    expect(['qm1', 'rm1']).toContain(pickForLevel(1000, pool, new Set(['qm1', 'rm1']))!.id);
  });

  it('skips positions that start below MIN_START_CP when it can', () => {
    const mixed = [entry('low', 'queen-mate', 1000, { startCp: MIN_START_CP - 1 }), entry('ok', 'queen-mate', 1000)];
    for (let i = 0; i < 20; i++) expect(pickForLevel(1000, mixed)!.id).toBe('ok');
  });

  it('returns null only for an empty pool', () => {
    expect(pickForLevel(1000, [])).toBeNull();
  });
});

describe('isGentleFirstRun', () => {
  it('is true with no completed runs, no known Elo, or a below-ladder Elo', () => {
    expect(isGentleFirstRun(null, 1500)).toBe(true);
    expect(isGentleFirstRun({ runsPlayed: 0 }, 1500)).toBe(true);
    expect(isGentleFirstRun({ runsPlayed: 2 }, null)).toBe(true);
    expect(isGentleFirstRun({ runsPlayed: 2 }, 900)).toBe(true);
  });

  it('is false once a run is logged and the Elo clears the bottom rung', () => {
    expect(isGentleFirstRun({ runsPlayed: 1 }, 1000)).toBe(false);
    expect(isGentleFirstRun({ runsPlayed: 3 }, 1800)).toBe(false);
  });
});

describe('pickGentleFirstPosition', () => {
  const entry = (id: string, extra: Partial<ConvertPoolEntry> = {}): ConvertPoolEntry => ({
    id, type: 'queen-mate', level: 1000, fen: `FEN_${id}`, preFen: null, startCp: 99900, difficulty: 0.5, timeLimitSecs: 90, moveCap: 60, ...extra,
  });

  it('picks the lowest-difficulty entry at the level', () => {
    const pool = [entry('hard', { difficulty: 0.9 }), entry('easy', { difficulty: 0.1 }), entry('mid', { difficulty: 0.5 })];
    expect(pickGentleFirstPosition(pool, 1000)?.id).toBe('easy');
  });

  it('breaks a difficulty tie with the largest startCp, then the most time', () => {
    const pool = [
      entry('low-cp', { difficulty: 0.3, startCp: 300 }),
      entry('high-cp', { difficulty: 0.3, startCp: 900 }),
      entry('more-time', { difficulty: 0.3, startCp: 900, timeLimitSecs: 120 }),
    ];
    expect(pickGentleFirstPosition(pool, 1000)?.id).toBe('more-time');
  });

  it('defaults to the bottom rung', () => {
    const pool = [entry('a', { level: 1000 }), entry('b', { level: 1200, difficulty: 0 })];
    expect(pickGentleFirstPosition(pool)?.level).toBe(CONVERT_LEVELS[0]);
    expect(pickGentleFirstPosition(pool)?.id).toBe('a');
  });

  it('returns null when nothing is at that level', () => {
    expect(pickGentleFirstPosition([entry('a', { level: 1200 })], 1000)).toBeNull();
  });

  it('is deterministic: same pool, same pick, no random tie-break', () => {
    const pool = [entry('a'), entry('b'), entry('c')];
    const picks = new Set(Array.from({ length: 10 }, () => pickGentleFirstPosition(pool, 1000)?.id));
    expect(picks.size).toBe(1);
  });
});

describe('computeConvertRoundScore', () => {
  it('scores nothing for a missed round', () => {
    expect(computeConvertRoundScore('failed', 1000, 90, 2000)).toBe(0);
  });

  it('gives full marks at 2000 and half at 1000', () => {
    expect(computeConvertRoundScore('converted', 0, 90, 2000)).toBe(150);
    expect(computeConvertRoundScore('converted', 0, 90, 1000)).toBe(75);
  });

  it('never exceeds 150 a round, so the 3-round cap of 450 holds', () => {
    for (const level of CONVERT_LEVELS) expect(computeConvertRoundScore('converted', 0, 90, level)).toBeLessThanOrEqual(150);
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
    for (const type of MINED_TYPES) {
      const count = pool.filter((e) => e.type === type).length;
      expect(count, `expected at least 1 entry for ${type}`).toBeGreaterThan(0);
    }
  });

  it('every archetype has enough entries at or above MIN_START_CP', () => {
    for (const type of MINED_TYPES) {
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

describe('static/convert-it-levels.json (the level positions)', () => {
  const levelsPath = fileURLToPath(new URL('../../../static/convert-it-levels.json', import.meta.url));
  const minedPath = fileURLToPath(new URL('../../../static/convert-it-pool.json', import.meta.url));
  const levels: ConvertPoolEntry[] = JSON.parse(readFileSync(levelsPath, 'utf-8'));
  const mined: ConvertPoolEntry[] = JSON.parse(readFileSync(minedPath, 'utf-8'));
  const all = [...mined, ...levels];

  it('every entry is a known type, on a ladder rung, White to move', () => {
    for (const e of levels) {
      expect(CONVERT_CONFIGS[e.type], e.id).toBeDefined();
      expect(CONVERT_LEVELS as readonly number[]).toContain(e.level);
      expect(e.fen.split(' ')[1], e.id).toBe('w');
      expect(e.timeLimitSecs).toBeGreaterThan(0);
    }
  });

  it('every rung has enough positions across both files', () => {
    for (const level of CONVERT_LEVELS) {
      const count = all.filter((e) => levelOf(e) === level).length;
      expect(count, `positions at ${level}`).toBeGreaterThanOrEqual(30);
    }
  });

  it('ids are unique across both files (the server looks rounds up by id)', () => {
    const ids = all.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('nextRunLevel (gentle first run)', () => {
  it('a first-ever run stays on the bottom rung however the rounds go', () => {
    expect(nextRunLevel(1000, true, true)).toBe(1000);
    expect(nextRunLevel(1000, false, true)).toBe(1000);
    // Two conversions in a row would otherwise reach 1400 by round 3.
    expect(nextRunLevel(nextRunLevel(1000, true, true), true, true)).toBe(1000);
  });

  it('later runs use the normal one-up/one-down ladder', () => {
    expect(nextRunLevel(1000, true, false)).toBe(nextLevel(1000, true));
    expect(nextRunLevel(nextRunLevel(1000, true, false), true, false)).toBe(1400);
    expect(nextRunLevel(1400, false, false)).toBe(1200);
  });

  it('isFirstEverRun only looks at completed runs, not a missing Elo', () => {
    expect(isFirstEverRun(null)).toBe(true);
    expect(isFirstEverRun({ runsPlayed: 0 })).toBe(true);
    expect(isFirstEverRun({ runsPlayed: 1 })).toBe(false);
  });
});

describe('gentle first run is used up only by a finished run', () => {
  it('quitting after round 1 keeps it: runsPlayed counts, runsCompleted does not', () => {
    const st = applyRunCounts({ runsPlayed: 0, runsCompleted: 0 }, true, false);
    expect(st).toEqual({ runsPlayed: 1, runsCompleted: 0 });
    expect(isFirstEverRun(st)).toBe(true);
    expect(isGentleFirstRun(st, 1500)).toBe(true);
  });

  it('round checkpoints then the last round: counted once as played and once as completed', () => {
    const st: { runsPlayed?: number; runsCompleted?: number } = {};
    applyRunCounts(st, true, false); // round 1 checkpoint
    applyRunCounts(st, false, false); // round 2 checkpoint
    applyRunCounts(st, false, true); // round 3 finished
    expect(st).toEqual({ runsPlayed: 1, runsCompleted: 1 });
    expect(isFirstEverRun(st)).toBe(false);
    expect(isGentleFirstRun(st, 1500)).toBe(false);
  });

  it('an abandoned run then a finished one: 2 played, 1 completed', () => {
    const st = applyRunCounts(applyRunCounts({ runsPlayed: 0, runsCompleted: 0 }, true, false), true, true);
    expect(st).toEqual({ runsPlayed: 2, runsCompleted: 1 });
  });

  it('older stats without runsCompleted keep counting their runs as completed', () => {
    expect(completedRuns({ runsPlayed: 3 })).toBe(3);
    expect(applyRunCounts({ runsPlayed: 3 }, true, false)).toEqual({ runsPlayed: 4, runsCompleted: 3 });
    expect(completedRuns(null)).toBe(0);
  });
});
