import { describe, expect, it } from 'vitest';
import { WELCOME_KEY, firstLessonHref, readWelcome, saveWelcome, splitBySubjectReadiness, startHref } from './welcome';

const memory = (initial?: string) => {
  const data = new Map<string, string>(initial === undefined ? [] : [[WELCOME_KEY, initial]]);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('welcome answers', () => {
  it('reads back what was saved', () => {
    const storage = memory();
    saveWelcome({ goal: 'win', level: 'club', subjects: ['endgames', 'tactics'], pace: '10', at: 5 }, storage);
    expect(readWelcome(storage)).toEqual({ goal: 'win', level: 'club', subjects: ['endgames', 'tactics'], pace: '10', at: 5 });
  });

  it('is null when nothing was saved, so the prompt shows', () => {
    expect(readWelcome(memory())).toBeNull();
  });

  it('is null for a value that is not ours, rather than throwing', () => {
    expect(readWelcome(memory('not json'))).toBeNull();
    expect(readWelcome(memory('{"goal":1}'))).toBeNull();
    expect(readWelcome(memory('[]'))).toBeNull();
  });

  it('drops subjects that no longer exist', () => {
    expect(readWelcome(memory(JSON.stringify({ goal: 'a', level: 'b', pace: '5', subjects: ['endgames', 'cooking'] })))?.subjects).toEqual(['endgames']);
  });

  it('survives storage being unavailable', () => {
    expect(readWelcome(null)).toBeNull();
    expect(() => saveWelcome({ goal: 'a', level: 'b', subjects: [], pace: '5', at: 0 }, null)).not.toThrow();
  });
});

describe('first lesson', () => {
  it('opens a real lesson, not the homepage', () => {
    expect(firstLessonHref()).toMatch(/^\/courses\/[^/]+\/[^/]+\/learn$/);
  });

  it('splits chosen subjects into those with courses and those still coming', () => {
    expect(splitBySubjectReadiness(['tactics', 'strategy'])).toEqual({ ready: ['tactics'], waiting: ['strategy'] });
    expect(splitBySubjectReadiness([])).toEqual({ ready: [], waiting: [] });
  });
});

describe('startHref', () => {
  it('starts on the first picked subject that has courses', () => {
    expect(startHref(['strategy', 'openings', 'tactics', 'endgames'])).toBe('/learn/openings');
    expect(startHref(['tactics', 'openings'])).toBe('/learn/tactics');
    expect(startHref(['endgames', 'tactics'])).toBe(firstLessonHref());
  });

  it('falls back to the endgame lesson when nothing picked is ready', () => {
    expect(startHref(['strategy'])).toBe(firstLessonHref());
    expect(startHref([])).toBe(firstLessonHref());
  });
});
