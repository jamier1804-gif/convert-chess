// The themed drill stream behind /train.
//
// One weakness category in, an endless shuffled sequence of drills out — each
// one lifted from a different mode's pool but filtered to that category, so a
// "rook endings" session is judge → solve → convert → hold → judge … forever,
// all rook endings.
//
// Every drill keeps its home mode's mechanic. What changes is that they're
// interleaved, category-locked, and graded pass/fail against one shared
// mastery bar (see mastery.ts) instead of each mode's own scoring.

import { classifyEndgame, ENDGAME_CATEGORIES, type EndgameCategory } from '$lib/endgame/categories';
import { CONVERT_TYPES_BY_CATEGORY, type ConvertType } from '$lib/endgame/convertIt';
import { HOLD_TYPES_BY_CATEGORY, type HoldType } from '$lib/endgame/holdTheDraw';
import {
  CONVERT_CONCEPT,
  HOLD_CONCEPT,
  conceptFromPuzzle,
  type EndgameConcept,
} from '$lib/endgame/concepts';

export type DrillKind = 'judge' | 'solve' | 'convert' | 'hold';

/** Judge — "is this move safe or a blunder?" (Safe or Blunder). */
export interface JudgeDrill {
  kind: 'judge';
  id: string;
  fen: string;
  /** The move being judged. */
  uci: string;
  san: string;
  isSafe: boolean;
  /** How the opponent punishes it — only present when it's a blunder. */
  refutationUci: string | null;
  explanation: string;
}

/** Solve — play the winning line (Endgame Rush). */
export interface SolveDrill {
  kind: 'solve';
  id: string;
  fen: string;
  /** Alternating scripted moves; `auto` ones are played for you. */
  steps: { move: string; auto?: boolean }[];
  orientation: 'white' | 'black';
  concept?: EndgameConcept | null;
}

/** Convert — you're winning, beat the engine (Finish It). */
export interface ConvertDrill {
  kind: 'convert';
  id: string;
  fen: string;
  /** Position one ply earlier — the opponent's move is played from here on
   *  entry, so the drill opens with them having just moved (same as the mode). */
  preFen: string | null;
  moveCap: number;
  concept?: EndgameConcept | null;
}

/** Hold — the position is a draw, defend it (Hold the Draw). */
export interface HoldDrill {
  kind: 'hold';
  id: string;
  fen: string;
  /** As ConvertDrill.preFen — the winning side moves first. */
  preFen: string | null;
  moveCap: number;
  concept?: EndgameConcept | null;
}

export type Drill = JudgeDrill | SolveDrill | ConvertDrill | HoldDrill;

export const KIND_LABEL: Record<DrillKind, string> = {
  judge: 'Judge it',
  solve: 'Solve it',
  convert: 'Convert it',
  hold: 'Hold it',
};

export const KIND_PROMPT: Record<DrillKind, string> = {
  judge: 'Safe move, or blunder?',
  solve: 'Find the winning move.',
  convert: "You're winning. Convert it.",
  hold: "This is a draw. Hold it.",
};

/** Engine drills are capped much tighter here than in their home mode — a
 *  40-move grind kills the quick-fire rhythm an endless session needs. */
const SESSION_MOVE_CAP = 24;

function shuffle<T>(a: T[]): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── Pool loading ────────────────────────────────────────────────────────────

export interface DrillPools {
  judge: JudgeDrill[];
  solve: SolveDrill[];
  convert: ConvertDrill[];
  hold: HoldDrill[];
}

async function loadJudge(category: EndgameCategory): Promise<JudgeDrill[]> {
  try {
    const { supabase } = await import('$lib/supabase');
    // Random window into the category's rows so repeat sessions differ.
    const { count } = await supabase
      .from('safe_or_blunder_drills')
      .select('*', { count: 'exact', head: true })
      .eq('endgame_category', category);
    const total = count ?? 0;
    if (!total) return [];
    const take = 40;
    const offset = Math.floor(Math.random() * Math.max(1, total - take));
    const { data } = await supabase
      .from('safe_or_blunder_drills')
      .select('id, fen, proposed_move_uci, proposed_move_san, is_safe, refutation_move_uci, explanation')
      .eq('endgame_category', category)
      .range(offset, offset + take - 1);
    return (data ?? []).map((r: any): JudgeDrill => ({
      kind: 'judge',
      id: `judge-${r.id}`,
      fen: r.fen,
      uci: r.proposed_move_uci,
      san: r.proposed_move_san,
      isSafe: !!r.is_safe,
      refutationUci: r.refutation_move_uci ?? null,
      explanation: r.explanation ?? '',
    }));
  } catch {
    return [];
  }
}

