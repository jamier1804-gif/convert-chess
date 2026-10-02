<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import '$lib/styles/theme.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { COURSE_PRACTICE_LINE_ID, readLineProgress } from '$lib/courses/progress';
  import type { Course, CourseListing, Line } from '$lib/courses/types';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { isFreeCourse } from '$lib/courses/entitlements';
  import { isLineUnderReview, type ReviewFlagsManifest } from '$lib/courses/reviewFlags';
  import { courseLearnLines } from '$lib/courses/learnLines';

  export let data: { course: Course | null; listing: CourseListing | null; reviewFlags: ReviewFlagsManifest | null };

  const courseId = $page.params.courseId as string;

  type Phase = 'loading' | 'not-found' | 'ready';
  let phase: Phase = data.course || data.listing ? 'ready' : 'loading';
  let course: Course | null = data.course ?? null;
  const plannedCourse = data.listing;

  interface LineRow {
    line: Line;
    completed: boolean;
    underReview: boolean;
  }
  let learnLines = data.course ? courseLearnLines(data.course) : [];
  let rows: LineRow[] = learnLines.map((line) => ({
    line,
    completed: false,
    underReview: isLineUnderReview(data.reviewFlags, courseId, line.id),
  }));
  let practiceCompleted = false;
  $: courseLocked = !isFreeCourse(courseId) && $tierState.loaded && !$isPremium;

  onMount(async () => {
    try {
      if (plannedCourse) { phase = 'ready'; return; }
      if (!course) { phase = 'not-found'; return; }
      learnLines = courseLearnLines(course);
      rows = learnLines.map((line) => {
        const p = readLineProgress(course!.id, line.id);
        return {
          line,
          completed: !!p.learnCompletedAt,
          underReview: isLineUnderReview(data.reviewFlags, courseId, line.id),
        };
      });
      practiceCompleted = !!readLineProgress(course.id, COURSE_PRACTICE_LINE_ID).learnCompletedAt;
      phase = 'ready';
    } catch {
      phase = 'not-found';
    }
  });
</script>

<svelte:head>
  <title>{course?.title ?? plannedCourse?.title ?? 'Course'} — ConvertChess</title>
  <meta name="description" content={course?.description ?? plannedCourse?.description ?? 'Learn a practical chess endgame technique with interactive, step-by-step training.'} />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref="/" backLabel="Home" />

