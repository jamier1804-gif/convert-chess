// Central reader for each mode's stats, kept in localStorage alongside the
// arcade blobs. Powers both the compact profile preview cards (basic tiles) and
// the per-mode detail pages (extra tiles + breakdown bars + the trend graph).

import { browser } from '$app/environment';
import { readModeHistory, type HistoryPoint } from './history';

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

const CATEGORY_LABELS: Record<string, string> = {
  pawn: 'Pawn endings', rook: 'Rook endings', minor: 'Minor-piece endings',
  queen: 'Queen endings', other: 'Other endings',
};
const CATEGORY_ORDER = ['pawn', 'rook', 'minor', 'queen', 'other'];

export function readGameStats(gameKey: string): GameStatDetail {
  const history = readModeHistory(gameKey);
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
        { label: 'Best run', value: String(num('sob-best-run')) },
        { label: 'Accuracy', value: pct(s.totalCorrect, s.totalPlayed) },
        { label: 'Best streak', value: String(s.bestStreak ?? 0) },
      ],
      extraTiles: [
        { label: 'Calls made', value: String(s.totalPlayed) },
        { label: 'Correct', value: String(s.totalCorrect) },
      ],
      breakdowns: [
        { title: 'Accuracy by call type', rows: [
          { label: 'Safe moves', correct: s.safeCorrect ?? 0, total: s.safeTotal ?? 0 },
          { label: 'Blunders', correct: s.blunderCorrect ?? 0, total: s.blunderTotal ?? 0 },
        ] },
        ...(categoryRows.length ? [{ title: 'Accuracy by endgame type', rows: categoryRows }] : []),
        ...(patternRows.length ? [{ title: 'Accuracy by pattern', rows: patternRows }] : []),
      ],
    };
  }

  if (gameKey === 'countdown') {
    const best = bestCountdown();
    if (best <= 0) return base;
    return {
      ...base, played: true, metric: 'score',
      tiles: [{ label: 'Best score', value: String(best) }],
      extraTiles: [],
      breakdowns: [],
    };
  }

  // Mate Rush / Convert It both write the same { runsPlayed, bestScore } shape.
  if (gameKey === 'mate-rush' || gameKey === 'convert-it') {
    const s = readBlob(`${gameKey}-stats`);
    if (!s || !((s.runsPlayed ?? 0) > 0)) return base;
    return {
      ...base, played: true, metric: 'score',
      tiles: [
        { label: 'Best run', value: String(s.bestScore ?? 0) },
        { label: 'Runs played', value: String(s.runsPlayed ?? 0) },
      ],
      extraTiles: [],
      breakdowns: [],
    };
  }

  return base;
}
