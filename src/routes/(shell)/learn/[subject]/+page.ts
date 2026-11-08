import { error, redirect } from '@sveltejs/kit';
import { subjectById } from '$lib/redesign/subjects';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
  if (params.subject === 'tactics') redirect(307, '/tactics');
  const subject = subjectById(params.subject);
  if (!subject) error(404, 'Subject not found');
  return { subject };
};
