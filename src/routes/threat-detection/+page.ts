import { redirect } from '@sveltejs/kit';

// Threat Detection was replaced by the Survive minigame.
// Redirect any old bookmarks/links to the new game.
export function load() {
  throw redirect(308, '/survive');
}
