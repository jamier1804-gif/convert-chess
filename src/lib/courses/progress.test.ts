import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/environment', () => ({ browser: true }));
vi.mock('$lib/stores/progressSync', () => ({ pushProgress: () => {} }));

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => { store.set(key, value); },
  removeItem: (key: string) => { store.delete(key); },
});

const { setProgressPersistenceEnabled } = await import('$lib/progressPersistence');
const { markExamplesDone, markLearnComplete, readExamplesInProgress, readLastCourseHref, readLineProgress, rememberCourseHref } = await import('./progress');
const { lessonKeyFromHref } = await import('$lib/journey/journey');

beforeEach(() => {
  store.clear();
  setProgressPersistenceEnabled(true);
});

describe('multi-example lesson progress', () => {
  it('keeps the furthest example finished and never goes back', () => {
    markExamplesDone('rook-endgames', 'rook-lucena-1', 2);
    markExamplesDone('rook-endgames', 'rook-lucena-1', 1);
    expect(readLineProgress('rook-endgames', 'rook-lucena-1').examplesDone).toBe(2);
    expect(readExamplesInProgress()).toEqual({ 'rook-endgames.rook-lucena-1': 2 });
  });

  it('stops listing a lesson as in progress once it is finished', () => {
    markExamplesDone('rook-endgames', 'rook-lucena-1', 3);
    markLearnComplete('rook-endgames', 'rook-lucena-1');
    expect(readExamplesInProgress()).toEqual({});
  });

  it('remembers a resume link to one example of a lesson', () => {
    rememberCourseHref('/courses/rook-endgames/rook-lucena-1/learn?example=3');
    expect(readLastCourseHref()).toBe('/courses/rook-endgames/rook-lucena-1/learn?example=3');
    expect(lessonKeyFromHref('/courses/rook-endgames/rook-lucena-1/learn?example=3')).toBe('rook-endgames.rook-lucena-1');
  });

  it('ignores links that are not lessons', () => {
    rememberCourseHref('/courses/rook-endgames/rook-lucena-1/learn?evil=1');
    expect(store.has('cc-last-course-href')).toBe(false);
  });

  it('does not retain progress for a signed-out player', () => {
    setProgressPersistenceEnabled(false);
    markExamplesDone('rook-endgames', 'rook-lucena-1', 2);
    rememberCourseHref('/courses/rook-endgames/rook-lucena-1/learn?example=3');
    expect(readLineProgress('rook-endgames', 'rook-lucena-1')).toEqual({});
    expect(store.has('cc-course-progress')).toBe(false);
    expect(store.has('cc-last-course-href')).toBe(false);
  });
});
