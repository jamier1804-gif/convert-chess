<script lang="ts">
  import { onMount } from 'svelte';
  import '$lib/styles/theme.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { readLineProgress } from '$lib/courses/progress';
  import type { CourseLevelListing, CourseListing } from '$lib/courses/types';
  import { SITE_URL } from '$lib/siteUrl';

  interface PublicCourseLesson extends CourseLevelListing {
    isFree: boolean;
    hasPractice: boolean;
  }

  export let data: {
    track: { id: string; title: string; description: string };
    course: CourseListing;
    lessons: PublicCourseLesson[];
    seoTitle: string;
    metaDescription: string;
  };

  let completedLessonIds = new Set<string>();
  let practisedLessonIds = new Set<string>();

  onMount(() => {
    completedLessonIds = new Set(
      data.lessons
        .filter((lesson) => readLineProgress(data.course.id, lesson.id).learnCompletedAt)
        .map((lesson) => lesson.id),
    );
    practisedLessonIds = new Set(
      data.lessons
        .filter((lesson) => lesson.hasPractice && readLineProgress(data.course.id, lesson.id).challengeCompletedAt)
        .map((lesson) => lesson.id),
    );
  });

  $: practiceTotal = data.lessons.filter((l) => l.hasPractice).length;
  $: nextLesson = data.lessons.find((l) => !completedLessonIds.has(l.id)) ?? data.lessons[0];
  $: nextPractice = data.lessons.find((l) => l.hasPractice && completedLessonIds.has(l.id) && !practisedLessonIds.has(l.id));

  $: canonicalUrl = `${SITE_URL}/courses/${encodeURIComponent(data.course.id)}`;
  $: structuredData = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Course',
        '@id': `${canonicalUrl}#course`,
        name: data.course.title,
        description: data.metaDescription,
        url: canonicalUrl,
        inLanguage: 'en-GB',
        provider: { '@type': 'Organization', name: 'ConvertChess', url: SITE_URL },
        hasPart: data.lessons.map((lesson) => ({
          '@type': 'LearningResource',
          name: lesson.title,
          description: lesson.description,
          url: `${canonicalUrl}/${encodeURIComponent(lesson.id)}/learn`,
          isAccessibleForFree: lesson.isFree,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Interactive chess endgame lessons', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: data.track.title, item: SITE_URL },
          { '@type': 'ListItem', position: 3, name: data.course.title, item: canonicalUrl },
        ],
      },
    ],
  }).replace(/</g, '\\u003c');
  $: structuredDataTag = '<script type="application/ld+json">' + structuredData + '</scr' + 'ipt>';
</script>

