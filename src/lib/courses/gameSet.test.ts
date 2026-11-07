import { describe, expect, it } from 'vitest';
import { courseBackHref, unsolvedQueue } from './gameSet';

describe('course game set', () => {
  const entries = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 4 }];

  it('queues only the positions not yet solved', () => {
    const queue = unsolvedQueue(entries, new Set(['b', '4']));
    expect(queue.map((e) => e.id).sort()).toEqual(['a', 'c']);
  });

  it('is empty once everything is solved, and does not change its input', () => {
    expect(unsolvedQueue(entries, new Set(['a', 'b', 'c', '4']))).toEqual([]);
    expect(entries).toHaveLength(4);
  });

  it('shuffles with the random source it is given', () => {
    const first = unsolvedQueue(entries, new Set(), () => 0).map((e) => e.id);
    const again = unsolvedQueue(entries, new Set(), () => 0).map((e) => e.id);
    expect(first).toEqual(again);
    expect(new Set(first)).toEqual(new Set(['a', 'b', 'c', 4]));
  });

  it('only goes back to a lesson page of this site', () => {
    expect(courseBackHref(new URLSearchParams('back=/courses/pawn-endgame-fundamentals/opposition-white-to-move/learn'))).toBe('/courses/pawn-endgame-fundamentals/opposition-white-to-move/learn');
    expect(courseBackHref(new URLSearchParams('back=https://evil.example/'))).toBe('/');
    expect(courseBackHref(new URLSearchParams('back=//evil.example/courses/a/b/learn'))).toBe('/');
    expect(courseBackHref(new URLSearchParams('back=/profile'))).toBe('/');
    expect(courseBackHref(new URLSearchParams(''))).toBe('/');
  });
});
