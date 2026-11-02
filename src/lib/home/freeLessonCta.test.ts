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

describe('homepage hero free-lesson button', () => {
  const source = readFileSync('src/routes/journey/+page.svelte', 'utf8');

  it('uses FREE_LESSON_CTA_HREF for the button href', () => {
    expect(source).toMatch(/class="hero-level-test hero-free-lesson"\s+href=\{FREE_LESSON_CTA_HREF\}/);
  });

  it('hides .hero-free-lesson by default and only shows it under a max-width:640px media query', () => {
    const defaultRule = source.match(/\.hero-free-lesson\{([^}]*)\}/);
    expect(defaultRule).toBeTruthy();
    expect(defaultRule![1]).toContain('display:none');

    const mediaBlockMatch = source.match(/@media\(max-width:640px\)\{([\s\S]*?)\n {2}\}/);
    expect(mediaBlockMatch).toBeTruthy();
    const mediaBlock = mediaBlockMatch![1];
    expect(mediaBlock).toMatch(/\.hero-free-lesson\{[^}]*display:inline-flex[^}]*\}/);
  });
});
