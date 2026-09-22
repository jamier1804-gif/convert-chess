<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import '$lib/styles/theme.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { readLineProgress, isPracticeUnlocked } from '$lib/courses/progress';
  import type { Course, Line } from '$lib/courses/types';

  const courseId = $page.params.courseId as string;

  type Phase = 'loading' | 'not-found' | 'ready';
  let phase: Phase = 'loading';
  let course: Course | null = null;

  interface LineRow {
    line: Line;
    learned: boolean;
    perfected: boolean;
    unlocked: boolean;
  }
  let rows: LineRow[] = [];

  onMount(async () => {
    try {
      const res = await fetch(`/courses/${courseId}.json`);
      if (!res.ok) { phase = 'not-found'; return; }
      course = await res.json();
      if (!course) { phase = 'not-found'; return; }
      rows = course.lines.map((line) => {
        const p = readLineProgress(course!.id, line.id);
        return {
          line,
          learned: !!p.learnCompletedAt,
          perfected: !!p.practicePerfectedAt,
          unlocked: isPracticeUnlocked(course!.id, line.id),
        };
      });
      phase = 'ready';
    } catch {
      phase = 'not-found';
    }
  });
</script>

<svelte:head>
  <title>{course ? course.title : 'Course'} — ConvertChess</title>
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
  {:else if course}
    <header class="course-head">
      <span class="course-label">Course</span>
      <h1 class="course-title">{course.title}</h1>
      <p class="course-desc">{course.description}</p>
    </header>

    <div class="lines-list">
      {#each rows as row, i (row.line.id)}
        <div class="line-row">
          <div class="line-board"><MiniBoard fen={row.line.startFen} size={92} /></div>
          <div class="line-info">
            <div class="line-name-row">
              <span class="line-index">{i + 1}</span>
              <span class="line-name">{row.line.name}</span>
              {#if row.perfected}<span class="line-tag tag-perfected">Perfected</span>
              {:else if row.learned}<span class="line-tag tag-learned">Learned</span>{/if}
            </div>
            <p class="line-desc">{row.line.techniqueSummary}</p>
          </div>
          <div class="line-actions">
            <a class="line-btn" href="/courses/{course.id}/{row.line.id}/learn">
              {row.learned ? 'Review' : 'Learn'}
            </a>
            <a
              class="line-btn"
              class:disabled={!row.unlocked}
              href={row.unlocked ? `/courses/${course.id}/${row.line.id}/practice` : undefined}
              aria-disabled={!row.unlocked}
            >
              Practice
            </a>
          </div>
        </div>
      {/each}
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
    font-size: 0.7rem; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase; color: #60a5fa;
  }
  .course-title {
    font-size: clamp(1.7rem, 3vw, 2.3rem); font-weight: 900; letter-spacing: -0.03em;
    margin: 8px 0 10px; color: #f2f0ec;
  }
  .course-desc { color: #918e86; font-size: 0.95rem; line-height: 1.55; max-width: 65ch; margin: 0; }

  .lines-list { display: flex; flex-direction: column; gap: 14px; }
  .line-row {
    display: flex; align-items: center; gap: 20px; padding: 18px 22px;
    border-radius: 16px; border: 1px solid #2b2925;
    background: linear-gradient(158deg, #1d1c19, #151310);
  }
  .line-board { flex-shrink: 0; border-radius: 8px; overflow: hidden; }
  .line-info { min-width: 0; flex: 1; }
  .line-name-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .line-index {
    width: 26px; height: 26px; flex-shrink: 0; display: grid; place-items: center;
    border-radius: 50%; background: #26252280; color: #a8a49c; font-size: 0.8rem; font-weight: 800;
  }
  .line-name { font-size: 1.15rem; font-weight: 800; color: #f2f0ec; }
  .line-tag {
    font-size: 0.65rem; font-weight: 900; letter-spacing: 0.06em; text-transform: uppercase;
    padding: 3px 9px; border-radius: 999px;
  }
  .tag-learned { color: #93c5fd; background: rgba(96,165,250,0.14); border: 1px solid rgba(96,165,250,0.32); }
  .tag-perfected { color: #62db84; background: rgba(67,199,106,0.14); border: 1px solid rgba(67,199,106,0.32); }
  .line-desc { margin: 6px 0 0; color: #aeaba2; font-size: 0.92rem; line-height: 1.55; }

  .line-actions { display: flex; gap: 10px; flex-shrink: 0; }
  .line-btn {
    padding: 10px 18px; border-radius: 10px; font-size: 0.88rem; font-weight: 800;
    color: #e6e3db; background: rgba(255,255,255,0.05); border: 1px solid #2f2d29; text-decoration: none;
    white-space: nowrap;
  }
  .line-btn:hover { background: rgba(255,255,255,0.09); }
  .line-btn.disabled { opacity: 0.4; pointer-events: none; }

  @media (max-width: 640px) {
    .page-root { padding: 24px 16px 48px; }
    .line-row { flex-wrap: wrap; }
    .line-actions { width: 100%; justify-content: flex-end; }
  }
</style>
