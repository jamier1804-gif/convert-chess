import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../levels';
import { freeLessonKeys, freeLessonsInOrder, isFreeLesson, isFreeSkill, remainingFreeLessons } from './entitlements';
import type { TracksFile } from './types';

const tracks = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8')) as TracksFile;

describe('lesson entitlements', () => {
  const free = freeLessonKeys(tracks);

  it('makes a course free in full or Premium in full, never half and half', () => {
    for (const level of LEVELS) {
      for (const skill of level.skills) {
        const flags = skill.lessons.map((ref) => isFreeLesson(free, ref.courseId, ref.lessonId));
        expect(new Set(flags).size, skill.id).toBe(1);
        expect(flags[0], skill.id).toBe(isFreeSkill(skill.id));
      }
    }
  });

  it('opens every lesson of the free courses', () => {
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'rule-of-the-square-box')).toBe(true);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'pawn-race-1')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-shrink-the-box')).toBe(true);
  });

  it('keeps the most-searched endgames behind Premium, so search traffic has something to buy', () => {
    expect(isFreeLesson(free, 'rook-endgames', 'rook-lucena-1')).toBe(false);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'opposition-white-to-move')).toBe(false);
    expect(isFreeLesson(free, 'pawn-endgame-fundamentals', 'promoting-passed-pawn-1')).toBe(false);
  });

  it('keeps every other course behind Premium', () => {
    expect(isFreeLesson(free, 'rook-endgames', 'rook-philidor-1')).toBe(false);
    expect(isFreeLesson(free, 'advanced-pawn-endgames', 'king-sixth-1')).toBe(false);
    expect(isFreeLesson(free, 'expert-endgames', 'qvr-1')).toBe(false);
  });

  it('keeps the four single-example checkmate lessons fully free', () => {
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-shrink-the-box')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'rook-build-the-barrier')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-rook-ladder')).toBe(true);
    expect(isFreeLesson(free, 'basic-checkmates', 'two-rook-ladder')).toBe(true);
    expect(isFreeLesson(free, 'rook-endgames', 'rook-passive-1')).toBe(false);
  });

  it('lists the free lessons left after the ones already finished', () => {
    const all = freeLessonsInOrder(tracks);
    expect(all.length).toBeGreaterThanOrEqual(5);
    const [first, second, third] = all;
    const left = remainingFreeLessons(
      tracks,
      (c, l) => c === first.courseId && l === first.lineId,
      { courseId: second.courseId, lineId: second.lineId },
    );
    expect(left[0]).toEqual(third);
    expect(left).toHaveLength(all.length - 2);
    expect(third.href).toBe(`/courses/${third.courseId}/${third.lineId}/learn`);
  });
});
