import { redirect } from '@sveltejs/kit';

// The Daily Endgame is retired; old links and emails land on the courses.
export const GET = () => {
  throw redirect(307, '/');
};
