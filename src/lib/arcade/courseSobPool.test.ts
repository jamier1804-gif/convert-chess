import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { buildRefutationLine } from './sobScoring';
import { buildReplaySequence } from './sobReplay';

// static/pools/course-sob-pool.json is built from the tablebase by
// scripts/build-course-sob-pool.mjs. This replays every drill the way the
// Safe or Blunder page does, so a bad rebuild fails here and not in a run.
interface Drill {
  id: number; theme: string; fen: string; proposed_move_uci: string; proposed_move_san: string;
  is_safe: boolean; refutation_move_uci: string | null; refutation_move_san: string | null;
  continuation_moves_uci: string | null; difficulty: number;
}
const pool = JSON.parse(readFileSync('static/pools/course-sob-pool.json', 'utf8')) as Drill[];

describe('course Safe or Blunder pool', () => {
  it('has unique ids and both kinds of drill for every theme', () => {
    expect(new Set(pool.map((d) => d.id)).size).toBe(pool.length);
    const themes = new Set(pool.map((d) => d.theme));
    expect(themes.size).toBeGreaterThan(10);
    for (const theme of themes) {
      const drills = pool.filter((d) => d.theme === theme);
      expect(drills.some((d) => d.is_safe), theme).toBe(true);
      expect(drills.some((d) => !d.is_safe), theme).toBe(true);
    }
  });

  it('plays every proposed move legally with the stored notation', () => {
    for (const d of pool) {
      const chess = new Chess(d.fen);
      const move = chess.move({ from: d.proposed_move_uci.slice(0, 2), to: d.proposed_move_uci.slice(2, 4), promotion: d.proposed_move_uci[4] });
      expect(move.san, String(d.id)).toBe(d.proposed_move_san);
      expect(d.difficulty).toBeGreaterThanOrEqual(1150);
      expect(d.difficulty).toBeLessThanOrEqual(2200);
    }
  });

  it('gives every blunder a legal punishing line that starts with its stored refutation', () => {
    for (const d of pool.filter((row) => !row.is_safe)) {
      const line = buildRefutationLine(d);
      expect(line?.length, String(d.id)).toBeGreaterThan(0);
      expect(line![0].uci, String(d.id)).toBe(d.refutation_move_uci);
      expect(line![0].san, String(d.id)).toBe(d.refutation_move_san);
      expect(line![line!.length - 1].isUser, String(d.id)).toBe(true);
      // The review replay reaches the end of the stored line too.
      const replay = buildReplaySequence(d);
      expect(replay.moves.length, String(d.id)).toBe(1 + JSON.parse(d.continuation_moves_uci!).length);
    }
  });

  it('gives safe drills no refutation', () => {
    for (const d of pool.filter((row) => row.is_safe)) {
      expect(d.refutation_move_uci).toBeNull();
      expect(d.continuation_moves_uci).toBeNull();
    }
  });
});
