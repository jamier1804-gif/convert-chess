import type { RequestHandler } from './$types';
import { lessonCatalog } from '$lib/server/lessonCatalog';
import { ENDGAME_PAGES } from '$lib/data/endgamePages';
import { SITE_URL } from '$lib/siteUrl';
import { PUZZLE_SUBJECTS, ALL_PUZZLE_COURSES, lessonHref } from '$lib/tactics/registry';

interface SitemapEntry {
  path: string;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  priority: string;
}

const CORE_PAGES: SitemapEntry[] = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/review', changefreq: 'monthly', priority: '0.9' },
  { path: '/games', changefreq: 'monthly', priority: '0.6' },
  { path: '/how-it-works', changefreq: 'monthly', priority: '0.7' },
  { path: '/pricing', changefreq: 'monthly', priority: '0.7' },
  { path: '/practice', changefreq: 'monthly', priority: '0.6' },
  { path: '/practice/guess-the-elo', changefreq: 'monthly', priority: '0.5' },
  { path: '/about', changefreq: 'yearly', priority: '0.4' },
  { path: '/endgame-rush/mixed', changefreq: 'monthly', priority: '0.8' },
  { path: '/convert-it', changefreq: 'monthly', priority: '0.8' },
  { path: '/hold-the-draw', changefreq: 'monthly', priority: '0.8' },
  { path: '/safe-or-blunder', changefreq: 'monthly', priority: '0.8' },
  { path: '/support', changefreq: 'monthly', priority: '0.3' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.1' },
  { path: '/terms', changefreq: 'yearly', priority: '0.1' },
];

function xmlEscape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export const GET: RequestHandler = () => {
  const coursePages: SitemapEntry[] = lessonCatalog().tracks.flatMap((track) =>
    track.courses.filter((course) => course.available).map((course) => ({
      path: `/courses/${course.id}`,
      changefreq: 'monthly' as const,
      priority: '0.8',
    })),
  );
  const lessonPages: SitemapEntry[] = lessonCatalog().tracks.flatMap((track) =>
    track.courses.flatMap((course) => course.available
      ? (course.levels ?? []).map((lesson) => ({
          path: `/courses/${course.id}/${lesson.id}/learn`,
          changefreq: 'monthly' as const,
          priority: '0.7',
        }))
      : []),
  );
  const endgamePages: SitemapEntry[] = ENDGAME_PAGES.map((page) => ({
    path: `/endgames/${page.slug}`,
    changefreq: 'monthly',
    priority: '0.7',
  }));
  const subjectPages: SitemapEntry[] = Object.keys(PUZZLE_SUBJECTS).map((id) => ({
    path: `/learn/${id}`, changefreq: 'monthly', priority: '0.8',
  }));
  const puzzleLessonPages: SitemapEntry[] = ALL_PUZZLE_COURSES.flatMap((course) =>
    course.lessons.map((lesson) => ({ path: lessonHref(course, lesson.id), changefreq: 'monthly' as const, priority: '0.6' })));
  const entries = [...CORE_PAGES, ...subjectPages, ...endgamePages, ...coursePages, ...lessonPages, ...puzzleLessonPages];
  const urls = entries.map(({ path, changefreq, priority }) => [
    '  <url>',
    `    <loc>${xmlEscape(`${SITE_URL}${path}`)}</loc>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n')).join('\n');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=3600',
    },
  });
};
