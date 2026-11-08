import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FREE_LESSON_CTA_EVENT, FREE_LESSON_CTA_HREF, FREE_LESSON_CTA_LABEL, showFreeLessonCta } from './freeLessonCta';
import { freeLessonKeys, isFreeLesson } from '$lib/courses/entitlements';
import { lessonHref } from '$lib/journey/journey';
import { skillById } from '$lib/levels';
import type { TracksFile } from '$lib/courses/types';

const tracks = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8')) as TracksFile;

describe('freeLessonCta', () => {
  it('has the exact label', () => {
    expect(FREE_LESSON_CTA_LABEL).toBe('Start free lesson');
  });

  it('points at the queen-mate skill\'s first lesson', () => {
    const queenMate = skillById('queen-mate');
    const firstLesson = queenMate?.skill.lessons[0];
    expect(firstLesson).toBeDefined();
    expect(FREE_LESSON_CTA_HREF).toBe(lessonHref(firstLesson!.courseId, firstLesson!.lessonId));
    expect(FREE_LESSON_CTA_HREF).toBe('/courses/basic-checkmates/queen-shrink-the-box/learn');
  });

  it('has a tracking event name', () => {
    expect(FREE_LESSON_CTA_EVENT).toBe('home_free_lesson_clicked');
  });

  it('links to a lesson that is fully free', () => {
    const free = freeLessonKeys(tracks);
    expect(isFreeLesson(free, 'basic-checkmates', 'queen-shrink-the-box')).toBe(true);
  });

  it('shows only for a logged-out visitor without a Continue button', () => {
    expect(showFreeLessonCta({ signedIn: false, hasContinue: false })).toBe(true);
    expect(showFreeLessonCta({ signedIn: false, hasContinue: true })).toBe(false);
    expect(showFreeLessonCta({ signedIn: true, hasContinue: false })).toBe(false);
    expect(showFreeLessonCta({ signedIn: true, hasContinue: true })).toBe(false);
  });
});
