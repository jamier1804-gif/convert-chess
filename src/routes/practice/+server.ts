import { redirect } from '@sveltejs/kit';

// The old Arcade hub address: the games now live inside the courses.
export const GET = () => {
  throw redirect(307, '/');
};