<div class="page-root">
  {#if phase === 'loading'}
    <p class="loading-text">Loading…</p>
  {:else if phase === 'not-found'}
    <div class="empty">
      <h1>Couldn't find that course</h1>
      <a class="empty-cta" href="/">Back to home →</a>
    </div>
  {:else if plannedCourse}
    <header class="course-head planned-head">
      <span class="course-label">Course roadmap</span>
      <h1 class="course-title">{plannedCourse.title}</h1>
      <p class="course-desc">{plannedCourse.description}</p>
      <span class="planned-badge">Coming soon</span>
    </header>

    <section class="planned-syllabus" aria-labelledby="planned-syllabus-title">
      <h2 id="planned-syllabus-title">Planned lessons</h2>
      <ol>
        {#each plannedCourse.lessons ?? [] as lesson, index}
          <li><span>{index + 1}</span>{lesson}</li>
        {/each}
      </ol>
      <p>Positions and interactive exercises have not been generated yet.</p>
    </section>
  {:else if course}
    <header class="course-head">
      <span class="course-label">Course</span>
      <h1 class="course-title">{course.title}</h1>
      <p class="course-desc">{course.description}</p>
      {#if courseLocked}
        <div class="premium-notice">
          <strong>Premium course</strong>
          <span>Preview the syllabus below, then start a 7-day trial to train every level.</span>
          <a href="/pricing">Unlock every course →</a>
        </div>
      {:else if isFreeCourse(courseId)}
        <span class="free-badge">Free starter course</span>
      {/if}
    </header>

    <div class="lines-list">
      {#each rows as row (row.line.id)}
        {#if row.underReview}
          <div class="line-row line-under-review" aria-disabled="true">
            <div class="line-board"><MiniBoard fen={row.line.startFen} size={92} /></div>
            <div class="line-info">
              <div class="line-name-row">
                <span class="line-name">{row.line.name}</span>
                <span class="review-badge">Under review</span>
              </div>
              <p class="line-desc">This level is temporarily unavailable while we check it. Nothing is lost — it'll return once it's verified.</p>
            </div>
          </div>
        {:else}
          <a class="line-row" class:line-locked={courseLocked} href={courseLocked ? '/pricing' : `/courses/${course.id}/${row.line.id}/learn`} data-sveltekit-reload>
            <div class="line-board"><MiniBoard fen={row.line.startFen} size={92} /></div>
            <div class="line-info">
              <div class="line-name-row">
                <span class="line-name">{row.line.name}</span>
                {#if row.completed}<span class="completion-tick" aria-label="Completed">✓</span>{/if}
              </div>
              <p class="line-desc">{row.line.techniqueSummary}</p>
            </div>
            <span class="line-arrow" aria-hidden="true">{courseLocked ? '🔒' : '›'}</span>
          </a>
        {/if}
      {/each}

      <a class="line-row practice-row" class:line-locked={courseLocked} href={courseLocked ? '/pricing' : `/courses/${course.id}/practice`} data-sveltekit-reload>
        <div class="line-board"><MiniBoard fen={course.lines[0]?.startFen ?? 'start'} size={92} /></div>
        <div class="line-info">
          <div class="line-name-row">
            <span class="line-name">Level {learnLines.length + 1} — Course Practice</span>
            {#if practiceCompleted}<span class="completion-tick" aria-label="Completed">✓</span>{/if}
          </div>
          <p class="line-desc">Face every course position without guidance. Reveal a hint only when you need one.</p>
        </div>
        <span class="line-arrow" aria-hidden="true">{courseLocked ? '🔒' : '›'}</span>
      </a>
    </div>
  {/if}
</div>

<style>
  .page-root {
    max-width: 900px; margin: 0 auto; padding: 32px 40px 60px;
    font-family: 'Inter', sans-serif; min-height: 100vh;
  }
  .loading-text { color: #9a978f; text-align: center; margin-top: 20vh; }
  .empty { max-width: 44ch; margin: 15vh auto 0; text-align: center; }
  .empty h1 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 16px; }
  .empty-cta { display: inline-block; background: #43c76a; color: #06140a; font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px; }

  .course-head { margin: 8px 0 28px; }
  .course-label {
    font-size: 0.7rem; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase; color: #62db84;
  }
  .course-title {
    font-size: clamp(1.7rem, 3vw, 2.3rem); font-weight: 900; letter-spacing: -0.03em;
    margin: 8px 0 10px; color: #f2f0ec;
  }
  .course-desc { color: #918e86; font-size: 0.95rem; line-height: 1.55; max-width: 65ch; margin: 0; }
  .free-badge { display: inline-flex; margin-top: 14px; padding: 5px 10px; border-radius: 999px; background: #17351f; color: #72e294; font-size: 0.75rem; font-weight: 800; }
  .premium-notice { margin-top: 18px; padding: 16px 18px; border: 1px solid #334121; border-radius: 12px; background: #11170d; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; color: #aaa79f; }
  .premium-notice strong { color: #dcebb8; }
  .premium-notice a { margin-left: auto; color: #44cc44; font-weight: 800; text-decoration: none; }

  .planned-head { max-width: 70ch; }
  .planned-badge {
    display: inline-flex; margin-top: 16px; padding: 6px 11px; border-radius: 999px;
    background: #17351f; color: #72e294; font-size: 0.75rem; font-weight: 800;
  }
  .planned-syllabus {
    max-width: 720px; padding: 24px; border-radius: 16px;
    border: 1px solid #2b2925; background: linear-gradient(158deg, #1d1c19, #151310);
  }
  .planned-syllabus h2 { margin: 0 0 16px; color: #f2f0ec; font-size: 1.15rem; }
  .planned-syllabus ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .planned-syllabus li { display: flex; align-items: center; gap: 12px; color: #c3c0b8; }
  .planned-syllabus li span {
    width: 26px; height: 26px; display: grid; place-items: center; flex-shrink: 0;
    border-radius: 50%; background: #26241f; color: #77736b; font-size: 0.75rem; font-weight: 800;
  }
  .planned-syllabus p { margin: 18px 0 0; color: #77736b; font-size: 0.82rem; }

  .lines-list { display: flex; flex-direction: column; gap: 14px; }
  .line-row {
    display: flex; align-items: center; gap: 20px; padding: 18px 22px;
    border-radius: 16px; border: 1px solid #2b2925;
    background: linear-gradient(158deg, #1d1c19, #151310);
    color: inherit; text-decoration: none;
    transition: border-color 0.18s ease, transform 0.18s ease;
  }
  .line-row:hover { border-color: rgba(67,199,106,0.55); transform: translateY(-1px); }
  .line-row.line-locked { opacity: 0.72; }
  .line-row.line-under-review { opacity: 0.6; cursor: default; }
  .review-badge {
    display: inline-flex; padding: 3px 9px; border-radius: 999px;
    background: #3a2f14; color: #e0b862; font-size: 0.7rem; font-weight: 800;
    letter-spacing: 0.02em; text-transform: uppercase;
  }
  .practice-row { border-color: rgba(67,199,106,0.28); }
  .line-board { flex-shrink: 0; border-radius: 8px; overflow: hidden; }
  .line-info { min-width: 0; flex: 1; }
  .line-name-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .line-name { font-size: 1.15rem; font-weight: 800; color: #f2f0ec; }
  .completion-tick {
    width: 23px; height: 23px; flex-shrink: 0; display: grid; place-items: center;
    border-radius: 50%; color: #06140a; background: #43c76a; font-size: 0.82rem; font-weight: 1000;
  }
  .line-desc { margin: 6px 0 0; color: #aeaba2; font-size: 0.92rem; line-height: 1.55; }
  .line-arrow { flex-shrink: 0; color: #6f6c66; font-size: 1.8rem; line-height: 1; }

  @media (max-width: 640px) {
    .page-root { padding: 24px 16px 48px; }
    .line-row { gap: 14px; padding: 14px; }
    .line-board { display: none; }
  }
</style>
