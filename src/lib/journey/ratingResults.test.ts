import { describe, expect, it } from 'vitest';
import { pickFreeLesson, saveHeading, stepActionLabel, topMissedSkill, type PlanStep } from './ratingResults';

const step = (overrides: Partial<PlanStep>): PlanStep => ({
  name: 'Opposition', href: '/courses/a/b/learn', missed: false, solved: false, free: null, ...overrides,
});

describe('pickFreeLesson', () => {
  it('picks the missed free step over an earlier solved one', () => {
    const plan = [step({ name: 'Square rule', free: true, solved: true }), step({ name: 'Opposition', free: true, missed: true })];
    expect(pickFreeLesson(plan)?.name).toBe('Opposition');
  });

  it('falls back to the first free step when nothing free was missed', () => {
    const plan = [step({ name: 'Locked', free: false }), step({ name: 'Square rule', free: true })];
    expect(pickFreeLesson(plan)?.name).toBe('Square rule');
  });

  it('returns null when the plan has no free step', () => {
    const plan = [step({ name: 'Locked one', free: false }), step({ name: 'Locked two', free: false })];
    expect(pickFreeLesson(plan)).toBeNull();
  });

  it('returns null for an empty plan', () => {
    expect(pickFreeLesson([])).toBeNull();
  });
});

describe('topMissedSkill', () => {
  it('returns the skill with the most misses', () => {
    const rows = [
      { skillId: 'lucena', name: 'Lucena', passed: false },
      { skillId: 'philidor', name: 'Philidor', passed: false },
      { skillId: 'lucena', name: 'Lucena', passed: false },
    ];
    expect(topMissedSkill(rows)).toEqual({ skillId: 'lucena', name: 'Lucena' });
  });

  it('breaks ties by first seen', () => {
    const rows = [
      { skillId: 'philidor', name: 'Philidor', passed: false },
      { skillId: 'lucena', name: 'Lucena', passed: false },
    ];
    expect(topMissedSkill(rows)).toEqual({ skillId: 'philidor', name: 'Philidor' });
  });

  it('ignores solved rows', () => {
    const rows = [{ skillId: 'lucena', name: 'Lucena', passed: true }];
    expect(topMissedSkill(rows)).toBeNull();
  });

  it('returns null when nothing was graded', () => {
    expect(topMissedSkill([])).toBeNull();
  });
});

describe('stepActionLabel', () => {
  it('shows the trial for a locked step for anyone without Premium, guests included', () => {
    expect(stepActionLabel(false, false)).toBe('Premium · 7 days free');
  });

  it('never locks a step for a Premium account', () => {
    expect(stepActionLabel(false, true)).toBe('Lesson →');
  });

  it('labels a free step', () => {
    expect(stepActionLabel(true, false)).toBe('Free lesson →');
  });

  it('labels an already-owned step when free is unknown', () => {
    expect(stepActionLabel(null, false)).toBe('Lesson →');
  });
});

describe('saveHeading', () => {
  it('names the rating reached', () => {
    expect(saveHeading(1340)).toBe('Save your ≈1340 and watch it climb');
  });

  it('caps the heading at the top label', () => {
    expect(saveHeading(2050)).toBe('Save your ≈2000+ and watch it climb');
  });

  it('falls back when there is no rating yet', () => {
    expect(saveHeading(null)).toBe('Save your result and watch it climb');
  });
});
