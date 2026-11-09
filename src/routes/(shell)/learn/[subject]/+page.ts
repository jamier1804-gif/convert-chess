import { error, redirect } from '@sveltejs/kit';
import { subjectById } from '$lib/redesign/subjects';
import type { PageLoad } from './$types';

// Courses are browsed in one place, the Learn page. A subject's own address just opens it with that subject picked, so
// older links (and the ones in emails and reviews) still land somewhere sensible.
export const load: PageLoad = ({ params }) => {
  if (!subjectById(params.subject)) error(404, 'Subject not found');
  redirect(307, `/?subject=${encodeURIComponent(params.subject)}#courses`);
};
