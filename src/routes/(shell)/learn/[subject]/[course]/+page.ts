import { error } from '@sveltejs/kit';
import { PLACEHOLDER_COURSES, subjectById } from '$lib/redesign/subjects';
import { PUZZLE_SUBJECTS, isPuzzleSubject } from '$lib/tactics/registry';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
  const subject = subjectById(params.subject);
  if (!subject) error(404, 'Subject not found');
  // Tactics, Openings and Strategy keep their courses in their own catalogue.
  if (isPuzzleSubject(params.subject)) {
    const puzzleCourse = PUZZLE_SUBJECTS[params.subject].courses.find((c) => c.id === params.course);
    if (!puzzleCourse) error(404, 'Course not found');
    return { subject, found: null, placeholder: null, puzzleCourse };
  }
  const { levels } = await parent();
  const found = levels.flatMap((level) => level.courses.map((course) => ({ course, level }))).find(({ course }) => course.id === params.course);
  const placeholder = PLACEHOLDER_COURSES.find((c) => c.id === params.course && c.subject === subject.id);
  if (!(subject.live && found) && !placeholder) error(404, 'Course not found');
  return { subject, found: subject.live ? (found ?? null) : null, placeholder: placeholder ?? null, puzzleCourse: null };
};