<svelte:head>
  <title>{data.seoTitle}</title>
  <meta name="description" content={data.metaDescription} />
  <meta property="og:title" content={data.seoTitle} />
  <meta property="og:description" content={data.metaDescription} />
  <meta name="twitter:title" content={data.seoTitle} />
  <meta name="twitter:description" content={data.metaDescription} />
  {@html structuredDataTag}
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="page-root">
  <nav class="breadcrumbs" aria-label="Breadcrumb">
    <a href="/">Courses</a>
    <span aria-hidden="true">›</span>
    <span aria-current="page">{data.course.title}</span>
  </nav>

  <header class="course-head">
    <span class="course-label">Interactive chess course</span>
    <h1 class="course-title">{data.course.title}</h1>
    <p class="course-desc">{data.course.description}</p>
    {#if data.track.title !== data.course.title}<p class="track-context">Part of <strong>{data.track.title}</strong>. {data.track.description}</p>{/if}
  </header>

  {#if data.course.available}
    <section class="modes" aria-label="Your progress in this course">
      <a class="mode learn" href={`/courses/${data.course.id}/${nextLesson.id}/learn`} data-sveltekit-reload>
        <strong>Learn</strong>
        <span>discover the technique</span>
        <b>{completedLessonIds.size}/{data.lessons.length}<small>learned</small></b>
      </a>
      <a class="mode practice" class:idle={!nextPractice} href={nextPractice ? `/courses/${data.course.id}/${nextPractice.id}/practice` : '#syllabus-title'}>
        <strong>Practice</strong>
        <span>{nextPractice ? 'fight back against the engine' : 'learn a lesson to unlock'}</span>
        <b>{practisedLessonIds.size}/{practiceTotal}<small>perfected</small></b>
      </a>
    </section>

    <section class="syllabus" aria-labelledby="syllabus-title">
      <div class="section-head">
        <div>
          <p class="section-kicker">Course syllabus</p>
          <h2 id="syllabus-title">Learn the technique step by step</h2>
        </div>
        <span>{data.lessons.length} {data.lessons.length === 1 ? 'lesson' : 'lessons'} · first two examples free</span>
      </div>

      <div class="lines-list">
        {#each data.lessons as lesson, index (lesson.id)}
          <a class="line-row" href={`/courses/${data.course.id}/${lesson.id}/learn`} data-sveltekit-reload>
            <div class="line-board"><MiniBoard fen={lesson.startFen} size={92} /></div>
            <span class="lesson-number" aria-hidden="true">{index + 1}</span>
            <div class="line-info">
              <div class="line-name-row">
                <h3>{lesson.title}</h3>
                {#if completedLessonIds.has(lesson.id)}<span class="completion-tick" aria-label="Completed">✓</span>{/if}
              </div>
              <p>{lesson.description}</p>
            </div>
            <span class="line-arrow" aria-hidden="true">›</span>
          </a>
          {#if lesson.hasPractice}
            <a class="practice-link" class:done={practisedLessonIds.has(lesson.id)} href={`/courses/${data.course.id}/${lesson.id}/practice`}>
              {practisedLessonIds.has(lesson.id) ? 'Practised ✓' : 'Practice'}
            </a>
          {/if}
        {/each}
      </div>
    </section>

  {:else}
    <section class="planned-syllabus" aria-labelledby="planned-syllabus-title">
      <span class="planned-badge">Coming soon</span>
      <h2 id="planned-syllabus-title">Planned lessons</h2>
      <ol>
        {#each data.course.lessons ?? [] as lesson, index}
          <li><span>{index + 1}</span>{lesson}</li>
        {/each}
      </ol>
      <p>Positions and interactive exercises have not been generated yet.</p>
    </section>
  {/if}

  <Footer />
</main>

<style>
  .page-root { max-width: 900px; margin: 0 auto; padding: 32px 40px 60px; font-family: 'Inter', sans-serif; min-height: 100vh; }
  .breadcrumbs { display: flex; flex-wrap: wrap; gap: 7px; margin: 4px 0 28px; color: #77736c; font-size: 0.78rem; }
  .breadcrumbs a { color: #9d9990; text-decoration: none; }
  .breadcrumbs a:hover { color: #7ee29a; }
  .course-head { max-width: 72ch; margin-bottom: 38px; }
  .course-label, .section-kicker { margin: 0; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #62db84; }
  .course-title { font-size: clamp(2rem, 5vw, 3.2rem); font-weight: 900; line-height: 1.06; letter-spacing: -0.035em; margin: 9px 0 14px; color: #f2f0ec; }
  .course-desc { color: #c4c0b7; font-size: 1.08rem; line-height: 1.7; margin: 0; }
  .track-context { color: #8f8c84; font-size: 0.9rem; line-height: 1.6; margin: 18px 0 0; }
  .track-context strong { color: #b8b4ab; }
  .section-head { display: flex; justify-content: space-between; align-items: end; gap: 20px; margin-bottom: 18px; }
  .section-head h2 { margin: 7px 0 0; color: #f2f0ec; font-size: 1.35rem; }
  .section-head > span { color: #77736c; font-size: 0.82rem; }
  .lines-list { display: flex; flex-direction: column; gap: 14px; }
  .line-row { display: flex; align-items: center; gap: 18px; padding: 18px 22px; border-radius: 16px; border: 1px solid #2b2925; background: linear-gradient(158deg, #1d1c19, #151310); color: inherit; text-decoration: none; transition: border-color 0.18s ease, transform 0.18s ease; }
  .line-row:hover { border-color: rgba(67,199,106,0.55); transform: translateY(-1px); }
  .line-board { flex-shrink: 0; border-radius: 8px; overflow: hidden; }
  .lesson-number { width: 28px; height: 28px; display: grid; place-items: center; flex-shrink: 0; border-radius: 50%; background: #26241f; color: #8e8a82; font-size: 0.75rem; font-weight: 800; }
  .line-info { min-width: 0; flex: 1; }
  .line-name-row { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
  .line-name-row h3 { margin: 0; font-size: 1.12rem; font-weight: 800; color: #f2f0ec; }
  .line-info p { margin: 6px 0 0; color: #aeaba2; font-size: 0.92rem; line-height: 1.55; }
  .completion-tick { width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; color: #06140a; background: #43c76a; font-size: 0.78rem; font-weight: 1000; }
  .line-arrow { color: #6f6c66; font-size: 1.8rem; }
  .modes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 30px; }
  .mode { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; padding: 16px 18px; border-radius: 14px; text-decoration: none; border: 1px solid #263824; background: #11170d; color: #e7e4dd; }
  .mode.learn { background: #163a22; border-color: #2f8f4e; }
  .mode.idle { opacity: 0.6; }
  .mode strong { font-size: 1.1rem; }
  .mode span { grid-column: 1; color: #99958d; font-size: 0.8rem; }
  .mode b { grid-column: 2; grid-row: 1 / 3; text-align: right; font-size: 1.5rem; color: #7ee29a; }
  .mode small { display: block; font-size: 0.7rem; font-weight: 500; color: #99958d; }
  .practice-link { display: inline-block; margin: 6px 0 0 8px; padding: 5px 12px; border-radius: 999px; border: 1px solid #2f8f4e; color: #62db84; font-size: 0.8rem; font-weight: 700; text-decoration: none; }
  .practice-link.done { background: #163a22; }
  @media (max-width: 560px) { .modes { grid-template-columns: 1fr; } }
  .planned-syllabus { max-width: 720px; padding: 24px; border-radius: 16px; border: 1px solid #2b2925; background: linear-gradient(158deg, #1d1c19, #151310); }
  .planned-badge { display: inline-flex; margin-bottom: 14px; padding: 6px 11px; border-radius: 999px; background: #17351f; color: #72e294; font-size: 0.75rem; font-weight: 800; }
  .planned-syllabus h2 { margin: 0 0 16px; color: #f2f0ec; font-size: 1.15rem; }
  .planned-syllabus ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .planned-syllabus li { display: flex; align-items: center; gap: 12px; color: #c3c0b8; }
  .planned-syllabus li span { width: 26px; height: 26px; display: grid; place-items: center; flex-shrink: 0; border-radius: 50%; background: #26241f; color: #77736b; font-size: 0.75rem; font-weight: 800; }
  .planned-syllabus p { margin: 18px 0 0; color: #77736b; font-size: 0.82rem; }
  @media (max-width: 640px) {
    .page-root { padding: 24px 16px 48px; }
    .line-row { gap: 12px; padding: 14px; }
    .line-board { display: none; }
    .lesson-number { width: 25px; height: 25px; }
    }
</style>
