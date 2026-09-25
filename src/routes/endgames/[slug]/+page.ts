import { error } from '@sveltejs/kit';
import { findEndgamePage } from '$lib/data/endgamePages';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
  const page = findEndgamePage(params.slug);
  if (!page) error(404, 'Endgame not found');
  return { endgamePage: page };
};
