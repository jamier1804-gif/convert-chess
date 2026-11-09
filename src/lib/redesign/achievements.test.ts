import { describe, expect, it } from 'vitest';
import { achievements, type AchievementInput } from './achievements';

const none: AchievementInput = { streak: 0, coursesCompleted: 0, lessonsDone: 0, settledBestRating: 0, runs: 0, modesPlayed: 0 };
const earned = (i: AchievementInput) => achievements(i).filter((a) => a.earned).map((a) => a.id);

describe('achievements', () => {
  it('awards nothing to someone who has done nothing', () => {
    expect(earned(none)).toEqual([]);
  });
  it('awards milestones as the numbers cross them', () => {
    expect(earned({ ...none, lessonsDone: 1, streak: 7 })).toEqual(['first-lesson', 'streak-7']);
  });
  it('reports partial progress towards a badge', () => {
    expect(achievements({ ...none, streak: 15 }).find((a) => a.id === 'streak-30')?.progress).toBe(0.5);
  });
  it('caps progress at 1', () => {
    expect(Math.max(...achievements({ ...none, lessonsDone: 99 }).map((a) => a.progress))).toBe(1);
  });
});
