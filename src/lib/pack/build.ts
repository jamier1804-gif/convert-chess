// Pure pack assembly: given drills from each source, pick the week's fixed
// set and order it. No fetching, no engine — see $lib/pack/assemble.ts for
// where the inputs come from.

import { Chess } from 'chess.js';
import { CATEGORY_LABEL, ENDGAME_CATEGORIES, classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
import type { EndgameSweepCandidate, ReplayableEndgame } from '$lib/import/types';
import { PACK_GAME_SLOTS, PACK_SITE_SLOTS, PACK_SIZE, type PackDiagnosis, type PackDrill, type PackSource, type PackStage, type TrainingPack } from './types';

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
    picked.carryOvers ? `${picked.carryOvers} unresolved ${picked.carryOvers === 1 ? 'position' : 'positions'} from last week` : null,
    picked.gameMistakes ? `${picked.gameMistakes} replayable ${picked.gameMistakes === 1 ? 'mistake' : 'mistakes'} from your games` : null,
    picked.siteMisses ? `${picked.siteMisses} recent practice ${picked.siteMisses === 1 ? 'miss' : 'misses'}` : null,
  ].filter((fact): fact is string => !!fact);
  const reason = facts.length
    ? `${CATEGORY_LABEL[category]} are this week’s focus because we found ${facts.join(', ')}.`
    : picked.candidateEndgames
      ? `${CATEGORY_LABEL[category]} appeared in ${picked.candidateEndgames} recent ${picked.candidateEndgames === 1 ? 'game' : 'games'} you did not win, so this plan tests whether the pattern needs work.`
      : `There is not enough recent evidence for a firm diagnosis yet, so this plan establishes a ${label} baseline.`;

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

/** Game drills from last week that weren't passed come back first. */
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
 * Spread sources through the pack instead of grouping them: each slot goes to
 * the source that is furthest behind its fair share, never the same source
 * twice running while another has drills left.
 */
export function interleave(groups: Record<PackSource, PackDrill[]>): PackDrill[] {
  const sources = (Object.keys(groups) as PackSource[]).filter((s) => groups[s].length);
  const total = sources.reduce((n, s) => n + groups[s].length, 0);
  const used: Record<PackSource, number> = { game: 0, site: 0, focus: 0 };
  const out: PackDrill[] = [];
  let last: PackSource | null = null;
  while (out.length < total) {
    const open = sources.filter((s) => used[s] < groups[s].length);
    const choices = open.length > 1 ? open.filter((s) => s !== last) : open;
    // Behind-ness: how far this source is from where an even spread would put it.
    const pick = choices.reduce((a, b) => {
      const lagA = groups[a].length / total * (out.length + 1) - used[a];
      const lagB = groups[b].length / total * (out.length + 1) - used[b];
      return lagB > lagA ? b : a;
    });
    out.push(groups[pick][used[pick]++]);
    last = pick;
  }
  return out;
}

export interface PackInputs {
  carryOver: PackDrill[];
  games: PackDrill[];
  site: PackDrill[];
  focus: PackDrill[];
}

const KIND_ORDER = ['convert', 'hold', 'solve', 'judge'] as const;

function groupByKind(drills: PackDrill[]): PackDrill[] {
  return [...drills].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
}

function withStage(drills: PackDrill[], stage: PackStage): PackDrill[] {
  return groupByKind(drills).map((drill) => ({ ...drill, meta: { ...drill.meta, stage } }));
}

/**
 * Build a deliberate three-chapter plan instead of a shuffled bag of drills:
 * replay personal evidence, repeat one mechanic to build the pattern, then
 * finish with a short mixed test. Grouping mechanics also keeps consecutive
 * positions inside the same runner, avoiding needless route reloads.
 */
export function assembleDrills({ carryOver, games, site, focus }: PackInputs, size: number = PACK_SIZE): PackDrill[] {
  const taken = new Set<string>();
  const gamePick = uniqueById([...carryOver, ...games], taken, Math.min(PACK_GAME_SLOTS, size));
  const sitePick = uniqueById(site, taken, Math.min(PACK_SITE_SLOTS, size - gamePick.length));
  // Re-select chapters from a clean set; the picks above only enforce source caps.
  taken.clear();
  const replayTarget = Math.ceil(size / 3);
  const patternTarget = Math.ceil((size - replayTarget) / 2);
  const testTarget = size - replayTarget - patternTarget;

  const replay = uniqueById([...gamePick, ...sitePick, ...focus], taken, replayTarget);
  const remainingFocus = focus.filter((d) => !taken.has(d.id));
  const bestKind = KIND_ORDER.reduce((best, kind) => {
    const count = remainingFocus.filter((d) => d.kind === kind).length;
    const bestCount = remainingFocus.filter((d) => d.kind === best).length;
    return count > bestCount ? kind : best;
  }, KIND_ORDER[0]);
  const pattern = uniqueById(
    [...remainingFocus.filter((d) => d.kind === bestKind), ...remainingFocus],
    taken,
    patternTarget,
  );
  const test = uniqueById([...gamePick, ...sitePick, ...focus], taken, testTarget);

  return [
    ...withStage(replay, 'replay'),
    ...withStage(pattern, 'pattern'),
    ...withStage(test, 'test'),
  ];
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
 * expired (a free account's packs all expire when its first week ends — see
 * /api/pack). A new pack now needs Premium.
 */
export function isFreeWeekOver(pack: Pick<TrainingPack, 'expiresAt'> | null, premium: boolean, now: Date = new Date()): boolean {
  return !premium && !!pack && isPackExpired(pack, now);
}

/** "today" / "tomorrow" / "in 5 days" for a future date. */
export function describeWhen(at: string, now: Date = new Date()): string {
  const days = Math.ceil((Date.parse(at) - now.getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}
