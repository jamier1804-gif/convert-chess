// Temporary coach-text editor backing store for the Learn
// page's "copy edit mode" (src/routes/courses/[courseId]/[lineId]/learn/
// +page.svelte). Reads stay public so the edited copy renders for visitors;
// writes are restricted to the configured admin allowlist. See
// supabase/20261002_course_copy_overrides.sql for the removal plan once the
// wording pass on a course is done.
//
// GET  /api/course-copy-overrides?courseId=X        → { overrides: [{ lineId, ply, field, value }] }
// PUT  /api/course-copy-overrides { courseId, lineId, ply, field, value }  → { ok: true }
//
// One row per edited field; `ply = 0` is the sentinel for a line's
// completionText. Last-write-wins — fine for a single author editing copy,
// which is the only realistic use of this endpoint.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireAdmin } from '$lib/server/admin';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ID_RE = /^[a-z0-9-]{1,100}$/;
const FIELDS = new Set(['coachText', 'coachPrompt', 'completionText']);
const MAX_VALUE_LENGTH = 8_000;

export const GET: RequestHandler = async ({ url }) => {
  const courseId = url.searchParams.get('courseId') ?? '';
  if (!ID_RE.test(courseId)) throw error(400, 'courseId required');

  const { data, error: readErr } = await supabase
    .from('course_copy_overrides')
    .select('line_id, ply, field, value')
    .eq('course_id', courseId);
  if (readErr) throw error(500, `copy overrides read: ${readErr.message}`);

  return json({
    overrides: (data ?? []).map((row) => ({
      lineId: row.line_id,
      ply: row.ply,
      field: row.field,
      value: row.value,
    })),
  });
};

export const PUT: RequestHandler = async ({ request }) => {
  await requireAdmin(request);

  const body = await request.json().catch(() => null);
  const courseId = body?.courseId;
  const lineId = body?.lineId;
  const ply = body?.ply;
  const field = body?.field;
  const value = body?.value;

  if (!ID_RE.test(courseId ?? '')) throw error(400, 'courseId required');
  if (!ID_RE.test(lineId ?? '')) throw error(400, 'lineId required');
  if (typeof ply !== 'number' || !Number.isInteger(ply) || ply < 0) throw error(400, 'ply (non-negative integer) required');
  if (!FIELDS.has(field)) throw error(400, `field must be one of ${[...FIELDS].join(', ')}`);
  if (typeof value !== 'string' || value.length > MAX_VALUE_LENGTH) throw error(400, 'value (string) required');

  const { error: upErr } = await supabase
    .from('course_copy_overrides')
    .upsert(
      { course_id: courseId, line_id: lineId, ply, field, value, updated_at: new Date().toISOString() },
      { onConflict: 'course_id,line_id,ply,field' },
    );
  if (upErr) throw error(500, `copy overrides write: ${upErr.message}`);
  return json({ ok: true });
};
