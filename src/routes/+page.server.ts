import type { PageServerLoad } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { LEVELS } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { lessonExampleCount } from '$lib/server/protectedLessonContent';
import { ratingCommunityStats } from '$lib/server/ratingCommunity';
import type { CommunityStats } from '$lib/journey/community';

export type LessonInfo = Record<string, { title: string; isFree: boolean; fen: string; orientation: 'white' | 'black'; examples: number }>;
export type HomePageData = { lessonInfo: LessonInfo; testsThisWeek: number | null; community: CommunityStats | null };

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ratingTestsStartedThisWeek(): Promise<number | null> {
  const since = new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('funnel_step_counts')
    .select('count')
    .eq('step', 'rating_test_started')
    .gte('day', since);
  if (error) return null;
  return (data ?? []).reduce((sum, row) => sum + (Number(row.count) || 0), 0);
}

// Home is the Journey catalog. Player-specific progress is hydrated in the
// browser; this cacheable payload only contains stable lesson previews.
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const lessonInfo: LessonInfo = {};
  for (const level of LEVELS) {
    for (const skill of level.skills) {
      for (const ref of skill.lessons) {
        const found = findCatalogLesson(ref.courseId, ref.lessonId);
        if (!found) continue;
        const fen = found.lesson.startFen ?? '8/8/8/8/8/8/8/8 w - - 0 1';
        lessonInfo[`${ref.courseId}.${ref.lessonId}`] = {
          title: found.lesson.title,
          isFree: found.isFree,
          fen,
          orientation: fen.split(' ')[1] === 'b' ? 'black' : 'white',
          // Multi-example lessons show progress, and Premium ones a free preview.
          examples: await lessonExampleCount(ref.courseId, ref.lessonId),
        };
      }
    }
  }
  const [testsThisWeek, community] = await Promise.all([ratingTestsStartedThisWeek(), ratingCommunityStats()]);
  return { lessonInfo, testsThisWeek, community } satisfies HomePageData;
};
