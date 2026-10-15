import { env } from '$env/dynamic/private';

export const LUCENA_LESSON_SLUG = 'rook-lucena-1';
export const LUCENA_COURSE_ID = 'rook-endgames';

export function lucenaPracticeEnabled(): boolean {
  return /^(1|true|yes|on)$/i.test(env.LUCENA_PRACTICE_ENABLED ?? '');
}
