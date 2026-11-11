import { describe, expect, it } from 'vitest';
import { ALL_PUZZLE_COURSES } from './registry';
import { byDifficulty, courseElo, eloRange } from './difficulty';

describe('course difficulty', () => {
  it('rates every Tactics, Openings and Strategy course', () => {
    expect(ALL_PUZZLE_COURSES.filter((c) => courseElo(c.id) === null).map((c) => c.id)).toEqual([]);
  });
  it('lists courses easiest first, and keeps unrated ones last', () => {
    expect(byDifficulty([{ id: 'making-a-plan' }, { id: 'nope' }, { id: 'forks' }]).map((c) => c.id)).toEqual(['forks', 'making-a-plan', 'nope']);
  });
  it('summarises a range', () => {
    expect(eloRange([{ id: 'forks' }, { id: 'mate-patterns' }])).toBe('1000 to 1500');
    expect(eloRange([{ id: 'unknown' }])).toBeNull();
  });
});