async function loadSolve(category: EndgameCategory): Promise<SolveDrill[]> {
  try {
    const res = await fetch('/endgame-rush-pool.json');
    if (!res.ok) return [];
    const pool = (await res.json()) as any[];
    return pool
      .filter((d) => classifyEndgame(d.fen, d.themes ?? []) === category)
      .map((d): SolveDrill => ({
        kind: 'solve',
        id: `solve-${d.id}`,
        fen: d.fen,
        steps: d.steps ?? [],
        orientation: d.orientation === 'black' ? 'black' : 'white',
        concept: conceptFromPuzzle(d.themes ?? []),
      }))
      .filter((d) => d.steps.length > 0);
  } catch {
    return [];
  }
}

/**
 * Pawn and minor-piece conversions live in their own pool. Finish It's brief
 * requires every position to give the defender a real piece to fight with —
 * "never a bare-piece walkover" — so a K+P vs K conversion can't go in its
 * pool without breaking that promise. For a pawn-endings session, though,
 * converting the extra pawn IS the skill, so those entries are mined
 * separately (scripts/generate-convert-extra-pool.mjs) and read only here.
 */
const EXTRA_CONVERT_TYPES: Partial<Record<EndgameCategory, string[]>> = {
  pawn: ['pawn-ending-conversion'],
  minor: ['minor-ending-conversion'],
};

const toConvertDrill = (e: any): ConvertDrill => ({
  kind: 'convert',
  id: `convert-${e.id}`,
  fen: e.fen,
  preFen: e.preFen ?? null,
  moveCap: Math.min(SESSION_MOVE_CAP, e.moveCap ?? SESSION_MOVE_CAP),
  concept: CONVERT_CONCEPT[e.type as ConvertType] ?? null,
});

