import { describe, expect, it } from 'vitest';
import { pickFreeLesson, type PlanStep } from './ratingResults';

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
