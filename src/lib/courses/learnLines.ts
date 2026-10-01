import type { Course, Line } from './types';

/** The ordered positions presented as guided levels on the course page. */
export function courseLearnLines(course: Course): Line[] {
  if (!course.learnLineIds?.length) return course.lines;

  const byId = new Map(course.lines.map((line) => [line.id, line]));
  return course.learnLineIds
    .map((id) => byId.get(id))
    .filter((line): line is Line => line !== undefined);
}
