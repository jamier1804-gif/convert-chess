/**
 * scripts/courses/lib/funnyCopy.mjs
 *
 * Applies the funny-tone coach copy from
 * scripts/courses/lessons/funny-copy/<courseId>.json onto a built course.
 * Shape: { "<lineId>": { "steps": { "<ply>": "text" }, "completion": "text" } }.
 *
 * Only funnyCoachText / funnyCompletionText are written; classic copy,
 * positions and moves are untouched. Throws if any learner step that has
 * coachText lacks funny copy, or if the file names a line/ply that the
 * course doesn't have, so the two can never silently drift apart.
 */

import { readFileSync } from 'node:fs';

export function applyFunnyCopy(courseId, course) {
  const path = new URL(`../lessons/funny-copy/${courseId}.json`, import.meta.url);
  const copy = JSON.parse(readFileSync(path, 'utf8'));
  const seen = new Set();
  for (const line of course.lines) {
    const entry = copy[line.id];
    if (!entry) throw new Error(`funny copy missing for ${courseId}/${line.id}`);
    seen.add(line.id);
    const plies = new Set(Object.keys(entry.steps ?? {}));
    for (const step of line.mainLine) {
      if (!step.coachText) continue;
      const text = entry.steps?.[String(step.ply)];
      if (!text) throw new Error(`funny copy missing for ${courseId}/${line.id} ply ${step.ply}`);
      step.funnyCoachText = text;
      plies.delete(String(step.ply));
    }
    if (plies.size) throw new Error(`funny copy for ${courseId}/${line.id} has unknown plies ${[...plies].join(', ')}`);
    if (!entry.completion) throw new Error(`funny completion missing for ${courseId}/${line.id}`);
    line.funnyCompletionText = entry.completion;
  }
  const extra = Object.keys(copy).filter((id) => !seen.has(id));
  if (extra.length) throw new Error(`funny copy for ${courseId} names unknown lines ${extra.join(', ')}`);
  return course;
}
