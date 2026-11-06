import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { skillById } from '$lib/levels';
import { MASTERY_SETS } from '$lib/journey/masterySets';
import { convertItCount, holdTheDrawCount, puzzleCount, safeOrBlunderCount } from '$lib/server/courseArcade';

// What a course offers, for the mode list on the game pages: the same counts
// the lesson page's tiles show. Nothing here is player-specific.
export const GET: RequestHandler = ({ url }) => {
  const id = url.searchParams.get('course') ?? '';
  const found = skillById(id);
  if (!found) return json({ error: 'unknown_course' }, { status: 404 });
  return json(
    {
      name: found.skill.name,
      masteryTotal: MASTERY_SETS[id]?.length || 3,
      counts: {
        'convert-it': convertItCount(id),
        'hold-the-draw': holdTheDrawCount(id),
        'safe-or-blunder': safeOrBlunderCount(id),
        puzzles: puzzleCount(id),
      },
    },
    { headers: { 'cache-control': 'public, max-age=300, s-maxage=3600' } },
  );
};
