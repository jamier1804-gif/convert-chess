import { describe, expect, it } from 'vitest';
import {
  REPAIR_PLAN_SESSIONS,
  REPAIR_SESSION_DRILLS,
  canAccessRepairSession,
  completedSessionCount,
  currentSessionNumber,
  ensureRepairPlan,
  recordRepairDrill,
  sessionSpec,
} from './repairPlan';

describe('repair plan', () => {
  it('keeps the first session free and requires Premium after it', () => {
    expect(canAccessRepairSession(1, false)).toBe(true);
    expect(canAccessRepairSession(2, false)).toBe(false);
    expect(canAccessRepairSession(14, false)).toBe(false);
    expect(canAccessRepairSession(14, true)).toBe(true);
  });

  it('defines a focused fourteen-session sequence', () => {
    const specs = Array.from({ length: REPAIR_PLAN_SESSIONS }, (_, i) => sessionSpec(i + 1));
    expect(specs).toHaveLength(14);
    expect(specs[0].focus).toBe('baseline');
    expect(specs.some((s) => s.focus === 'decisions')).toBe(true);
    expect(specs.some((s) => s.focus === 'conversion')).toBe(true);
    expect(specs.some((s) => s.focus === 'defence')).toBe(true);
    expect(specs.every((s) => s.kinds.length > 0)).toBe(true);
  });

  it('completes one session after five graded drills and advances', () => {
    const identity = {
      diagnosisAt: '2099-01-01T00:00:00.000Z',
      username: 'repair-plan-test',
      category: 'rook' as const,
      session: 1,
    };
    let result;
    for (let i = 0; i < REPAIR_SESSION_DRILLS; i++) {
      result = recordRepairDrill({ ...identity, correct: i !== 2 });
    }
    expect(result!.justCompleted).toBe(true);
    expect(result!.record).toMatchObject({ attempts: 5, correct: 4 });

    const plan = ensureRepairPlan(identity);
    expect(completedSessionCount(plan)).toBe(1);
    expect(currentSessionNumber(plan)).toBe(2);
  });

  it('starts over when a fresh diagnosis creates a new plan', () => {
    const plan = ensureRepairPlan({
      diagnosisAt: '2099-02-01T00:00:00.000Z',
      username: 'repair-plan-test',
      category: 'pawn',
    });
    expect(plan.category).toBe('pawn');
    expect(plan.sessions).toEqual({});
    expect(currentSessionNumber(plan)).toBe(1);
  });
});
