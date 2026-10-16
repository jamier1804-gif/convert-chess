import { describe, expect, it } from 'vitest';
import { topContentLevel } from '$lib/levels';
import { placementLevels, placementOutcome, placementPlan, PLACEMENT_PER_LEVEL } from './placement';
import { needsOnboarding, parseJourneyProfilePatch, EMPTY_JOURNEY_PROFILE } from './profile';

describe('placement', () => {
  it('tests the suggestion and the level above, or the two top levels at the top', () => {
    expect(placementLevels(1000).map((l) => l.id)).toEqual([1000, 1200]);
    expect(placementLevels(1400).map((l) => l.id)).toEqual([1400, 1600]);
    expect(placementLevels(topContentLevel().id).map((l) => l.id)).toEqual([1600, 1800]);
    expect(placementLevels(2000).map((l) => l.id)).toEqual([1600, 1800]);
  });

  it('deals the same number of positions from each level, only from examined skills', () => {
    const levels = placementLevels(1600);
    const plan = placementPlan(levels, () => 0.5);
    for (const level of levels) {
      const ids = new Set(level.skills.filter((s) => s.examTheme).map((s) => s.id));
      const count = plan.filter((slot) => ids.has(slot.skillId)).reduce((sum, slot) => sum + slot.count, 0);
      expect(count).toBe(PLACEMENT_PER_LEVEL);
    }
    expect(plan.some((slot) => slot.skillId === 'rook-activity')).toBe(false);
  });

  it('recommends above both levels when both are comfortable', () => {
    expect(placementOutcome([{ level: 1200, passed: 3, total: 3 }, { level: 1400, passed: 2, total: 3 }]).recommended).toBe(1600);
  });

  it('recommends the upper level when only the lower one is comfortable', () => {
    const outcome = placementOutcome([{ level: 1400, passed: 3, total: 3 }, { level: 1600, passed: 1, total: 3 }]);
    expect(outcome.recommended).toBe(1600);
    expect(outcome.reason).toMatch(/rook endgame mastery/);
  });

  it('steps down when both levels were hard', () => {
    expect(placementOutcome([{ level: 1400, passed: 0, total: 3 }, { level: 1600, passed: 1, total: 3 }]).recommended).toBe(1200);
    expect(placementOutcome([{ level: 1000, passed: 0, total: 3 }, { level: 1200, passed: 0, total: 3 }]).recommended).toBe(1000);
  });

  it('never recommends the unfinished top chapter', () => {
    expect(placementOutcome([{ level: 1600, passed: 3, total: 3 }, { level: 1800, passed: 3, total: 3 }]).recommended).toBe(1800);
  });
});

describe('journey profile', () => {
  it('drops malformed fields and keeps valid ones', () => {
    expect(parseJourneyProfilePatch({ ratingValue: 1650, ratingSource: 'lichess', ratingType: 'rapid', focusLevel: 1600 }))
      .toEqual({ ratingValue: 1650, ratingSource: 'lichess', ratingType: 'rapid', focusLevel: 1600 });
    expect(parseJourneyProfilePatch({ ratingValue: 99999, ratingSource: 'icc', focusLevel: 1500, startLevel: '1600' }))
      .toEqual({ ratingValue: null, ratingSource: null, focusLevel: null, startLevel: null });
    expect(parseJourneyProfilePatch(null)).toEqual({});
  });

  it('rejects a placement whose scores are impossible', () => {
    const at = '2026-10-16T12:00:00.000Z';
    expect(parseJourneyProfilePatch({ placement: { recommended: 1600, at, levels: [{ level: 1400, passed: 4, total: 3 }] } }).placement?.levels).toEqual([]);
    expect(parseJourneyProfilePatch({ placement: { recommended: 1500, at, levels: [] } }).placement).toBeNull();
  });

  it('only onboards players we know nothing about', () => {
    expect(needsOnboarding(EMPTY_JOURNEY_PROFILE, false)).toBe(true);
    expect(needsOnboarding(EMPTY_JOURNEY_PROFILE, true)).toBe(false);
    expect(needsOnboarding({ ...EMPTY_JOURNEY_PROFILE, startLevel: 1400 }, false)).toBe(false);
    expect(needsOnboarding({ ...EMPTY_JOURNEY_PROFILE, onboardedAt: '2026-10-01T00:00:00Z' }, false)).toBe(false);
  });
});
