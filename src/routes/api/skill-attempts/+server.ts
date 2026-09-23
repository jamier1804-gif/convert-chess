// Authoritative attempt log + endgame-category strength reader.
//
// POST /api/skill-attempts   — record ONE first-class attempt (auth required).
//   Body: { gameKey, contentId, answer, responseMs?, category? }
//   SECURITY: the server trusts ONLY the bearer token and the raw `answer`.
//   For table-backed modes it looks up the position's ground truth and derives
//   correctness / difficulty / category / previously_seen itself. For the
//   client-graded pool modes it accepts an allowlisted technique tag alongside
//   the boolean + category, then stamps user_id and dedupes per position.
//
// GET /api/skill-attempts?range=30d|90d|all — the signed-in user's accuracy by
//   broad category and named technique over first-exposure attempts.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { GAME_BY_KEY, type GameKey } from '$lib/data/skills';
import {
  ENDGAME_CATEGORIES,
  CATEGORY_LABEL,
  asEndgameCategory,
  categoryFromFen,
  type EndgameCategory,
} from '$lib/endgame/categories';
import {
  CONCEPT_INFO,
  ENDGAME_CONCEPTS,
  asEndgameConcept,
  type EndgameConcept,
} from '$lib/endgame/concepts';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Server-side ground-truth validators. Keyed by game. Each grades the raw
// client answer against the authoritative DB row and returns the values WE
// will store — never the client's.
interface Verdict {
  correct: boolean;
  difficulty: number | null;
  difficultyBand: string | null;
  category: EndgameCategory | null;
  concept: EndgameConcept | null;
  qualifies: boolean; // false → accepted but not recorded
}
type Validator = {
  table: string;
  columns: string;
  grade: (row: any, answer: unknown) => Verdict | null; // null → invalid answer
};

// Modes with no server-side ground-truth row: the client sends a graded
// boolean + the position's endgame `category` from its static pool entry. The
// server still stamps user_id and dedupes per (game, content) so a single
// position can't be farmed to skew accuracy.
const CLIENT_GRADED = new Set<GameKey>(['countdown', 'mate-rush', 'convert-it', 'hold-the-draw']);

