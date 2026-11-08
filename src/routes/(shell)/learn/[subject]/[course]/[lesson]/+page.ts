import { error } from '@sveltejs/kit';
import { isPuzzleSubject, tacticsLesson } from '$lib/tactics/registry';
import type { PageLoad } from './$types';

// Lessons of the puzzle subjects (Tactics, Openings). Endgame lessons live under /courses.
export const load: PageLoad = ({ params }) => {
  const found = isPuzzleSubject(params.subject) ? tacticsLesson(params.course, params.lesson) : null;
  if (!found || found.course.subject !== params.subject) error(404, 'Lesson not found');
  return found;
};
