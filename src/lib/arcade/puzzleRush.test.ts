import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { LADDER_LEVELS, rushRatingBand } from '$lib/arcade/ladder';
import {
  TACTIC_POOL_FILES,
  combineRushPools,
  dealMixedRush,
  rushDrillsForLevel,
  rushKey,
  type RushDrill,
} from '$lib/arcade/puzzleRush';
import { combinedCountdownPool } from '$lib/server/arcade/countdownPool';
import type { TacticsPuzzle } from '$lib/tactics/pick';
import type { Drill } from '$lib/types';

const root = process.cwd();

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(resolve(root, path), 'utf8')) as T;
}

const endgame = readJson<(Drill & { rating: number; themes?: string[] })[]>('static/endgame-rush-pool.json');
const tacticFiles = TACTIC_POOL_FILES.map((file) => readJson<{ puzzles: TacticsPuzzle[] }>(`static/pools/tactics/${file}`));
const tacticRows = tacticFiles.flatMap((file) => file.puzzles);
const combined = combineRushPools(endgame, tacticRows);

function replay(drill: RushDrill) {
  const chess = new Chess(drill.fen);
  for (const step of drill.steps) {
    const played = chess.move(step.move);
    expect(played, `${drill.id} ${step.move}`).toBeTruthy();
  }
  expect(drill.steps.length).toBeGreaterThanOrEqual(2);
  expect(drill.steps[0]?.auto).toBe(true);
  expect(drill.steps.some((step) => !step.auto)).toBe(true);
}

describe('Puzzle Rush pool', () => {
  it('reads every tactics file on disk and no file that is not there', () => {
    expect([...TACTIC_POOL_FILES].sort()).toEqual(readdirSync(resolve(root, 'static/pools/tactics')).sort());
  });

  it('keeps both sources, drops the two shared ids, and repeats nothing', () => {
    const endgameKeys = new Set(endgame.map((drill) => rushKey(drill.id)));
    const tacticKeys = new Set(tacticRows.map((puzzle) => rushKey(puzzle.id)));
    const shared = [...endgameKeys].filter((key) => tacticKeys.has(key)).sort();
    expect(shared).toEqual(['4KysQ', 'EZJ71']);
    expect(combined.filter((drill) => drill.source === 'endgame')).toHaveLength(endgame.length);
    expect(combined.filter((drill) => drill.source === 'tactics')).toHaveLength(tacticKeys.size - shared.length);
    expect(new Set(combined.map((drill) => rushKey(drill.id))).size).toBe(combined.length);
    expect(combined.find((drill) => rushKey(drill.id) === '4KysQ')?.source).toBe('endgame');
    expect(combined.find((drill) => rushKey(drill.id) === 'EZJ71')?.source).toBe('endgame');
  });

  it('plays every line from its FEN', () => {
    for (const drill of combined) replay(drill);
  });

  it('does not copy a tactics explanation onto the drill', () => {
    const byId = new Map(combined.map((drill) => [rushKey(drill.id), drill]));
    const checked = tacticRows.filter((puzzle) => puzzle.note.length > 40 && byId.get(rushKey(puzzle.id))?.source === 'tactics');
    expect(checked.length).toBeGreaterThan(100);
    for (const puzzle of checked) {
      const drill = byId.get(rushKey(puzzle.id))!;
      expect(drill.failMessage).toBe('Not the winning move — try again.');
      expect(drill.steps.every((step) => !step.text)).toBe(true);
      expect(`${drill.failMessage} ${drill.name}`.includes(puzzle.note)).toBe(false);
    }
  });

  it('deals a ladder band easiest-first and alternates the two sources', () => {
    for (const level of LADDER_LEVELS) {
      const band = rushRatingBand(level);
      const selected = rushDrillsForLevel(combined, level);
      const dealt = dealMixedRush(selected);
      const inBand = selected.every((drill) => drill.rating >= band.min && drill.rating < band.max);
      if (selected.length >= 40 && selected.length < combined.length) expect(inBand).toBe(true);
      const endgameRatings = dealt.filter((drill) => drill.source === 'endgame').map((drill) => drill.rating);
      const tacticRatings = dealt.filter((drill) => drill.source === 'tactics').map((drill) => drill.rating);
      expect(endgameRatings).toEqual([...endgameRatings].sort((a, b) => a - b));
      expect(tacticRatings).toEqual([...tacticRatings].sort((a, b) => a - b));
      const both = endgameRatings.length > 0 && tacticRatings.length > 0;
      if (!both) continue;
      const prefix = Math.min(endgameRatings.length, tacticRatings.length, 8);
      const sources = dealt.slice(0, prefix * 2).map((drill) => drill.source);
      expect(sources.filter((source) => source === 'endgame').length).toBe(prefix);
      expect(sources.filter((source) => source === 'tactics').length).toBe(prefix);
      expect(new Set(sources).size).toBe(2);
    }
  });

  it('is the pool the server re-scores', () => {
    expect(combinedCountdownPool.map((drill) => drill.id).sort()).toEqual(combined.map((drill) => drill.id).sort());
  });
});
