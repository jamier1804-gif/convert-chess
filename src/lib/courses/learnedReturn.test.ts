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
const { lessonLearned, markLearnComplete } = await import('./progress');
const { learnedLessonFromUrl, withLearnedLesson, withoutLearnedParam } = await import('./learnedReturn');

beforeEach(() => {
  store.clear();
  setProgressPersistenceEnabled(true);
});

const ALLOWED = [
  { courseId: 'rook-endgames', lessonId: 'rook-lucena-1' },
  { courseId: 'rook-endgames', lessonId: 'rook-philidor-1' },
];

describe('withLearnedLesson', () => {
  it('appends the param to a bare href', () => {
    expect(withLearnedLesson('/practice/skill/lucena', 'rook-endgames', 'rook-lucena-1'))
      .toBe('/practice/skill/lucena?learned=rook-endgames.rook-lucena-1');
  });

  it('appends to an href that already has a query', () => {
    expect(withLearnedLesson('/practice/skill/lucena?from=rating_result', 'rook-endgames', 'rook-lucena-1'))
      .toBe('/practice/skill/lucena?from=rating_result&learned=rook-endgames.rook-lucena-1');
  });

  it('keeps a hash after the new param', () => {
    expect(withLearnedLesson('/#chapter-3', 'rook-endgames', 'rook-lucena-1'))
      .toBe('/?learned=rook-endgames.rook-lucena-1#chapter-3');
  });

  it('keeps a hash after an existing query', () => {
    expect(withLearnedLesson('/courses/rook-endgames/rook-lucena-1/learn?example=2#top', 'rook-endgames', 'rook-lucena-1'))
      .toBe('/courses/rook-endgames/rook-lucena-1/learn?example=2&learned=rook-endgames.rook-lucena-1#top');
  });

  it('leaves a non-internal href untouched', () => {
    expect(withLearnedLesson('https://evil.example/x', 'rook-endgames', 'rook-lucena-1')).toBe('https://evil.example/x');
  });
});

describe('learnedLessonFromUrl', () => {
  it('accepts a value that matches one of the allowed lessons', () => {
    const url = new URL('https://example.com/practice/skill/lucena?learned=rook-endgames.rook-lucena-1');
    expect(learnedLessonFromUrl(url, ALLOWED)).toEqual({ courseId: 'rook-endgames', lessonId: 'rook-lucena-1' });
  });

  it('rejects a lesson from another skill', () => {
    const url = new URL('https://example.com/practice/skill/lucena?learned=rook-endgames.rook-seventh-1');
    expect(learnedLessonFromUrl(url, ALLOWED)).toBeNull();
  });

  it('rejects a malformed value', () => {
    const url = new URL('https://example.com/practice/skill/lucena?learned=not-a-real-key');
    expect(learnedLessonFromUrl(url, ALLOWED)).toBeNull();
  });

  it('returns null when the param is absent', () => {
    const url = new URL('https://example.com/practice/skill/lucena');
    expect(learnedLessonFromUrl(url, ALLOWED)).toBeNull();
  });
});

describe('withoutLearnedParam', () => {
  it('strips the param while keeping other query values and the hash', () => {
    const url = new URL('https://example.com/practice/skill/lucena?from=rating_result&learned=rook-endgames.rook-lucena-1#top');
    expect(withoutLearnedParam(url)).toBe('/practice/skill/lucena?from=rating_result#top');
  });

  it('leaves a URL without the param unchanged', () => {
    const url = new URL('https://example.com/courses/rook-endgames/rook-lucena-1/learn?example=2');
    expect(withoutLearnedParam(url)).toBe('/courses/rook-endgames/rook-lucena-1/learn?example=2');
  });
});

describe('the guest-save round trip', () => {
  it('marks the lesson learned once a matched param is read back after sign-in', () => {
    const url = new URL('https://example.com/practice/skill/lucena?learned=rook-endgames.rook-lucena-1');
    const match = learnedLessonFromUrl(url, ALLOWED);
    expect(match).not.toBeNull();
    markLearnComplete(match!.courseId, match!.lessonId);
    expect(lessonLearned('rook-endgames', 'rook-lucena-1')).toBe(true);
  });
});
