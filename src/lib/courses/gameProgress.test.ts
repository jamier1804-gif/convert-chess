import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
let persist = true;

vi.mock('$lib/progressPersistence', () => ({ progressPersistenceEnabled: () => persist }));

beforeEach(() => {
  storage.clear();
  persist = true;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => { storage.set(k, v); },
    removeItem: (k: string) => { storage.delete(k); },
  });
});

describe('course game progress', () => {
  it('counts each solved position once, per game and course', async () => {
    const { recordCourseGameSolve, courseGameSolved } = await import('./gameProgress');
    recordCourseGameSolve('convert-it', 'opposition', 'lvl-a');
    recordCourseGameSolve('convert-it', 'opposition', 'lvl-a');
    recordCourseGameSolve('convert-it', 'opposition', 'lvl-b');
    recordCourseGameSolve('hold-the-draw', 'opposition', 'x');
    recordCourseGameSolve('convert-it', 'square', 'lvl-a');
    recordCourseGameSolve('safe-or-blunder', 'opposition', 9000001);
    expect(courseGameSolved('convert-it', 'opposition')).toBe(2);
    expect(courseGameSolved('hold-the-draw', 'opposition')).toBe(1);
    expect(courseGameSolved('convert-it', 'square')).toBe(1);
    expect(courseGameSolved('safe-or-blunder', 'opposition')).toBe(1);
    expect(courseGameSolved('safe-or-blunder', 'square')).toBe(0);
  });

  it('keeps nothing for a guest, like the rest of the course progress', async () => {
    persist = false;
    const { recordCourseGameSolve, courseGameSolved } = await import('./gameProgress');
    recordCourseGameSolve('convert-it', 'opposition', 'lvl-a');
    expect(courseGameSolved('convert-it', 'opposition')).toBe(0);
    expect(storage.size).toBe(0);
  });

  it('survives corrupt stored data', async () => {
    storage.set('cc-course-games', 'not json');
    const { courseGameSolved } = await import('./gameProgress');
    expect(courseGameSolved('convert-it', 'opposition')).toBe(0);
  });
});
