// Pure pack assembly: given drills from each source, pick the week's fixed
// set and order it. No fetching, no engine — see $lib/pack/assemble.ts for
// where the inputs come from.

import { Chess } from 'chess.js';
import { ENDGAME_CATEGORIES, classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
import type { ReplayableEndgame } from '$lib/import/types';
import { PACK_GAME_SLOTS, PACK_SITE_SLOTS, PACK_SIZE, type PackDrill, type PackSource, type TrainingPack } from './types';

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

/**
 * The week's drills: up to 10 game, up to 5 site, focus drills to fill
 * `size` (20 for Premium). A smaller free pack fills from games first.
 */
export function assembleDrills({ carryOver, games, site, focus }: PackInputs, size: number = PACK_SIZE): PackDrill[] {
  const taken = new Set<string>();
  const gamePick = uniqueById([...carryOver, ...games], taken, Math.min(PACK_GAME_SLOTS, size));
  const sitePick = uniqueById(site, taken, Math.min(PACK_SITE_SLOTS, size - gamePick.length));
  const focusPick = uniqueById(focus, taken, size - gamePick.length - sitePick.length);
  return interleave({ game: gamePick, site: sitePick, focus: focusPick });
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
