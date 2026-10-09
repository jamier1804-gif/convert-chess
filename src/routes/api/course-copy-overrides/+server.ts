// Read-only access to the coaching-copy edits saved by the retired in-page
// copy editor. The Learn page layers them over the course JSON. See
// supabase/20261002_course_copy_overrides.sql for the removal plan once
// they're folded into the course files (scripts/courses/apply-copy-overrides.mjs).
//
// GET  /api/course-copy-overrides?courseId=X        → { overrides: [{ lineId, ply, field, value }] }
//
// One row per edited field; `ply = 0` is the sentinel for a line's
// completionText.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ID_RE = /^[a-z0-9-]{1,100}$/;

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
