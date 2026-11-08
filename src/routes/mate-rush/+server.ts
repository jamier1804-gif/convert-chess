import { redirect } from '@sveltejs/kit';

// Mate Rush is retired. Old links land on the practice hub.
export const GET = () => {
  throw redirect(308, '/practice');
};
