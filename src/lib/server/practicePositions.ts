import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import type { PracticeThemeId } from '$lib/practice/themes';
import type { Side } from '$lib/practice/tablebase';

// Reads of the review-gated practice pool. Only approved rows are ever
// served to learners; the admin review page reads everything through
// its own endpoint.

export interface PracticePositionRow {
  id: string;
  fen: string;
  theme: PracticeThemeId;
  level: number;
  side_to_play: Side;
  expected_result: 'win' | 'draw';
}

const COLUMNS = 'id, fen, theme, level, side_to_play, expected_result';
const COUNT_TTL_MS = 5 * 60_000;
const POSITION_TTL_MS = 10 * 60_000;

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const counts = new Map<PracticeThemeId, { value: number; at: number }>();
const byId = new Map<string, { row: PracticePositionRow | null; at: number }>();

export async function approvedPositions(theme: PracticeThemeId, limit = 200): Promise<PracticePositionRow[]> {
  const result = await db
    .from('practice_positions')
    .select(COLUMNS)
    .eq('theme', theme)
    .eq('approved', true)
    .limit(limit)
    .returns<PracticePositionRow[]>();
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

/** Approved positions for a theme, cached briefly. 0 on any error. */
export async function approvedCount(theme: PracticeThemeId): Promise<number> {
  const cached = counts.get(theme);
  if (cached && Date.now() - cached.at < COUNT_TTL_MS) return cached.value;
  const result = await db
    .from('practice_positions')
    .select('id', { count: 'exact', head: true })
    .eq('theme', theme)
    .eq('approved', true);
  const value = result.error ? 0 : result.count ?? 0;
  if (!result.error) counts.set(theme, { value, at: Date.now() });
  return value;
}

/** One approved position, cached briefly; null if missing or unapproved. */
export async function approvedPosition(id: string): Promise<PracticePositionRow | null> {
  const cached = byId.get(id);
  if (cached && Date.now() - cached.at < POSITION_TTL_MS) return cached.row;
  const result = await db
    .from('practice_positions')
    .select(COLUMNS)
    .eq('id', id)
    .eq('approved', true)
    .maybeSingle<PracticePositionRow>();
  if (result.error) throw new Error(result.error.message);
  if (byId.size > 2000) byId.clear();
  byId.set(id, { row: result.data, at: Date.now() });
  return result.data;
}

/**
 * Positions by id, approved or not: an exam keeps the positions it was
 * dealt even if a reviewer later un-approves one mid-exam.
 */
export async function positionsByIds(ids: string[]): Promise<Map<string, PracticePositionRow>> {
  const out = new Map<string, PracticePositionRow>();
  if (!ids.length) return out;
  const result = await db.from('practice_positions').select(COLUMNS).in('id', ids).returns<PracticePositionRow[]>();
  if (result.error) throw new Error(result.error.message);
  for (const row of result.data ?? []) out.set(row.id, row);
  return out;
}

export function clearPracticePositionCaches(): void {
  counts.clear();
  byId.clear();
}
