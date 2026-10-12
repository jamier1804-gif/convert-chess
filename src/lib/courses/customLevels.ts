// Merges rows from the temporary custom_levels table (see
// supabase/20261004_custom_levels.sql and src/routes/api/custom-levels)
// into a course loaded from the static content/courses/<id>.json, so
// pasted-PGN levels built on /courses/<id>/add-level show up everywhere a
// normal course Line would: the course listing page and the Learn page.
//
// Delete this file along with the admin route and the API route once the
// "paste your own game" feature is no longer needed.

import type { Course, Line } from './types';

export async function mergeCustomLevels(course: Course, fetchFn: typeof fetch): Promise<Course> {
  try {
    const res = await fetchFn(`/api/custom-levels?courseId=${encodeURIComponent(course.id)}`);
    if (!res.ok) return course;
    const { levels } = (await res.json()) as { levels: Line[] };
    if (!levels?.length) return course;

    const existingIds = new Set(course.lines.map((l) => l.id));
    const newLines = levels.filter((l) => !existingIds.has(l.id));
    if (!newLines.length) return course;

    // A multi-example level saves one row per example, chained via
    // sequenceId/sequenceIndex (see types.ts) — only the first example
    // should appear as its own row on the course listing; the rest are
    // reached via "Continue" inside the Learn page, not the course page.
    const entryLines = newLines.filter((l) => !l.sequenceIndex || l.sequenceIndex === 1);
    const baseLearnLineIds = course.learnLineIds?.length ? course.learnLineIds : course.lines.map((l) => l.id);
    const learnLineIds = [...baseLearnLineIds, ...entryLines.map((l) => l.id)];

    return { ...course, lines: [...course.lines, ...newLines], learnLineIds };
  } catch {
    // Custom levels are a bonus, never a reason to break the real course.
    return course;
  }
}
