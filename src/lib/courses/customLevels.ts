// Merges rows from the temporary custom_levels table (see
// supabase/20261004_custom_levels.sql and src/routes/api/custom-levels)
// into a course loaded from the static static/courses/<id>.json, so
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

    const learnLineIds = course.learnLineIds?.length
      ? [...course.learnLineIds, ...newLines.map((l) => l.id)]
      : course.learnLineIds;

    return { ...course, lines: [...course.lines, ...newLines], learnLineIds };
  } catch {
    // Custom levels are a bonus, never a reason to break the real course.
    return course;
  }
}