async function loadJson(url: string): Promise<any[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const v = await res.json();
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

async function loadConvert(category: EndgameCategory): Promise<ConvertDrill[]> {
  const types = (CONVERT_TYPES_BY_CATEGORY[category] ?? []) as ConvertType[];
  const extraTypes = EXTRA_CONVERT_TYPES[category] ?? [];
  const [main, extra] = await Promise.all([
    types.length ? loadJson('/convert-it-pool.json') : Promise.resolve([]),
    extraTypes.length ? loadJson('/pools/convert-extra-pool.json') : Promise.resolve([]),
  ]);
  return [
    ...main.filter((e) => types.includes(e.type)),
    ...extra.filter((e) => extraTypes.includes(e.type)),
  ].map(toConvertDrill);
}

/** Archetypes that appear in some category's list — anything NOT here is
 *  material-agnostic and gets placed by the board instead (see loadHold). */
const MAPPED_HOLD_TYPES = new Set<string>(
  Object.values(HOLD_TYPES_BY_CATEGORY).flat() as string[],
);

async function loadHold(category: EndgameCategory): Promise<HoldDrill[]> {
  const types = (HOLD_TYPES_BY_CATEGORY[category] ?? []) as HoldType[];
  try {
    const res = await fetch('/pools/hold-the-draw-pool.json');
    if (!res.ok) return [];
    const pool = (await res.json()) as any[];
    return pool
      .filter((e) => {
        if (types.includes(e.archetype)) return true;
        // `stalemate_resource` is defined by the RESOURCE, not the material, so
        // it belongs to no category list — 34 of 125 pool entries were
        // unreachable from any session until this fallback. Place those by what
        // is actually on the board.
        if (MAPPED_HOLD_TYPES.has(e.archetype)) return false;
        return classifyEndgame(e.fen) === category;
      })
      .map((e): HoldDrill => ({
        kind: 'hold',
        id: `hold-${e.id}`,
        fen: e.fen,
        preFen: e.preFen ?? null,
        moveCap: Math.min(SESSION_MOVE_CAP, e.moveCap ?? SESSION_MOVE_CAP),
        concept: HOLD_CONCEPT[e.archetype as HoldType] ?? null,
      }));
  } catch {
    return [];
  }
}

/** Load every drill kind available for this category, in parallel. */
export async function loadPools(category: EndgameCategory): Promise<DrillPools> {
  const [judge, solve, convert, hold] = await Promise.all([
    loadJudge(category),
    loadSolve(category),
    loadConvert(category),
    loadHold(category),
  ]);
  return { judge, solve, convert, hold };
}

/**
 * Pools for a spaced-repetition review session: every drill whose concept
 * is in the target set, regardless of endgame category. Judge drills
 * (Safe-or-Blunder) aren't concept-tagged in the DB today, so they're
 * excluded here rather than included un-filtered.
 *
 * Mirror-safe concepts (see MIRROR_SAFE_CONCEPTS) get colour-swapped on
 * about half their reps, so a resurfaced position looks different from the
 * one you missed rather than being pixel-identical.
 */
export async function loadPoolsForConcepts(concepts: EndgameConcept[]): Promise<DrillPools> {
  const { MIRROR_SAFE_CONCEPTS } = await import('$lib/endgame/concepts');
  const { mirrorFen } = await import('$lib/chess/mirrorFen');
  const target = new Set(concepts);
  const perCategory = await Promise.all(ENDGAME_CATEGORIES.map((c) => loadPools(c)));

  const maybeMirror = <T extends { fen: string; preFen?: string | null; concept?: EndgameConcept | null }>(
    d: T,
  ): T => {
    if (!d.concept || !MIRROR_SAFE_CONCEPTS.has(d.concept)) return d;
    if (Math.random() >= 0.5) return d;
    return { ...d, fen: mirrorFen(d.fen), preFen: d.preFen ? mirrorFen(d.preFen) : d.preFen };
  };

  // Solve drills replay a scripted move list against the ORIGINAL fen — a
  // mirrored board would make those moves illegal — so they're filtered by
  // concept but never mirrored.
  const solve = perCategory
    .flatMap((p) => p.solve)
    .filter((d) => d.concept && target.has(d.concept));
  const convert = perCategory
    .flatMap((p) => p.convert)
    .filter((d) => d.concept && target.has(d.concept))
    .map((d) => maybeMirror(d));
  const hold = perCategory
    .flatMap((p) => p.hold)
    .filter((d) => d.concept && target.has(d.concept))
    .map((d) => maybeMirror(d));

  return { judge: [], solve, convert, hold };
}

// ── The endless stream ──────────────────────────────────────────────────────

/**
 * A cursor over the pools that hands out one drill at a time, forever.
 *
 * Kinds are picked by weighted random rather than round-robin, because the
 * pools are different sizes (a rook category has ~730 solve positions vs ~30
 * hold ones) — strict rotation would replay the small pool constantly. The
 * weight is CAPPED at 6, so once a pool has a handful of positions it's on an
 * even footing with the big ones; the cap is what stops 730 solve positions
 * drowning out everything else. The same kind never appears twice in a row
 * while another kind is available.
 */
export function createStream(pools: DrillPools, allowedKinds?: DrillKind[]) {
  const allowed = allowedKinds?.length ? new Set(allowedKinds) : null;
  const queues: Record<DrillKind, Drill[]> = {
    judge: allowed && !allowed.has('judge') ? [] : shuffle(pools.judge),
    solve: allowed && !allowed.has('solve') ? [] : shuffle(pools.solve),
    convert: allowed && !allowed.has('convert') ? [] : shuffle(pools.convert),
    hold: allowed && !allowed.has('hold') ? [] : shuffle(pools.hold),
  };
  const cursors: Record<DrillKind, number> = { judge: 0, solve: 0, convert: 0, hold: 0 };
  let last: DrillKind | null = null;

  const available = (): DrillKind[] =>
    (Object.keys(queues) as DrillKind[]).filter((k) => queues[k].length > 0);

  /** Pool size caps how often a kind comes up — but never below 1 or above 6. */
  const weightOf = (k: DrillKind) => Math.max(1, Math.min(6, queues[k].length));

  function pickKind(): DrillKind | null {
    const all = available();
    if (!all.length) return null;
    const pickable = all.length > 1 && last ? all.filter((k) => k !== last) : all;
    const pool = pickable.length ? pickable : all;
    const total = pool.reduce((n, k) => n + weightOf(k), 0);
    let r = Math.random() * total;
    for (const k of pool) {
      r -= weightOf(k);
      if (r <= 0) return k;
    }
    return pool[pool.length - 1];
  }

  return {
    kinds: available(),
    /** Total distinct positions available across every kind. */
    size: (Object.keys(queues) as DrillKind[]).reduce((n, k) => n + queues[k].length, 0),
    /** Next drill, or null when the category has no content at all. */
    next(): Drill | null {
      const kind = pickKind();
      if (!kind) return null;
      const q = queues[kind];
      // Wrap and reshuffle so a session genuinely never ends.
      if (cursors[kind] >= q.length) {
        queues[kind] = shuffle(q);
        cursors[kind] = 0;
      }
      last = kind;
      return queues[kind][cursors[kind]++];
    },
  };
}
