// Playing the weekly pack inside the real modes.
//
// Each pack drill opens on its home mode's own page (?pack=current&drill=id),
// so a Convert It drill in the pack looks and plays exactly like a Convert It
// round, analysis board included. Only Endgame Puzzle Rush drills stay on
// /train: the mode itself is a timed rush, which has no one-drill form.

import { CATEGORY_LABEL } from '$lib/endgame/categories';
import { preloadCode } from '$app/navigation';
import type { DrillKind } from '$lib/training/drills';
import { fetchCurrentPack, recordPackResult } from './client';
import { describeAgo, isRematch, mergeResult, rematchStatus } from './build';
import type { PackDrill, TrainingPack } from './types';

const DRILL_ROUTE: Record<DrillKind, string> = {
  judge: '/safe-or-blunder',
  convert: '/convert-it',
  hold: '/hold-the-draw',
  solve: '/train',
};

/** Where to play one pack drill. */
export function packDrillHref(drill: Pick<PackDrill, 'kind' | 'id'>): string {
  return `${DRILL_ROUTE[drill.kind]}?pack=current&drill=${encodeURIComponent(drill.id)}`;
}

/** The next playable drill in pack order: an open rematch, or (in packs
 * saved before rematches) a drill without a result yet. */
export function nextPackDrill(pack: Pick<TrainingPack, 'drills' | 'results'>, now: Date = new Date()): PackDrill | null {
  return pack.drills.find((d) => isRematch(d)
    ? rematchStatus(pack.results[d.id], now).state === 'open'
    : !pack.results[d.id]) ?? null;
}

/** Where "continue" goes: the next open drill, or back to the focus page. */
export function nextPackHref(pack: Pick<TrainingPack, 'drills' | 'results'>): string {
  const next = nextPackDrill(pack);
  return next ? packDrillHref(next) : '/pack';
}

/** A short warm-up on /train in the rematch's ending, which then opens the rematch. */
export function rematchWarmupHref(drill: Pick<PackDrill, 'kind' | 'id' | 'meta'>): string {
  return `/train?category=${encodeURIComponent(drill.meta.category)}&warmup=${encodeURIComponent(packDrillHref(drill))}`;
}

const WARMUP_TARGET = /^\/(convert-it|hold-the-draw)\?pack=current&drill=[^&]+$/;

/** Where a warm-up session hands over to: only ever a rematch page. */
export function warmupTargetFrom(url: URL): string | null {
  const target = url.searchParams.get('warmup');
  return target && WARMUP_TARGET.test(target) ? target : null;
}

/** The drill id a mode page was opened with, when it's playing a pack drill. */
export function packDrillIdFrom(url: URL): string | null {
  return url.searchParams.get('pack') === 'current' ? url.searchParams.get('drill') : null;
}

export interface LoadedPackDrill {
  pack: TrainingPack;
  drill: PackDrill;
  /** 1-based position in the pack. */
  number: number;
}

export async function loadPackDrill(drillId: string): Promise<LoadedPackDrill | null> {
  let pack: TrainingPack | null = null;
  try {
    pack = await fetchCurrentPack();
  } catch {
    return null;
  }
  if (!pack) return null;
  const index = pack.drills.findIndex((d) => d.id === drillId);
  return index < 0 ? null : { pack, drill: pack.drills[index], number: index + 1 };
}

/**
 * Save a drill's result and return the pack with it applied locally, so the
 * caller can work out the next drill without waiting for the server. See
 * mergeResult for how repeat attempts count.
 */
export function savePackDrillResult(pack: TrainingPack, drillId: string, correct: boolean): TrainingPack {
  const drill = pack.drills.find((d) => d.id === drillId);
  const previous = pack.results[drillId];
  const merged = mergeResult(previous, correct, !!drill && isRematch(drill));
  if (merged === previous) return pack;
  void recordPackResult(pack.id, drillId, correct);
  const updated = { ...pack, results: { ...pack.results, [drillId]: merged } };
  const next = nextPackDrill(updated);
  if (next) void preloadCode(DRILL_ROUTE[next.kind]);
  return updated;
}

/** One line on where a drill came from, for the mode page's panel. */
export function packDrillSource(drill: PackDrill): { text: string; gameUrl: string | null } {
  const m = drill.meta;
  if (m.source === 'game') {
    const speed = m.speed ? `${m.speed} ` : '';
    const when = m.playedAt ? `, ${describeAgo(m.playedAt)}` : '';
    return { text: `Your ${speed}game${m.opponent ? ` vs ${m.opponent}` : ''}${when}.`, gameUrl: m.gameUrl ?? null };
  }
  if (m.source === 'site') return { text: `You missed this in ${m.mode ?? 'a training mode'}.`, gameUrl: null };
  return { text: `${CATEGORY_LABEL[m.category]}, your current focus.`, gameUrl: null };
}

/** Short chapter label kept visible while playing so the sequence feels like
 * a deliberate plan rather than an unrelated stream of modes. */
export function packDrillChapter(drill: PackDrill): string {
  if (isRematch(drill)) return 'Rematch';
  if (drill.meta.stage === 'replay') return 'Replay your mistakes';
  if (drill.meta.stage === 'pattern') return `${CATEGORY_LABEL[drill.meta.category]} pattern reps`;
  if (drill.meta.stage === 'test') return 'Final test';
  return 'Your focus';
}

/** "In your game you played Rd1, and Kf2 kept it." — for a game drill's result. */
export function packGameMoveNote(drill: PackDrill): string | null {
  const m = drill.meta;
  if (m.source !== 'game' || !m.playedSan) return null;
  const kept = m.bestSan && m.bestSan !== m.playedSan ? `, and ${m.bestSan} kept it` : '';
  return `In your game you played ${m.playedSan}${kept}.`;
}
