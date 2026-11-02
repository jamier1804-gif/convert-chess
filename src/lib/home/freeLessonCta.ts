import { lessonHref } from '$lib/journey/journey';

export const FREE_LESSON_CTA_LABEL = 'Start free lesson';
export const FREE_LESSON_CTA_HREF = lessonHref('basic-checkmates', 'queen-shrink-the-box');
export const FREE_LESSON_CTA_EVENT = 'home_free_lesson_clicked';

/** Shown only for a logged-out visitor who doesn't already have a "Continue: … →" hero button. */
export function showFreeLessonCta({ signedIn, hasContinue }: { signedIn: boolean; hasContinue: boolean }): boolean {
  return !signedIn && !hasContinue;
}
