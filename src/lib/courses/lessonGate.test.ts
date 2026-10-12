import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course, Line } from './types';

const courseDir = resolve(process.cwd(), 'content/courses');
const courses: Course[] = readdirSync(courseDir)
  .filter((file) => file.endsWith('.json'))
  .map((file) => JSON.parse(readFileSync(resolve(courseDir, file), 'utf8')) as Course);

// Scenes that use the redesigned lesson features make claims a learner
// cannot check: a hidden move, a refuted move, an experiment that "fails".
// Those claims must have passed scripts/courses/lib/verifyLesson.mjs.
function usesLessonFeatures(line: Line): boolean {
  return !!line.sceneRole
    || !!line.practiceEligible
    || line.mainLine.some((step) => step.coachPrompt !== undefined || step.hints !== undefined || step.refutations !== undefined);
}

describe('tablebase lesson gate', () => {
  it('verifies every scene that uses the redesigned lesson features', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        if (!usesLessonFeatures(line)) continue;
        // Older courses used refutations before the gate existed; every
        // scene with a role or practice flag must be verified.
        if (!line.sceneRole && !line.practiceEligible) continue;
        expect(line.verified, `${course.id}/${line.id} uses lesson features but was not tablebase-verified`).toBe('tablebase');
      }
    }
  });
});
