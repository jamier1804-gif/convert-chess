import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { skillById } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { protectedLessonChallenge } from '$lib/server/protectedLessonContent';
import type { SafeOrBlunderItem } from '$lib/challenges/types';

// GET /api/journey/skill/bonus?skillId= — one Safe or Blunder drill from the
// skill's own lessons, for the Mastery Test's bonus round. The Mastery Test
// is open to everyone (with a daily limit for free players), so this serves
// a single drill rather than a lesson's full challenge, even from a Premium
// lesson. 204 when the skill's lessons have no Safe or Blunder drills.
export const GET: RequestHandler = async ({ request, url, getClientAddress }) => {
  const found = skillById(url.searchParams.get('skillId') ?? '');
  if (!found?.skill.examTheme) return json({ error: 'skill_not_practisable' }, { status: 404 });

  const user = await getUserFromRequest(request);
  if (!checkRateLimit(`skill-bonus:${user?.id ?? getClientAddress()}`, 60, 86_400_000)) return json({ error: 'rate_limited' }, { status: 429 });

  const pool: { item: SafeOrBlunderItem; lessonTitle: string }[] = [];
  for (const ref of found.skill.lessons) {
    const challenge = await protectedLessonChallenge(ref.courseId, ref.lessonId);
    const title = findCatalogLesson(ref.courseId, ref.lessonId)?.lesson.title ?? found.skill.name;
    for (const item of challenge?.items ?? []) {
      if (item.kind === 'safe-or-blunder') pool.push({ item, lessonTitle: title });
    }
  }
  if (!pool.length) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  return json(pool[Math.floor(Math.random() * pool.length)], { headers: { 'cache-control': 'no-store' } });
};
