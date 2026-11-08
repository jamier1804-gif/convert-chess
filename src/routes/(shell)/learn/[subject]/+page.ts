import { error } from '@sveltejs/kit';
import { subjectById } from '$lib/redesign/subjects';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
  const subject = subjectById(params.subject);
  if (!subject) error(404, 'Subject not found');
  return { subject };
};
