import { getUserFromRequest, type AuthedUser } from '$lib/server/auth';
import { getEffectiveTier, type Tier } from '$lib/server/quotas';

export interface LessonAccessActor {
  userId: string | null;
  tier: Tier;
}

export interface LessonAccessDependencies {
  getUser(request: Request): Promise<AuthedUser | null>;
  getTier(userId: string | null): Promise<Tier>;
}

const productionDependencies: LessonAccessDependencies = {
  getUser: getUserFromRequest,
  getTier: getEffectiveTier,
};

export function mayReadLesson(isFree: boolean, actor: LessonAccessActor): boolean {
  return isFree || actor.tier === 'premium';
}

/**
 * Resolve identity and subscription status on the server. A browser's tier
 * store is never consulted and a caller-supplied user id is never trusted.
 */
export async function authorizeLessonRequest(
  request: Request,
  isFree: boolean,
  dependencies: LessonAccessDependencies = productionDependencies,
): Promise<{ allowed: boolean; actor: LessonAccessActor }> {
  // Public lessons are deliberately available to guests. There is no reason
  // to spend an auth lookup on them, and their protected payload is limited to
  // that one lesson by protectedLessonCourse().
  if (isFree) return { allowed: true, actor: { userId: null, tier: 'free' } };

  const user = await dependencies.getUser(request);
  if (!user) return { allowed: false, actor: { userId: null, tier: 'free' } };

  const tier = await dependencies.getTier(user.id);
  const actor = { userId: user.id, tier };
  return { allowed: mayReadLesson(false, actor), actor };
}

export const PRIVATE_LESSON_HEADERS = {
  'cache-control': 'private, no-store, max-age=0',
  'vary': 'Authorization',
} as const;

// Free lesson payloads are intentionally public. Let the browser and edge
// cache them so repeat visitors do not pay another Render + database round
// trip. Premium payloads must continue using PRIVATE_LESSON_HEADERS.
export const PUBLIC_LESSON_HEADERS = {
  // Keep the shared TTL short: if catalogue ordering ever changes which
  // lessons are free, an old public response must age out promptly.
  'cache-control': 'public, max-age=60, s-maxage=300, must-revalidate',
} as const;
