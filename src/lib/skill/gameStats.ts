// Central reader for each mode's stats, kept in localStorage alongside the
// arcade blobs. Powers both the compact profile preview cards (basic tiles) and
// the per-mode detail pages (extra tiles + breakdown bars + the trend graph).

import { browser } from '$app/environment';
import { readModeHistory, type HistoryPoint } from './history';
import { ENDGAME_CONFIGS } from '$lib/endgame/generate';
import { CONVERT_CONFIGS } from '$lib/endgame/convertIt';
import { HOLD_CONFIGS } from '$lib/endgame/holdTheDraw';

export interface StatTile { label: string; value: string; }
export interface BreakdownRow { label: string; correct: number; total: number; }
export interface Breakdown { title: string; rows: BreakdownRow[]; }

export interface GameStatDetail {
  played: boolean;
  metric: 'accuracy' | 'score';   // what the trend graph plots
  tiles: StatTile[];              // basic — shown on the preview card
  extraTiles: StatTile[];         // additional — shown on the detail page
  breakdowns: Breakdown[];        // bar breakdowns — detail page only
  history: HistoryPoint[];
}

function readBlob(key: string): any {
  if (!browser) return null;
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function num(key: string): number {
  if (!browser) return 0;
  const v = parseInt(localStorage.getItem(key) ?? '');
  return Number.isNaN(v) ? 0 : v;
}
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) + '%' : '—');

// Best Endgame Rush score across the three time limits
// (keys: `countdown-best-mixed--<time>`).
function bestCountdown(): number {
  let best = 0;
  if (browser) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('countdown-best-')) {
          const v = parseInt(localStorage.getItem(k) ?? '');
          if (!Number.isNaN(v) && v > best) best = v;
        }
      }
    } catch { /* ignore */ }
  }
  return best;
}

const PATTERN_LABELS: Record<string, string> = {
  fork: 'Forks', hangingPiece: 'Hanging pieces', pin: 'Pins', skewer: 'Skewers',
  discoveredAttack: 'Discovered attacks', trappedPiece: 'Trapped pieces', deflection: 'Deflections',
  attraction: 'Attractions', sacrifice: 'Sacrifices', intermezzo: 'In-between moves',
  overloading: 'Overloading', removeTheDefender: 'Remove the defender', defensiveMove: 'Defensive moves',
  quietMove: 'Quiet moves',
};
const prettyPattern = (t: string) => PATTERN_LABELS[t] ?? t;

