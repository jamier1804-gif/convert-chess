import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ENDGAME_LESSON_COUNT,
  PREMIUM_BENEFITS,
  approximateRemainingTime,
  practiceModeName,
} from './paywallCopy';

describe('paywall copy', () => {
  it('names every practice-mode quota consistently', () => {
    expect(practiceModeName('arcade_run:safe-or-blunder')).toBe('Safe or Blunder');
    expect(practiceModeName('arcade_run:countdown')).toBe('Endgame Puzzle Rush');
    expect(practiceModeName('arcade_run:mate-rush')).toBe('Mate Rush');
    expect(practiceModeName('arcade_run:convert-it')).toBe('Convert It');
    expect(practiceModeName('arcade_run:hold-the-draw')).toBe('Hold the Draw');
    expect(practiceModeName('other')).toBeNull();
  });

  it('keeps unlimited practice first and the lesson claim aligned with the library', () => {
    const courseDir = resolve(process.cwd(), 'content/courses');
    const lessonCount = readdirSync(courseDir)
      .filter((name) => name.endsWith('.json'))
      .map((name) => JSON.parse(readFileSync(resolve(courseDir, name), 'utf8')))
      .reduce((sum, course) => sum + (course.lines.length), 0);

    // The first line names what they came for; Arcade no longer exists.
    expect(PREMIUM_BENEFITS[0]).toContain('courses');
    expect(PREMIUM_BENEFITS.join(' ')).not.toMatch(/Arcade/);
    expect(ENDGAME_LESSON_COUNT).toBe(lessonCount);
  });

  it('formats the actual remaining reset time compactly', () => {
    const now = Date.parse('2026-10-12T12:00:00Z');
    expect(approximateRemainingTime('2026-10-12T12:45:00Z', now)).toBe('45 minutes');
    expect(approximateRemainingTime('2026-10-13T00:00:00Z', now)).toBe('12 hours');
    expect(approximateRemainingTime('2026-10-14T12:00:00Z', now)).toBe('2 days');
    expect(approximateRemainingTime(null, now)).toBeNull();
  });
});
