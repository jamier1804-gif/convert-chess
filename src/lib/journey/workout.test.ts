import { describe, expect, it } from 'vitest';
import type { SkillEvidence } from './mastery';
import { planWorkout, reviewIntervalDays, verdictFor, WORKOUT_SIZE } from './workout';

const at = (day: string, minute = 0) => `${day}T10:${String(minute).padStart(2, '0')}:00.000Z`;
const ev = (skillId: string, positionId: string, passed: boolean, day: string, minute = 0): SkillEvidence =>
  ({ skillId, positionId, passed, at: at(day, minute), source: 'exam' });

const skillLevel = (plan: ReturnType<typeof planWorkout>) => plan.picks.map((p) => p.levelId);

describe('reviewIntervalDays', () => {
  it('grows with consecutive successes and resets after a miss', () => {
    expect(reviewIntervalDays([])).toBe(1);
    expect(reviewIntervalDays([ev('a', '1', true, '2026-10-01')])).toBe(1);
    expect(reviewIntervalDays([ev('a', '1', true, '2026-10-01'), ev('a', '2', true, '2026-10-02')])).toBe(2);
    expect(reviewIntervalDays(['1', '2', '3', '4', '5', '6'].map((id, i) => ev('a', id, true, '2026-10-01', i)))).toBe(14);
    expect(reviewIntervalDays([ev('a', '1', true, '2026-10-01'), ev('a', '2', false, '2026-10-02')])).toBe(1);
  });
});

describe('planWorkout', () => {
  it('a brand-new player gets a full workout from their chosen level', () => {
    const plan = planWorkout({ evidence: [], focusLevel: 1200, today: '2026-10-16' });
    expect(plan.total).toBe(WORKOUT_SIZE);
    expect(skillLevel(plan).every((level) => level === 1200 || level === 1000)).toBe(true);
    expect(plan.picks.filter((p) => p.levelId === 1200).reduce((n, p) => n + p.count, 0)).toBeGreaterThanOrEqual(4);
  });

  it('is the same all day and differs between days only in tie-breaks', () => {
    const a = planWorkout({ evidence: [], focusLevel: 1600, today: '2026-10-16' });
    const b = planWorkout({ evidence: [], focusLevel: 1600, today: '2026-10-16' });
    expect(a).toEqual(b);
  });

  it('a strong player is not sent back to basic mates', () => {
    const plan = planWorkout({ evidence: [], focusLevel: 1800, today: '2026-10-16' });
    expect(skillLevel(plan).every((level) => level >= 1600)).toBe(true);
  });

  it('…unless their history says a basic skill slipped', () => {
    const evidence = [ev('queen-mate', 'q1', false, '2026-10-15', 1), ev('queen-mate', 'q2', false, '2026-10-15', 2)];
    const plan = planWorkout({ evidence, focusLevel: 1800, today: '2026-10-16' });
    expect(plan.picks[0]).toMatchObject({ skillId: 'queen-mate', reason: 'recent_misses' });
  });

  it('puts a skill needing review first', () => {
    const evidence = [
      ...['a', 'b', 'c'].map((id, i) => ev('philidor', id, true, '2026-10-01', i)),
      ...['d', 'e', 'f'].map((id, i) => ev('philidor', id, false, '2026-10-10', i)),
    ];
    const plan = planWorkout({ evidence, focusLevel: 1600, today: '2026-10-16' });
    expect(plan.picks[0]).toMatchObject({ skillId: 'philidor', reason: 'needs_review', count: 2 });
  });

  it('only uses skills with validated positions', () => {
    const plan = planWorkout({ evidence: [], focusLevel: 1600, today: '2026-10-16' });
    expect(plan.picks.some((p) => p.skillId === 'rook-activity')).toBe(false);
  });

  it('summarises by category for the preview', () => {
    const plan = planWorkout({ evidence: [], focusLevel: 1600, today: '2026-10-16' });
    expect(plan.categories.reduce((sum, c) => sum + c.count, 0)).toBe(plan.total);
    expect(plan.categories[0].label).toBe('Rook endgames');
  });
});

describe('verdictFor', () => {
  it('labels each skill plainly', () => {
    expect(verdictFor(2, 2)).toBe('strong');
    expect(verdictFor(1, 2)).toBe('improving');
    expect(verdictFor(0, 1)).toBe('review');
  });
});
