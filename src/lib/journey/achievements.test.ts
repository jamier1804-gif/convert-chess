import { describe, expect, it } from 'vitest';
import { LEVELS } from '$lib/levels';
import { journeyAchievements } from './achievements';

const earned = (list: ReturnType<typeof journeyAchievements>) => list.filter((a) => a.earned).map((a) => a.id);

describe('journeyAchievements', () => {
  it('passing 1800 earns only the 1800 badge, never the levels below', () => {
    expect(earned(journeyAchievements([{ level: 1800, passed: true, perfect: false }], 0))).toEqual(['level-1800']);
  });

  it('a failed exam earns nothing', () => {
    expect(earned(journeyAchievements([{ level: 1400, passed: false, perfect: false }], 0))).toEqual([]);
  });

  it('a perfect exam and a seven-day streak are milestones', () => {
    expect(earned(journeyAchievements([{ level: 1000, passed: true, perfect: true }], 7))).toEqual(['level-1000', 'perfect-exam', 'streak-7']);
  });

  it('Endgame Master needs every live exam passed', () => {
    const all = LEVELS.filter((l) => l.examLive).map((l) => ({ level: l.id, passed: true, perfect: false }));
    expect(earned(journeyAchievements(all, 0))).toContain('all-levels');
    expect(earned(journeyAchievements(all.slice(1), 0))).not.toContain('all-levels');
  });

  it('a rating alone earns no badge', () => {
    expect(earned(journeyAchievements([], 0))).toEqual([]);
  });
});