// Turns a `{ [type]: { <correctField>: n, total: n } }` blob into breakdown
// rows labeled from a config map, best-accuracy first — same shape as the
// safe-or-blunder pattern/category breakdowns below.
function byTypeBreakdown(
  byType: Record<string, Record<string, number>> | undefined,
  labels: Record<string, { label: string }>,
  correctField: string,
): BreakdownRow[] {
  return Object.entries(byType ?? {})
    .map(([type, v]) => ({ label: labels[type]?.label ?? type, correct: v[correctField] ?? 0, total: v.total ?? 0 }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.correct / b.total - a.correct / a.total);
}

const CATEGORY_LABELS: Record<string, string> = {
  pawn: 'Pawn endings', rook: 'Rook endings', minor: 'Minor-piece endings',
  queen: 'Queen endings', other: 'Other endings',
};
const CATEGORY_ORDER = ['pawn', 'rook', 'minor', 'queen', 'other'];

export function readGameStats(gameKey: string): GameStatDetail {
  const history = readModeHistory(gameKey === 'safe-or-blunder' ? 'safe-or-blunder-five' : gameKey);
  // Every live arcade mode plots a score trend.
  const metric: 'accuracy' | 'score' = 'score';
  const base: GameStatDetail = { played: false, metric, tiles: [], extraTiles: [], breakdowns: [], history };

  if (gameKey === 'safe-or-blunder') {
    const s = readBlob('sob-stats');
    if (!s || !(s.totalPlayed > 0)) return base;
    const patternRows: BreakdownRow[] = Object.entries(s.patternStats ?? {})
      .map(([tag, v]: any) => ({ label: prettyPattern(tag), correct: v.correct, total: v.total }))
      .filter((r) => r.total > 0)
      .sort((a, b) => b.correct / b.total - a.correct / a.total) // best accuracy first
      .slice(0, 8);
    const categoryRows: BreakdownRow[] = CATEGORY_ORDER
      .map((cat) => ({ cat, v: s.categoryStats?.[cat] }))
      .filter((r) => r.v && r.v.total > 0)
      .map((r) => ({ label: CATEGORY_LABELS[r.cat], correct: r.v.correct, total: r.v.total }));
    return {
      ...base, played: true, metric: 'score',
      tiles: [
        // A best is only set by a full run, not the check-up.
        { label: 'Best run', value: num('sob-best-run-five') > 0 ? String(num('sob-best-run-five')) : '—' },
        { label: 'Solve rate', value: pct(s.totalCorrect, s.totalPlayed) },
        { label: 'Best streak', value: String(s.bestStreak ?? 0) },
      ],
      extraTiles: [
        { label: 'Calls made', value: String(s.totalPlayed) },
        { label: 'Fully solved', value: String(s.totalCorrect) },
      ],
      breakdowns: [
        { title: 'Solve rate by call type', rows: [
          { label: 'Safe moves', correct: s.safeCorrect ?? 0, total: s.safeTotal ?? 0 },
          { label: 'Blunders refuted', correct: s.blunderCorrect ?? 0, total: s.blunderTotal ?? 0 },
        ] },
        ...(categoryRows.length ? [{ title: 'Solve rate by endgame type', rows: categoryRows }] : []),
        ...(patternRows.length ? [{ title: 'Solve rate by pattern', rows: patternRows }] : []),
      ],
    };
  }

  if (gameKey === 'countdown') {
    const best = bestCountdown();
    const s = readBlob('countdown-stats');
    if (best <= 0 && !(s?.runsPlayed > 0)) return base;
    return {
      ...base, played: true, metric: 'score',
      tiles: [
        { label: 'Best score', value: String(Math.max(best, s?.bestScore ?? 0)) },
        { label: 'Runs played', value: String(s?.runsPlayed ?? 0) },
      ],
      extraTiles: s ? [
        { label: 'Accuracy', value: pct(s.totalCorrect ?? 0, s.totalAttempts ?? 0) },
        { label: 'Best streak', value: String(s.bestStreakEver ?? 0) },
      ] : [],
      breakdowns: [],
    };
  }

  if (gameKey === 'mate-rush') {
    const s = readBlob('mate-rush-stats');
    if (!s || !((s.runsPlayed ?? 0) > 0)) return base;
    const rows = byTypeBreakdown(s.byType, ENDGAME_CONFIGS, 'mated');
    return {
      ...base, played: true, metric: 'score',
      tiles: [
        { label: 'Best run', value: String(s.bestScore ?? 0) },
        { label: 'Runs played', value: String(s.runsPlayed ?? 0) },
      ],
      extraTiles: [
        { label: 'Rounds played', value: String(s.roundsPlayed ?? 0) },
        { label: 'Mate rate', value: pct(s.matedCount ?? 0, s.roundsPlayed ?? 0) },
      ],
      breakdowns: rows.length ? [{ title: 'Mate rate by endgame', rows }] : [],
    };
  }

  if (gameKey === 'convert-it') {
    const s = readBlob('convert-it-stats');
    if (!s || !((s.runsPlayed ?? 0) > 0)) return base;
    const rows = byTypeBreakdown(s.byType, CONVERT_CONFIGS, 'converted');
    return {
      ...base, played: true, metric: 'score',
      tiles: [
        { label: 'Best run', value: String(s.bestScore ?? 0) },
        { label: 'Runs played', value: String(s.runsPlayed ?? 0) },
      ],
      extraTiles: [
        { label: 'Rounds played', value: String(s.roundsPlayed ?? 0) },
        { label: 'Conversion rate', value: pct(s.convertedCount ?? 0, s.roundsPlayed ?? 0) },
      ],
      breakdowns: rows.length ? [{ title: 'Conversion rate by position', rows }] : [],
    };
  }

  if (gameKey === 'hold-the-draw') {
    const s = readBlob('hold-the-draw-stats');
    if (!s || !((s.runsPlayed ?? 0) > 0)) return base;
    const rows = byTypeBreakdown(s.byType, HOLD_CONFIGS, 'held');
    return {
      ...base, played: true, metric: 'score',
      tiles: [
        { label: 'Best run', value: String(s.bestScore ?? 0) },
        { label: 'Runs played', value: String(s.runsPlayed ?? 0) },
      ],
      extraTiles: [
        { label: 'Hold rate', value: pct(s.heldCount ?? 0, s.roundsPlayed ?? 0) },
        { label: 'Inaccuracies leaked', value: String(s.totalInaccuracies ?? 0) },
      ],
      breakdowns: rows.length ? [{ title: 'Hold rate by archetype', rows }] : [],
    };
  }

  return base;
}
