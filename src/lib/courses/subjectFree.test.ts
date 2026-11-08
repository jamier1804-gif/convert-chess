import { describe, expect, it } from 'vitest';
import { SUBJECTS } from '$lib/redesign/subjects';
import { LEVELS } from '$lib/levels';
import { PUZZLE_SUBJECTS } from '$lib/tactics/registry';
import { FREE_SKILLS_BY_SUBJECT, freeSkillsFor, isFreeSkill } from './entitlements';

describe('a free course in every subject', () => {
  it('gives every live subject at least one free course', () => {
    for (const subject of SUBJECTS.filter((s) => s.live)) {
      expect(freeSkillsFor(subject.id).length, `${subject.name} is live but has no free course`).toBeGreaterThan(0);
    }
  });

  it('names every subject, so a new one cannot be forgotten', () => {
    expect(Object.keys(FREE_SKILLS_BY_SUBJECT).sort()).toEqual(SUBJECTS.map((s) => s.id).sort());
  });

  it('only offers endgame courses that exist', () => {
    const known = new Set(LEVELS.flatMap((level) => level.skills.map((skill) => skill.id)));
    for (const id of freeSkillsFor('endgames')) expect(known.has(id), id).toBe(true);
  });

  it('only offers puzzle-subject courses that exist, under the right subject', () => {
    for (const subject of ['tactics', 'openings'] as const) {
      const known = new Set(PUZZLE_SUBJECTS[subject].courses.map((course) => course.id));
      for (const id of freeSkillsFor(subject)) expect(known.has(id), `${subject}: ${id}`).toBe(true);
    }
  });

  it('still opens exactly the courses that are listed free', () => {
    for (const id of freeSkillsFor('endgames')) expect(isFreeSkill(id)).toBe(true);
    expect(isFreeSkill('lucena')).toBe(false);
  });
});
