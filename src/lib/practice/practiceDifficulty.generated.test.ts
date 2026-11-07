import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { orderAfterResults } from './adaptivePractice';
import { MASTERY_SETS } from '../journey/masterySets';
import { BANDS, UNSCORED_BAND } from './difficultyScore';
import { masteryDifficulty } from './practiceDifficulty';

const data = JSON.parse(readFileSync('src/lib/practice/data/practice-difficulty.json', 'utf8'));
const index = JSON.parse(readFileSync('src/lib/practice/data/practice-difficulty-index.json', 'utf8'));

describe('stored practice difficulty', () => {
  it('records provenance and does not pretend the search score is DTZ or DTM', () => {
    expect(data.version).toBe(1);
    expect(data.engine).toBe('Stockfish 16');
    expect(data.depth).toBe(12);
    expect(data.syzygy).toBe(false);
    expect(data.dtz).toBeNull();
    expect(data.dtm).toBeNull();
    expect(data.records.every((row: { dtz: null; dtm: null }) => row.dtz === null && row.dtm === null)).toBe(true);
  });

  it('covers every Convert It and Safe or Blunder position and every mastery fen on disk', () => {
    expect(data.coverage.convertIt).toEqual({ wanted: 670, scored: 670 });
    expect(data.coverage.safeOrBlunder).toEqual({ wanted: 1340, scored: 1340 });
    expect(data.coverage.mastery.scored).toBe(416);
    expect(data.coverage.mastery.missingFens).toEqual(MASTERY_SETS.lucena);
    expect(data.coverage.failed).toEqual([]);
    expect(data.records.every((row: { searchTruncated: boolean }) => row.searchTruncated === false)).toBe(true);
  });

  it('gives every scored theme more than one band, and easier bands have lower raw scores', () => {
    const themes = new Map<string, { band: number; raw: number }[]>();
    for (const row of data.records) {
      const key = `${row.mode}:${row.theme}`;
      const list = themes.get(key) ?? [];
      list.push({ band: row.band, raw: row.raw });
      themes.set(key, list);
    }
    for (const [key, rows] of themes) {
      if (rows.length < 5) continue;
      const bands = new Set(rows.map((row) => row.band));
      expect(bands.size, key).toBeGreaterThan(1);
      const mean = (band: number) => {
        const group = rows.filter((row) => row.band === band);
        return group.reduce((sum, row) => sum + row.raw, 0) / group.length;
      };
      const lowest = Math.min(...bands);
      const highest = Math.max(...bands);
      expect(mean(lowest), key).toBeLessThanOrEqual(mean(highest));
      expect(highest).toBeLessThan(BANDS);
    }
  });

  it('the index matches the full records, and unscored Lucena stays off the measured scale', () => {
    expect(Object.keys(index.modes['convert-it'])).toHaveLength(670);
    expect(Object.keys(index.modes['safe-or-blunder'])).toHaveLength(1340);
    expect(Object.keys(index.modes.mastery)).toHaveLength(416);
    for (const row of data.records) {
      expect(index.modes[row.mode][row.id]).toBe(row.band);
    }
    expect(masteryDifficulty('mastery-lucena-01')).toBe(UNSCORED_BAND);
  });

  it('a measured theme actually steps up after three corrects and back after two misses', () => {
    const rows = data.records.filter((row: { mode: string; theme: string }) => row.mode === 'convert-it' && row.theme === 'queen-mate');
    const band0 = rows.filter((row: { band: number }) => row.band === 0).map((row: { id: string }) => row.id);
    const harder = rows.filter((row: { band: number }) => row.band > 0).map((row: { id: string; band: number }) => row);
    expect(band0.length).toBeGreaterThanOrEqual(4);
    const items = rows.map((row: { id: string; band: number }) => ({ id: row.id, difficulty: row.band }));
    const opening = orderAfterResults(items, [], true);
    expect(band0).toContain(opening[0]);
    expect(band0).toContain(opening[1]);
    expect(band0).toContain(opening[2]);
    const stepped = orderAfterResults(items, opening.slice(0, 3).map((id) => ({ id, correct: true })), true);
    expect(harder.map((row: { id: string }) => row.id)).toContain(stepped[0]);
    const missed = orderAfterResults(items, [
      ...opening.slice(0, 3).map((id) => ({ id, correct: true })),
      { id: stepped[0], correct: false },
      { id: stepped[1], correct: false },
    ], true);
    expect(band0).toContain(missed[0]);
    expect(missed[0]).not.toBe(stepped[0]);
  });
});
