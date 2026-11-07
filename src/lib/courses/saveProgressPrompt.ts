import { promptSignup } from '$lib/signupPrompt';

/**
 * A guest who has solved something in a course mode gets the sign-up box when
 * they quit or finish: guest progress isn't kept, so this is the moment to
 * ask. (Signed-in players are never asked; promptSignup checks.)
 */
export function promptSaveCourseProgress(solvedThisVisit: number, mode: string): void {
  if (solvedThisVisit < 1) return;
  promptSignup('course-save', `course_game_${mode}`, { urgent: true, delayMs: 500 });
}
