import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Retained for the catalog component's route-local type import. Requests to
// the old URL are permanently consolidated onto the homepage.
export type LessonInfo = Record<string, { title: string; isFree: boolean; fen: string; orientation: 'white' | 'black'; examples: number }>;

export const load: PageServerLoad = () => {
  throw redirect(308, '/');
};
