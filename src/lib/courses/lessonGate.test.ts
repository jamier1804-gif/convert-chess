import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { practiceLines } from './practice';
import { courseLearnLines } from './learnLines';
import type { Course, Line } from './types';

const courseDir = resolve(process.cwd(), 'static/courses');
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

  it('never offers a failed experiment as a practice position', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        if (line.sceneRole === 'experiment') {
          expect(line.practiceEligible, `${course.id}/${line.id} is an experiment but practice-eligible`).not.toBe(true);
        }
      }
    }
  });

  it('practises the marked transfer scenes instead of the first demonstration', () => {
    for (const course of courses) {
      const guided = courseLearnLines(course);
      const practised = practiceLines(course, guided);
      for (const row of guided) {
        const eligible = course.lines.filter((line) => line.sequenceId === row.sequenceId && line.practiceEligible);
        if (!row.sequenceId || !eligible.length) continue;
        for (const line of eligible) expect(practised).toContain(line);
        if (!row.practiceEligible) expect(practised).not.toContain(row);
      }
    }
  });
});
