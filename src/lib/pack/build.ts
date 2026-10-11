// Pure focus assembly: diagnose the priority category and queue the player's
// own lost endgames as rematches. Fetching and engine work live in client.ts.

import { Chess } from 'chess.js';
import { CATEGORY_LABEL, ENDGAME_CATEGORIES, classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
import type { EndgameSweepCandidate, ReplayableEndgame } from '$lib/import/types';
import { REMATCH_RETRY_HOURS, REMATCH_SLOTS, type PackDiagnosis, type PackDrill, type PackResult, type PointsLedger, type TrainingPack } from './types';

/** Engine drills from games use the same tight cap as /train sessions. */
const GAME_MOVE_CAP = 24;

/** Most common category; ties go to the earlier one in ENDGAME_CATEGORIES. */
export function pickWeakness(categories: readonly EndgameCategory[], fallback: EndgameCategory = 'rook'): EndgameCategory {
  const counts = new Map<EndgameCategory, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  let best: EndgameCategory | null = null;
  for (const c of ENDGAME_CATEGORIES) {
    const n = counts.get(c) ?? 0;
    if (n > 0 && (best === null || n > (counts.get(best) ?? 0))) best = c;
  }
  return best ?? fallback;
}

interface FocusEvidence {
  carryOver: readonly PackDrill[];
  games: readonly PackDrill[];
  site: readonly PackDrill[];
  candidates: readonly EndgameSweepCandidate[];
  fallback?: EndgameCategory;
  now?: Date;
}

interface CategoryEvidence {
  score: number;
  gameMistakes: number;
  siteMisses: number;
  carryOvers: number;
  candidateEndgames: number;
}

function recencyWeight(value: string | null | undefined, now: Date): number {
  if (!value) return 1;
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return 0.9;
  const ageDays = Math.max(0, (now.getTime() - at) / 86_400_000);
  if (ageDays <= 7) return 1.25;
  if (ageDays <= 14) return 1.1;
  if (ageDays <= 30) return 1;
  if (ageDays <= 90) return 0.8;
  return 0.6;
}

/**
 * Choose a focus from direct failure evidence, rather than treating the most
 * frequently encountered ending as the player's "weakest" one.
 *
 * Unresolved carry-overs are strongest, replayable mistakes from real games
 * come next, then recent practice misses. Merely reaching an ending in a game
 * the player did not win is weak supporting context, not a diagnosis by itself.
 */
export function diagnoseFocus({
  carryOver,
  games,
  site,
  candidates,
  fallback = 'rook',
  now = new Date(),
}: FocusEvidence): PackDiagnosis {
  const evidence = new Map<EndgameCategory, CategoryEvidence>();
  for (const category of ENDGAME_CATEGORIES) {
    evidence.set(category, { score: 0, gameMistakes: 0, siteMisses: 0, carryOvers: 0, candidateEndgames: 0 });
  }

  // A carried position can also be rediscovered in the new game scan. Count
  // it once, at the stronger carry-over weight.
  const carriedIds = new Set(carryOver.map((d) => d.id));
  for (const drill of carryOver) {
    const bucket = evidence.get(drill.meta.category)!;
    bucket.carryOvers += 1;
    bucket.score += 5;
  }
  for (const drill of games) {
    if (carriedIds.has(drill.id)) continue;
    const bucket = evidence.get(drill.meta.category)!;
    bucket.gameMistakes += 1;
    bucket.score += 4 * recencyWeight(drill.meta.playedAt, now);
  }
  for (const drill of site) {
    const bucket = evidence.get(drill.meta.category)!;
    bucket.siteMisses += 1;
    bucket.score += 2.5 * recencyWeight(drill.meta.missedAt, now);
  }
  for (const candidate of candidates) {
    const bucket = evidence.get(candidate.category)!;
    bucket.candidateEndgames += 1;
    bucket.score += 0.35 * recencyWeight(candidate.game.playedAt, now);
  }

  const category = ENDGAME_CATEGORIES.reduce((best, current) => {
    const a = evidence.get(best)!;
    const b = evidence.get(current)!;
    if (b.score !== a.score) return b.score > a.score ? current : best;
    const aDirect = a.carryOvers + a.gameMistakes + a.siteMisses;
    const bDirect = b.carryOvers + b.gameMistakes + b.siteMisses;
    return bDirect > aDirect ? current : best;
  }, fallback);
  const picked = evidence.get(category)!;
  const direct = picked.carryOvers + picked.gameMistakes + picked.siteMisses;
  const sources = Number(picked.carryOvers > 0) + Number(picked.gameMistakes > 0) + Number(picked.siteMisses > 0);
  const confidence = direct >= 5 || (direct >= 3 && sources >= 2)
    ? 'high'
    : direct >= 2 || (direct >= 1 && picked.candidateEndgames >= 2)
      ? 'medium'
      : 'low';

  const label = CATEGORY_LABEL[category].toLowerCase();
  const facts = [
    picked.carryOvers ? `still have ${picked.carryOvers} unsolved from your last focus` : null,
    picked.gameMistakes ? `went wrong in ${picked.gameMistakes} of your recent games` : null,
    picked.siteMisses ? `missed ${picked.siteMisses} in practice here lately` : null,
  ].filter((fact): fact is string => !!fact);
  const factList = facts.length > 1 ? `${facts.slice(0, -1).join(', ')} and ${facts[facts.length - 1]}` : facts[0];
  const reason = facts.length
    ? `${CATEGORY_LABEL[category]} are your focus: you ${factList}.`
    : picked.candidateEndgames
      ? `${CATEGORY_LABEL[category]} appeared in ${picked.candidateEndgames} recent ${picked.candidateEndgames === 1 ? 'game' : 'games'} you did not win, so training starts there.`
      : `There is not enough recent evidence for a firm diagnosis yet, so training starts with a ${label} baseline.`;

  return {
    category,
    confidence,
    gameMistakes: picked.gameMistakes,
    siteMisses: picked.siteMisses,
    carryOvers: picked.carryOvers,
    candidateEndgames: picked.candidateEndgames,
    reason,
  };
}

function sanFor(fen: string, uci: string): string | null {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' })?.san ?? null;
  } catch {
    return null;
  }
}