const VALIDATORS: Partial<Record<GameKey, Validator>> = {
  'safe-or-blunder': {
    table: 'safe_or_blunder_drills',
    columns: 'id, is_safe, difficulty, endgame_category, fen',
    grade: (row, answer) => {
      if (typeof answer !== 'boolean') return null; // "is it safe?" → boolean
      return {
        correct: answer === row.is_safe,
        difficulty: typeof row.difficulty === 'number' ? row.difficulty : null,
        difficultyBand: null,
        category: asEndgameCategory(row.endgame_category)
          ?? (typeof row.fen === 'string' ? categoryFromFen(row.fen) : null),
        concept: null,
        qualifies: true,
      };
    },
  },
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request); // user_id is authoritative, from token
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({ error: 'Invalid payload' }, { status: 400 });

  const gameKey = body.gameKey as GameKey;
  const game = GAME_BY_KEY[gameKey];
  if (!game) return json({ error: 'Unknown gameKey' }, { status: 400 });
  if (!game.producesReliableEvidence && !CLIENT_GRADED.has(gameKey)) {
    // Not gradeable yet — accept without persisting so callers can wire up
    // optimistically without special-casing.
    return json({ ok: true, recorded: false, reason: 'game_not_diagnostic' });
  }

  if (CLIENT_GRADED.has(gameKey)) {
    const contentId = typeof body.contentId === 'string' ? body.contentId.slice(0, 64) : '';
    if (!contentId) return json({ error: 'contentId required' }, { status: 400 });
    if (typeof body.answer !== 'boolean') return json({ error: 'answer must be boolean' }, { status: 400 });
    const difficulty = Number.isFinite(body.difficulty) ? Math.max(0, Math.min(4000, Math.trunc(body.difficulty))) : null;
    const responseMs = Number.isFinite(body.responseMs) ? Math.max(0, Math.trunc(body.responseMs)) : null;
    const category = asEndgameCategory(body.category);
    const concept = asEndgameConcept(body.concept);

    const { data: existing } = await supabase
      .from('skill_attempts')
      .select('id')
      .eq('user_id', user.id)
      .eq('game_key', gameKey)
      .eq('content_id', contentId)
      .limit(1);
    const previouslySeen = !!(existing && existing.length > 0);

    const { error } = await supabase.from('skill_attempts').insert({
      user_id: user.id,
      game_key: gameKey,
      skill_key: gameKey,  // schema NOT NULL; two-skill taxonomy is gone — mirror game_key
      content_id: contentId,
      correct: body.answer,
      difficulty,
      difficulty_band: null,
      category,
      response_ms: responseMs,
      previously_seen: previouslySeen,
      meta: concept ? { concept } : {},
    });
    if (error) {
      console.error('skill_attempts insert error:', error.message);
      return json({ error: 'insert_failed' }, { status: 500 });
    }
    return json({ ok: true, recorded: true, correct: body.answer, previouslySeen });
  }

  const validator = VALIDATORS[gameKey];
  if (!validator) return json({ ok: true, recorded: false, reason: 'no_validator' });

  // content_id is the position's numeric primary key in the game's drill table.
  const contentIdRaw = typeof body.contentId === 'string' || typeof body.contentId === 'number'
    ? String(body.contentId)
    : '';
  const idNum = parseInt(contentIdRaw, 10);
  if (!contentIdRaw || Number.isNaN(idNum)) return json({ error: 'contentId required' }, { status: 400 });

  const responseMs = Number.isFinite(body.responseMs) ? Math.max(0, Math.trunc(body.responseMs)) : null;

  // Fetch the authoritative ground truth for this position.
  const { data: row, error: rowErr } = await supabase
    .from(validator.table)
    .select(validator.columns)
    .eq('id', idNum)
    .maybeSingle();
  if (rowErr) {
    console.error('skill_attempts lookup error:', rowErr.message);
    return json({ error: 'lookup_failed' }, { status: 500 });
  }
  if (!row) return json({ error: 'unknown_position' }, { status: 400 });

  const verdict = validator.grade(row, body.answer);
  if (!verdict) return json({ error: 'invalid_answer' }, { status: 400 });
  if (!verdict.qualifies) {
    return json({ ok: true, recorded: false, correct: verdict.correct, reason: 'not_qualifying' });
  }

  // Dedupe: has this user attempted this position before? (server-derived)
  const contentId = String(idNum);
  const { data: existing } = await supabase
    .from('skill_attempts')
    .select('id')
    .eq('user_id', user.id)
    .eq('game_key', gameKey)
    .eq('content_id', contentId)
    .limit(1);
  const previouslySeen = !!(existing && existing.length > 0);

  const { error } = await supabase.from('skill_attempts').insert({
    user_id: user.id,                 // from token
    game_key: gameKey,
    skill_key: gameKey,               // schema NOT NULL; taxonomy gone — mirror game_key
    content_id: contentId,
    correct: verdict.correct,         // graded server-side
    difficulty: verdict.difficulty,   // from the DB row
    difficulty_band: verdict.difficultyBand,
    category: verdict.category,       // endgame type, from the DB row
    response_ms: responseMs,
    previously_seen: previouslySeen,  // server-derived
    meta: verdict.concept ? { concept: verdict.concept } : {},
  });

  if (error) {
    console.error('skill_attempts insert error:', error.message);
    return json({ error: 'insert_failed' }, { status: 500 });
  }
  return json({ ok: true, recorded: true, correct: verdict.correct, previouslySeen });
};

// ── GET: accuracy by endgame category ────────────────────────────────────────

const RANGE_DAYS: Record<string, number | null> = { '30d': 30, '90d': 90, all: null };

export interface CategoryStat {
  category: EndgameCategory;
  label: string;
  attempts: number;
  correct: number;
  accuracy: number | null;  // whole %, null until MIN_ATTEMPTS
  /** Recent-half vs earlier-half first-try accuracy. null until MIN_ATTEMPTS. */
  trend: 'up' | 'down' | 'flat' | null;
  /** true once `attempts >= MIN_ATTEMPTS` — the row carries a real signal. */
  enoughData: boolean;
  lastAttemptAt: string | null;
}

/** Split an ordered correctness list in half and compare accuracy. */
function computeTrend(ordered: boolean[], minimum = MIN_ATTEMPTS): 'up' | 'down' | 'flat' | null {
  if (ordered.length < minimum) return null;
  const mid = Math.floor(ordered.length / 2);
  const earlier = ordered.slice(0, mid);
  const recent = ordered.slice(mid);
  const acc = (xs: boolean[]) => xs.reduce((n, x) => n + (x ? 1 : 0), 0) / xs.length;
  const delta = acc(recent) - acc(earlier);
  if (delta >= 0.1) return 'up';
  if (delta <= -0.1) return 'down';
  return 'flat';
}

