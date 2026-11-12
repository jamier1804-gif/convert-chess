// Read-only access to the coaching-copy edits saved by the retired in-page
// copy editor. The Learn page layers them over the course JSON. See
// supabase/20261002_course_copy_overrides.sql for the removal plan once
// they're folded into the course files (scripts/courses/apply-copy-overrides.mjs).
//
// GET  /api/course-copy-overrides?courseId=X&lineId=Y
//      → { overrides: [{ lineId, ply, field, value }] }
//
// One row per edited field; `ply = 0` is the sentinel for a line's
// completionText.

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { authorizeLessonRequest, authorizeRatingResultLesson, PRIVATE_LESSON_HEADERS } from '$lib/server/lessonEntitlements';
import { protectedLessonCourse } from '$lib/server/protectedLessonContent';
import { filterCopyOverrides } from '$lib/courses/copyOverrides';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ID_RE = /^[a-z0-9-]{1,100}$/;

// Every lesson open asked the database (~0.6s). Overrides are edited by
// hand and rarely, so a course's rows are cached for a minute: an edit shows
// up within 60 seconds.
type OverrideRow = { line_id: string; ply: number; field: string; value: string };
const OVERRIDE_CACHE_MS = 60_000;
const overrideCache = new Map<string, { at: number; rows: Promise<OverrideRow[]> }>();
function courseOverrides(courseId: string): Promise<OverrideRow[]> {
  const hit = overrideCache.get(courseId);
  if (hit && Date.now() - hit.at < OVERRIDE_CACHE_MS) return hit.rows;
  const rows = (async () => {
    const { data, error: readErr } = await supabase
      .from('course_copy_overrides')
      .select('line_id, ply, field, value')
      .eq('course_id', courseId);
    if (readErr) throw new Error(`copy overrides read: ${readErr.message}`);
    return (data ?? []) as OverrideRow[];
  })();
  overrideCache.set(courseId, { at: Date.now(), rows });
  rows.catch(() => overrideCache.delete(courseId));
  return rows;
}

export const GET: RequestHandler = async ({ request, cookies, url, setHeaders }) => {
  setHeaders(PRIVATE_LESSON_HEADERS);
  const courseId = url.searchParams.get('courseId') ?? '';
  const lineId = url.searchParams.get('lineId') ?? '';
  if (!ID_RE.test(courseId)) throw error(400, 'courseId required');
  if (!ID_RE.test(lineId)) throw error(400, 'lineId required');

  const catalogLesson = findCatalogLesson(courseId, lineId);
  if (!catalogLesson) throw error(404, 'Lesson not found');
  const resultAccess = !catalogLesson.isFree && await authorizeRatingResultLesson(
    request, cookies, url.searchParams.get('result'), courseId, lineId,
  );
  const access = resultAccess ? { allowed: true } : await authorizeLessonRequest(request, catalogLesson.isFree, undefined, { lessonKey: `${courseId}:${lineId}` });
  if (!access.allowed) throw error(403, 'Premium required');

  const course = await protectedLessonCourse(courseId, lineId);
  if (!course) throw error(404, 'Lesson content not found');
  const allowedLineIds = course.lines.map((line) => line.id);

  let rows: OverrideRow[];
  try {
    rows = (await courseOverrides(courseId)).filter((row) => allowedLineIds.includes(row.line_id));
  } catch (cause) {
    throw error(500, cause instanceof Error ? cause.message : 'copy overrides read failed');
  }

  const { kept, dropped } = filterCopyOverrides(rows, course);
  for (const { row, reason } of dropped) {
    console.warn(
      `[course-copy-overrides] ignoring override ${courseId}/${row.line_id}/${row.ply}/${row.field}: ${reason}`,
    );
  }

  return json({
    overrides: kept.map((row) => ({
      lineId: row.line_id,
      ply: row.ply,
      field: row.field,
      value: row.value,
    })),
  });
};
