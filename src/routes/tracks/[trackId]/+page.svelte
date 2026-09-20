<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import CourseCard from '$lib/components/CourseCard.svelte';
  import { readLineProgress } from '$lib/courses/progress';
  import type { TracksFile, Track, Course } from '$lib/courses/types';

  const trackId = $page.params.trackId as string;

  type Phase = 'loading' | 'not-found' | 'ready';
  let phase: Phase = 'loading';
  let track: Track | null = null;

  interface CourseCardData {
    id: string; title: string; description: string; startFen: string;
    linesTotal: number; linesLearned: number; href: string; ctaLabel: string;
  }
  let availableCourses: CourseCardData[] = [];

  onMount(async () => {
    try {
      const res = await fetch('/tracks.json');
      if (!res.ok) { phase = 'not-found'; return; }
      const data: TracksFile = await res.json();
      track = data.tracks.find((t) => t.id === trackId) ?? null;
      if (!track) { phase = 'not-found'; return; }

      const cards: CourseCardData[] = [];
      for (const c of track.courses.filter((c) => c.available)) {
        try {
          const cRes = await fetch(`/courses/${c.id}.json`);
          if (!cRes.ok) continue;
          const course: Course = await cRes.json();
          const firstLine = course.lines[0];
          const learned = course.lines.filter((l) => readLineProgress(course.id, l.id).learnCompletedAt).length;
          cards.push({
            id: course.id,
            title: course.title,
            description: course.description,
            startFen: firstLine?.startFen ?? 'start',
            linesTotal: course.lines.length,
            linesLearned: learned,
            href: `/courses/${course.id}`,
            ctaLabel: learned > 0 ? 'Continue' : 'Start learning',
          });
        } catch { /* skip */ }
      }
      availableCourses = cards;
      phase = 'ready';
    } catch {
      phase = 'not-found';
    }
  });
</script>

<svelte:head>
  <title>{track ? track.title : 'Track'} — ConvertChess</title>
</svelte:head>

<Navbar showStreakAndProfile={true} backHref="/" backLabel="Home" />

<div class="page-root">
  {#if phase === 'loading'}
    <p class="loading-text">Loading…</p>
  {:else if phase === 'not-found'}
    <div class="empty">
      <h1>Couldn't find that track</h1>
      <a class="empty-cta" href="/">Back to home →</a>
    </div>
  {:else if track}
    <header class="track-head">
      <span class="track-label">Track</span>
      <h1 class="track-title">{track.title}</h1>
      <p class="track-desc">{track.description}</p>
    </header>

    <div class="courses-grid">
      {#each availableCourses as c (c.id)}
        <CourseCard
          title={c.title}
          description={c.description}
          startFen={c.startFen}
          linesTotal={c.linesTotal}
          linesLearned={c.linesLearned}
          href={c.href}
          ctaLabel={c.ctaLabel}
        />
      {/each}
      {#each track.courses.filter((c) => !c.available) as c (c.id)}
        <div class="course-card-soon">
          <span class="course-card-badge">Coming soon</span>
          <h3 class="course-card-title">{c.title}</h3>
          <p class="course-card-desc">{c.description}</p>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .page-root {
    max-width: 1040px; margin: 0 auto; padding: 32px 40px 60px;
    font-family: 'Inter', sans-serif; min-height: 100vh;
  }
  .loading-text { color: #9a978f; text-align: center; margin-top: 20vh; }
  .empty { max-width: 44ch; margin: 15vh auto 0; text-align: center; }
  .empty h1 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 16px; }
  .empty-cta { display: inline-block; background: #43c76a; color: #06140a; font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px; }

  .track-head { margin: 8px 0 28px; }
  .track-label {
    font-size: 0.7rem; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase; color: #60a5fa;
  }
  .track-title {
    font-size: clamp(1.7rem, 3vw, 2.3rem); font-weight: 900; letter-spacing: -0.03em;
    margin: 8px 0 10px; color: #f2f0ec;
  }
  .track-desc { color: #918e86; font-size: 0.95rem; line-height: 1.55; max-width: 60ch; margin: 0; }

  .courses-grid { display: flex; flex-wrap: wrap; gap: 18px; }
  .courses-grid > :global(.course-card) { flex: 1 1 calc(50% - 9px); max-width: calc(50% - 9px); }
  .course-card-soon {
    flex: 1 1 calc(50% - 9px); max-width: calc(50% - 9px); min-height: 196px;
    border-radius: 16px; padding: 22px; opacity: 0.7;
    border: 1px solid #2b2925; background: linear-gradient(158deg, #1d1c19, #151310);
    display: flex; flex-direction: column; gap: 8px;
  }
  .course-card-badge {
    align-self: flex-start; font-size: 0.63rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase;
    color: #a8b4c2; padding: 4px 10px; border-radius: 999px;
    background: color-mix(in srgb, #60a5fa 13%, transparent);
    border: 1px solid color-mix(in srgb, #60a5fa 30%, transparent);
  }
  .course-card-title { margin: 4px 0 0; font-size: 1.1rem; font-weight: 800; color: #f2f0ec; }
  .course-card-desc { margin: 0; color: #8f8c85; font-size: 0.85rem; line-height: 1.5; }

  @media (max-width: 640px) {
    .page-root { padding: 24px 16px 48px; }
    .courses-grid > :global(.course-card),
    .course-card-soon { flex-basis: 100%; max-width: 100%; }
  }
</style>
