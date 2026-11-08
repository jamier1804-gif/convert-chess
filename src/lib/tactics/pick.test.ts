import { describe, expect, it } from 'vitest';
import { pickLesson, type TacticsPuzzle } from './pick';

const pool = (n: number): TacticsPuzzle[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, fen: '', moves: [], rating: 600 + i * 30, note: '' }));

describe('pickLesson', () => {
  it('returns the requested number, easiest first', () => {
    const lesson = pickLesson(pool(42), 10);
    expect(lesson).toHaveLength(10);
    expect(lesson.map((p) => p.rating)).toEqual([...lesson.map((p) => p.rating)].sort((a, b) => a - b));
  });

  it('starts at the easiest and leaves the hardest quarter out', () => {
    const lesson = pickLesson(pool(40), 10);
    expect(lesson[0].id).toBe('p0');
    expect(lesson.at(-1)!.id).toBe('p29');
  });

  it('never repeats a puzzle', () => {
    const ids = pickLesson(pool(42), 10).map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives the same set every time', () => {
    expect(pickLesson(pool(42), 10).map((p) => p.id)).toEqual(pickLesson(pool(42), 10).map((p) => p.id));
  });

  it('returns a small pool whole', () => {
    expect(pickLesson(pool(6), 10)).toHaveLength(6);
  });
});
