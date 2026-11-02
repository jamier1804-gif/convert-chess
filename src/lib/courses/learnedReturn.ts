// Google sign-in fully reloads the app at the return path, which drops the
// in-memory `learnedThisVisit` Set (see progress.ts) along with everything
// else guest-only state. A guest who finishes a lesson and taps "Save" would
// otherwise land signed-in with that lesson unrecorded. Carrying the just-
// finished lesson through the OAuth round trip as a query param lets the
// destination page mark it learned itself, once it can see the user is
// actually signed in.

export interface LearnedLessonRef {
  courseId: string;
  lessonId: string;
}

/** Appends `learned=<courseId>.<lessonId>` to an internal href, preserving any existing query and hash. */
export function withLearnedLesson(href: string, courseId: string, lessonId: string): string {
  if (!href.startsWith('/')) return href;
  const hashIndex = href.indexOf('#');
  const hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
  const base = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  const separator = base.includes('?') ? '&' : '?';
  const param = `learned=${encodeURIComponent(`${courseId}.${lessonId}`)}`;
  return `${base}${separator}${param}${hash}`;
}

/** The `learned` lesson named by the URL, only if it exactly matches one of `allowed`. */
export function learnedLessonFromUrl(url: URL, allowed: LearnedLessonRef[]): LearnedLessonRef | null {
  const raw = url.searchParams.get('learned');
  if (!raw) return null;
  const match = allowed.find((entry) => `${entry.courseId}.${entry.lessonId}` === raw);
  return match ? { courseId: match.courseId, lessonId: match.lessonId } : null;
}

/** This URL's path, query and hash with the `learned` param stripped. */
export function withoutLearnedParam(url: URL): string {
  const params = new URLSearchParams(url.searchParams);
  params.delete('learned');
  const search = params.toString();
  return `${url.pathname}${search ? `?${search}` : ''}${url.hash}`;
}
