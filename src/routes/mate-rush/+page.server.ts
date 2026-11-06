import { redirect } from '@sveltejs/kit';

// Mate Rush is retired from the Arcade.
export const load = () => {
  throw redirect(307, '/');
};