/**
 * A misplayed game endgame as a drill: you were winning → convert it; it was
 * a tablebase draw → hold it. Starts one move earlier so the opponent's real
 * move from the game is played onto the board first.
 */
export function gameDrillFrom(r: ReplayableEndgame): PackDrill | null {
  if (!r.target) return null;
  const opening = r.fenBefore && r.lastMoveUci && sanFor(r.fenBefore, r.lastMoveUci) ? r : null;
  const id = `game:${r.sourceUrl}#${r.ply}`;
  const meta = {
    source: 'game' as const,
    category: r.category ?? classifyEndgame(r.fen),
    gameUrl: r.sourceUrl,
    playedAt: r.playedAt,
    speed: r.speed,
    opponent: r.opponent,
    playedSan: r.blunderSan,
    bestSan: r.bestMoveSan ?? null,
    originalResult: r.originalResult ?? null,
  };
  const base = {
    id,
    fen: r.fen,
    preFen: opening ? r.fenBefore : null,
    openingUci: opening ? r.lastMoveUci : null,
    moveCap: GAME_MOVE_CAP,
    concept: null,
    meta,
  };
  return r.target === 'win' ? { kind: 'convert', ...base } : { kind: 'hold', ...base };
}

/** Unresolved game drills from the previous scan carry extra diagnostic weight. */
export function carryOverDrills(previous: TrainingPack | null): PackDrill[] {
  if (!previous) return [];
  return previous.drills.filter((d) => d.meta.source === 'game' && previous.results[d.id]?.correct !== true);
}

function uniqueById(drills: readonly PackDrill[], taken: Set<string>, limit: number): PackDrill[] {
  const out: PackDrill[] = [];
  for (const d of drills) {
    if (out.length >= limit) break;
    if (taken.has(d.id)) continue;
    taken.add(d.id);
    out.push(d);
  }
  return out;
}

/**
 * The game points a rematch is worth: what the slip actually cost in the real
 * game. A won position that ended in a loss threw away a whole point, one that
 * ended drawn half a point; a held draw that was lost cost half a point.
 * Drills saved before the result was stored count the minimum (half a point).
 */
export function pointsAtStake(drill: Pick<PackDrill, 'kind' | 'meta'>): number {
  const m = drill.meta;
  if (m.source !== 'game') return 0;
  if (m.originalResult == null) return 0.5;
  if (drill.kind === 'convert') return m.originalResult === 'loss' ? 1 : m.originalResult === 'draw' ? 0.5 : 0;
  if (drill.kind === 'hold') return m.originalResult === 'loss' ? 0.5 : 0;
  return 0;
}

function playedTime(drill: PackDrill): number {
  const at = Date.parse(drill.meta.playedAt ?? '');
  return Number.isFinite(at) ? at : 0;
}

/**
 * The rematch queue: unresolved positions from the last focus plus the new
 * scan's, one per position, the most expensive slips first and then the most
 * recent games.
 */
