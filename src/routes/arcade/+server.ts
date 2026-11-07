import { redirect } from '@sveltejs/kit';

// The standalone Arcade is retired: each game now lives inside the courses.
export const GET = () => {
  throw redirect(307, '/');
};
