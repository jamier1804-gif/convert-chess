// POST /api/diagnosis/drill-result
//
// Records one drill attempt and updates the user's streak. Called from the
// diagnosis drill page when the user clicks "Next" — once per drill, whether
// they got it right or wrong.
//
// For each tag on the moment we touch one row of diagnosis_skills
// (attempts +=1, correct += wasCorrect ? 1 : 0). The streak row gets a single
// upsert: same calendar day = no change, yesterday = +1, gap = reset to 1.
//
// Body: { userId, momentId, tags, wasCorrect, localDate (YYYY-MM-DD) }
// Response: { streak: { current_streak, longest_streak, total_days } }

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { computeNextSchedule } from '$lib/server/srSchedule';
import { requireUser } from '$lib/server/auth';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface Body {
  momentId?: string;
  tags?: string[];
  wasCorrect?: boolean;
  localDate?: string;       // YYYY-MM-DD in user's local timezone
}

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const userId = user.id;
  const body = (await request.json().catch(() => ({}))) as Body;
  const { momentId, wasCorrect, localDate } = body;
  const tags = body.tags ?? [];

  if (!momentId)  throw error(400, 'momentId required');
  if (typeof wasCorrect !== 'boolean') throw error(400, 'wasCorrect required');
  if (!localDate || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) {
    throw error(400, 'localDate (YYYY-MM-DD) required');
  }

  // ── Per-tag skill rows ────────────────────────────────────────────────────
  // Upsert each tag's row by reading the current attempts/correct and writing
  // the incremented values back. Cheap because tags is at most ~3 entries per
  // moment, and the unique constraint on (user_id, tag) gives us a clean key.
  if (tags.length > 0) {
    const { data: existing, error: readErr } = await supabase
      .from('diagnosis_skills')
      .select('tag, attempts, correct')
      .eq('user_id', userId)
      .in('tag', tags);
    if (readErr) throw error(500, `skills read: ${readErr.message}`);

    const byTag = new Map<string, { attempts: number; correct: number }>();
    for (const row of existing ?? []) {
      byTag.set(row.tag, { attempts: row.attempts ?? 0, correct: row.correct ?? 0 });
    }

    const now = new Date().toISOString();
    const upserts = tags.map(tag => {
      const prev = byTag.get(tag) ?? { attempts: 0, correct: 0 };
      return {
        user_id: userId,
        tag,
        attempts: prev.attempts + 1,
        correct: prev.correct + (wasCorrect ? 1 : 0),
        last_practiced_at: now,
        updated_at: now,
      };
    });

    const { error: upErr } = await supabase
      .from('diagnosis_skills')
      .upsert(upserts, { onConflict: 'user_id,tag' });
    if (upErr) throw error(500, `skills upsert: ${upErr.message}`);
  }

  // ── Streak update ─────────────────────────────────────────────────────────
  const { data: streakRow, error: sErr } = await supabase
    .from('diagnosis_streak')
    .select('current_streak, longest_streak, last_drill_date, total_days')
    .eq('user_id', userId)
    .maybeSingle();
  if (sErr) throw error(500, `streak read: ${sErr.message}`);

  const next = computeNextStreak(streakRow, localDate);
  const { error: writeErr } = await supabase
    .from('diagnosis_streak')
    .upsert(
      {
        user_id: userId,
        current_streak: next.current_streak,
        longest_streak: next.longest_streak,
        last_drill_date: localDate,
        total_days: next.total_days,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  if (writeErr) throw error(500, `streak write: ${writeErr.message}`);

  // ── Spaced-repetition: complete the pending row, schedule next review ─────
  // We find the earliest pending row for this moment (there should be at most
  // one — we don't schedule a follow-up until the prior one completes) and
  // close it. Then, based on the moment's correct-streak from completed
  // history, we either schedule a new row or let it graduate.
  const { data: pendingRows, error: pendErr } = await supabase
    .from('diagnosis_drill_queue')
    .select('id')
    .eq('user_id', userId)
    .eq('moment_id', momentId)
    .is('completed_at', null)
    .order('queued_for_date', { ascending: true })
    .limit(1);
  if (pendErr) throw error(500, `queue lookup: ${pendErr.message}`);

  if (pendingRows && pendingRows.length > 0) {
    const { error: closeErr } = await supabase
      .from('diagnosis_drill_queue')
      .update({ completed_at: new Date().toISOString(), was_correct: wasCorrect })
      .eq('id', pendingRows[0].id);
    if (closeErr) throw error(500, `queue close: ${closeErr.message}`);
  }

  // Compute prior correct-streak from the completed history (excluding the
  // row we just closed — the schedule logic adds the current attempt itself).
  const { data: history, error: hErr } = await supabase
    .from('diagnosis_drill_queue')
    .select('was_correct, completed_at')
    .eq('user_id', userId)
    .eq('moment_id', momentId)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false });
  if (hErr) throw error(500, `queue history: ${hErr.message}`);

  // Skip the most recent row (the one we just closed) and count consecutive
  // correct answers walking backward from there.
  const prior = (history ?? []).slice(1);
  let prevStreak = 0;
  for (const h of prior) {
    if (h.was_correct) prevStreak++;
    else break;
  }

  const schedule = computeNextSchedule(prevStreak, wasCorrect, localDate);
  if (!schedule.graduated) {
    // Position within target day — order doesn't matter much for re-reviews;
    // use 0 as a default since the queue endpoint reads queued_for_date asc.
    const { error: insErr } = await supabase
      .from('diagnosis_drill_queue')
      .insert({
        user_id: userId,
        moment_id: momentId,
        queued_for_date: schedule.nextDate,
        position: 0,
      });
    if (insErr) throw error(500, `queue next: ${insErr.message}`);
  }

  return json({
    streak: {
      current_streak: next.current_streak,
      longest_streak: next.longest_streak,
      total_days: next.total_days,
    },
    schedule: {
      graduated: schedule.graduated,
      intervalDays: schedule.intervalDays,
      nextDate: schedule.graduated ? null : schedule.nextDate,
      momentStreak: schedule.newStreak,
    },
  });
};

interface StreakRow {
  current_streak: number | null;
  longest_streak: number | null;
  last_drill_date: string | null;
  total_days: number | null;
}

function computeNextStreak(prev: StreakRow | null, today: string) {
  const cur     = prev?.current_streak ?? 0;
  const longest = prev?.longest_streak ?? 0;
  const total   = prev?.total_days     ?? 0;
  const last    = prev?.last_drill_date ?? null;

  if (last === today) {
    return { current_streak: cur, longest_streak: longest, total_days: total };
  }

  // Compare calendar days; one-day gap = consecutive, anything else resets.
  const newStreak =
    last && daysBetween(last, today) === 1 ? cur + 1 : 1;

  return {
    current_streak: newStreak,
    longest_streak: Math.max(longest, newStreak),
    total_days: total + 1,
  };
}

function daysBetween(fromYmd: string, toYmd: string): number {
  const a = Date.parse(`${fromYmd}T00:00:00Z`);
  const b = Date.parse(`${toYmd}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Infinity;
  return Math.round((b - a) / 86_400_000);
}
