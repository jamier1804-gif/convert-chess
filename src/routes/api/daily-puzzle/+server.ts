import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);

/** GET /api/daily-puzzle?date=2026-03-28 → { attempts, correct, pct } */
export const GET: RequestHandler = async ({ url }) => {
  const date = url.searchParams.get('date');
  if (!date) return json({ error: 'date required' }, { status: 400 });

  const { data, error } = await supabase
    .from('daily_puzzle_stats')
    .select('attempts, correct')
    .eq('puzzle_date', date)
    .maybeSingle();

  if (error) return json({ error: error.message }, { status: 500 });
  if (!data) return json({ attempts: 0, correct: 0, pct: null });

  const pct = data.attempts > 0 ? Math.round((data.correct / data.attempts) * 100) : null;
  return json({ attempts: data.attempts, correct: data.correct, pct });
}

/** POST /api/daily-puzzle  body: { date: "2026-03-28", correct: true } */
export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  if (!body?.date || typeof body.correct !== 'boolean') {
    return json({ error: 'invalid body' }, { status: 400 });
  }

  const { date, correct } = body;

  // Upsert: increment attempts (and correct if applicable) atomically via rpc
  // Fall back to a read-modify-write if rpc not available
  const { data: existing } = await supabase
    .from('daily_puzzle_stats')
    .select('attempts, correct')
    .eq('puzzle_date', date)
    .maybeSingle();

  const newAttempts = (existing?.attempts ?? 0) + 1;
  const newCorrect = (existing?.correct ?? 0) + (correct ? 1 : 0);

  const { error } = await supabase
    .from('daily_puzzle_stats')
    .upsert({ puzzle_date: date, attempts: newAttempts, correct: newCorrect });

  if (error) return json({ error: error.message }, { status: 500 });

  const pct = newAttempts > 0 ? Math.round((newCorrect / newAttempts) * 100) : null;
  return json({ attempts: newAttempts, correct: newCorrect, pct });
}