// Below this many first-exposure attempts we show the count but no % — a
// handful of tries isn't a signal.
const MIN_ATTEMPTS = 8;
const CONCEPT_MIN_ATTEMPTS = 5;

export const GET: RequestHandler = async ({ request, url }) => {
  const user = await requireUser(request);
  const range = url.searchParams.get('range') ?? 'all';
  const days = range in RANGE_DAYS ? RANGE_DAYS[range] : null;
  const since = days != null ? new Date(Date.now() - days * 864e5).toISOString() : null;

  let q = supabase
    .from('skill_attempts')
    .select('category, correct, occurred_at, meta')
    .eq('user_id', user.id)
    .eq('previously_seen', false)
    .not('category', 'is', null)
    .order('occurred_at', { ascending: true });
  if (since) q = q.gte('occurred_at', since);

  const { data, error } = await q;
  if (error) {
    console.error('skill_attempts read error:', error.message);
    return json({ error: 'read_failed' }, { status: 500 });
  }

  const acc = new Map<EndgameCategory, { seq: boolean[]; last: string | null }>();
  for (const c of ENDGAME_CATEGORIES) acc.set(c, { seq: [], last: null });
  for (const r of data ?? []) {
    const cat = asEndgameCategory(r.category);
    if (!cat) continue;
    const b = acc.get(cat)!;
    b.seq.push(!!r.correct); // rows are ordered oldest→newest (occurred_at asc)
    b.last = r.occurred_at;
  }

  const categories: CategoryStat[] = ENDGAME_CATEGORIES.map((category) => {
    const b = acc.get(category)!;
    const n = b.seq.length;
    const ok = b.seq.reduce((s, x) => s + (x ? 1 : 0), 0);
    const enoughData = n >= MIN_ATTEMPTS;
    return {
      category,
      label: CATEGORY_LABEL[category],
      attempts: n,
      correct: ok,
      accuracy: enoughData ? Math.round((ok / n) * 100) : null,
      trend: computeTrend(b.seq),
      enoughData,
      lastAttemptAt: b.last,
    };
  });

  const rated = categories.filter((c) => c.accuracy != null);
  const weakest = rated.length
    ? rated.reduce((a, b) => (b.accuracy! < a.accuracy! ? b : a))
    : null;

  const conceptAcc = new Map<EndgameConcept, { seq: boolean[]; last: string | null }>();
  for (const concept of ENDGAME_CONCEPTS) conceptAcc.set(concept, { seq: [], last: null });
  for (const r of data ?? []) {
    const concept = asEndgameConcept(r.meta?.concept);
    if (!concept) continue;
    const bucket = conceptAcc.get(concept)!;
    bucket.seq.push(!!r.correct);
    bucket.last = r.occurred_at;
  }
  const concepts = ENDGAME_CONCEPTS.map((concept) => {
    const bucket = conceptAcc.get(concept)!;
    const attempts = bucket.seq.length;
    const correct = bucket.seq.reduce((sum, value) => sum + (value ? 1 : 0), 0);
    const enoughData = attempts >= CONCEPT_MIN_ATTEMPTS;
    return {
      concept,
      label: CONCEPT_INFO[concept].label,
      attempts,
      correct,
      accuracy: enoughData ? Math.round((correct / attempts) * 100) : null,
      trend: computeTrend(bucket.seq, CONCEPT_MIN_ATTEMPTS),
      enoughData,
      lastAttemptAt: bucket.last,
      courseId: CONCEPT_INFO[concept].courseId,
      courseTitle: CONCEPT_INFO[concept].courseTitle,
      reason: CONCEPT_INFO[concept].reason,
    };
  }).filter((concept) => concept.attempts > 0);
  const ratedConcepts = concepts.filter((concept) => concept.accuracy != null);
  const weakestConcept = ratedConcepts.length
    ? ratedConcepts.reduce((a, b) => b.accuracy! < a.accuracy! ? b : a)
    : null;

  return json({
    range,
    generatedAt: new Date().toISOString(),
    minAttempts: MIN_ATTEMPTS,
    totalAttempts: (data ?? []).length,
    categories,
    weakestCategory: weakest?.category ?? null,
    concepts,
    weakestConcept: weakestConcept?.concept ?? null,
    conceptMinAttempts: CONCEPT_MIN_ATTEMPTS,
  });
};