export function selectRematches(carryOver: readonly PackDrill[], games: readonly PackDrill[], limit: number = REMATCH_SLOTS): PackDrill[] {
  const ranked = [...carryOver, ...games]
    .filter((d) => d.meta.source === 'game' && (d.kind === 'convert' || d.kind === 'hold'))
    .sort((a, b) => pointsAtStake(b) - pointsAtStake(a) || playedTime(b) - playedTime(a));
  return uniqueById(ranked, new Set(), limit);
}

export function isRematch(drill: Pick<PackDrill, 'kind' | 'meta'>): boolean {
  return drill.meta.source === 'game' && (drill.kind === 'convert' || drill.kind === 'hold');
}

/**
 * Apply one attempt to a drill's stored result. A rematch can be replayed
 * until it is won back, and stays won once it is; every other drill keeps its
 * first result, so replaying it doesn't change the score.
 */
export function mergeResult(previous: PackResult | undefined, correct: boolean, rematch: boolean, now: Date = new Date()): PackResult {
  if (!rematch) return previous ?? { correct, at: now.toISOString() };
  if (previous?.correct) return previous;
  return { correct, at: now.toISOString(), attempts: (previous?.attempts ?? 0) + 1 };
}

export type RematchStatus =
  | { state: 'open' }
  | { state: 'reclaimed' }
  /** Lost recently; it comes back at `availableAt`. */
  | { state: 'resting'; availableAt: string };

export function rematchStatus(result: PackResult | undefined, now: Date = new Date()): RematchStatus {
  if (!result) return { state: 'open' };
  if (result.correct) return { state: 'reclaimed' };
  const availableAt = Date.parse(result.at) + REMATCH_RETRY_HOURS * 3_600_000;
  if (!Number.isFinite(availableAt) || availableAt <= now.getTime()) return { state: 'open' };
  return { state: 'resting', availableAt: new Date(availableAt).toISOString() };
}

/** A rematch from a game this recent is "fresh": the focus page and the
 * homepage lead with it. */
export const FRESH_HOURS = 48;

/** The newest open rematch from a game in the last FRESH_HOURS, if any. */
export function freshRematch(pack: Pick<TrainingPack, 'drills' | 'results'>, now: Date = new Date()): PackDrill | null {
  const cutoff = now.getTime() - FRESH_HOURS * 3_600_000;
  return pack.drills
    .filter((d) => isRematch(d)
      && rematchStatus(pack.results[d.id], now).state === 'open'
      && !pack.results[d.id]
      && Date.parse(d.meta.playedAt ?? '') >= cutoff)
    .sort((a, b) => Date.parse(b.meta.playedAt!) - Date.parse(a.meta.playedAt!))[0] ?? null;
}

/** Points lost and won back across one focus's rematches. */
export function ledgerFor(pack: Pick<TrainingPack, 'drills' | 'results'>): PointsLedger {
  let lost = 0;
  let reclaimed = 0;
  for (const drill of pack.drills) {
    const points = pointsAtStake(drill);
    lost += points;
    if (pack.results[drill.id]?.correct) reclaimed += points;
  }
  return { lost, reclaimed };
}

/** "9½" — game points are always whole or half. */
export function formatPoints(points: number): string {
  const whole = Math.floor(points);
  const half = points - whole >= 0.5;
  if (!half) return String(whole);
  return whole ? `${whole}½` : '½';
}

export function packProgress(pack: Pick<TrainingPack, 'drills' | 'results'>) {
  const done = pack.drills.filter((d) => pack.results[d.id]).length;
  const correct = pack.drills.filter((d) => pack.results[d.id]?.correct).length;
  return { done, correct, total: pack.drills.length, finished: done >= pack.drills.length };
}

export function isPackExpired(pack: Pick<TrainingPack, 'expiresAt'>, now: Date = new Date()): boolean {
  return Date.parse(pack.expiresAt) <= now.getTime();
}

/**
 * A free account's free week has ended: it has had a pack and that pack has
 * expired (a free account's focus expires after its initial three-day window
 * — see /api/pack). A fresh diagnosis then needs Premium.
 */
export function isFreeRefreshLocked(pack: Pick<TrainingPack, 'expiresAt'> | null, premium: boolean, now: Date = new Date()): boolean {
  return !premium && !!pack && isPackExpired(pack, now);
}

/** "today" / "yesterday" / "5 days ago" for a past date. */
export function describeAgo(at: string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - Date.parse(at)) / 86_400_000);
  if (!Number.isFinite(days) || days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

/** "today" / "tomorrow" / "in 5 days" for a future date. */
export function describeWhen(at: string, now: Date = new Date()): string {
  const days = Math.ceil((Date.parse(at) - now.getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}
