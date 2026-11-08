import { redirect } from '@sveltejs/kit';

// The journey page was the old home page; the course catalogue replaced it.
export const GET = () => {
  throw redirect(308, '/');
};
