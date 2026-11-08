<script lang="ts">
  import { onMount } from 'svelte';
  import { shellEvent } from '$lib/redesign/events';
  import CourseCard from '$lib/components/redesign/CourseCard.svelte';
  import Rail from '$lib/components/redesign/Rail.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { computeTotals, courseStats, examplesIn } from '$lib/redesign/progress';
  import type { HomePageData } from '$lib/redesign/types';
  import { PLACEHOLDER_COURSES, type Subject } from '$lib/redesign/subjects';

  export let data: HomePageData & { subject: Subject };

  $: subject = data.subject;
  // Counted again if the learner moves between subjects without leaving the page.
  let viewed = '';
  $: if (typeof window !== 'undefined' && subject.id !== viewed) { viewed = subject.id; shellEvent('subject_viewed', subject.id); }
  $: totals = computeTotals(data.levels, $courseStats);
  $: pct = totals.total ? (totals.learned / totals.total) * 100 : 0;

  const first = (text: string) => text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  // Only Endgames has courses so far; other subjects show what is coming.
  $: levels = subject.live ? data.levels : [];
  // The first unfinished course is "up next".
  $: next = levels.flatMap((level) => level.courses.map((course) => ({ course, level })))
    .find(({ course }) => ($courseStats[course.id]?.learnedLessons ?? 0) < course.lessons.length);
  $: planned = subject.live ? [] : PLACEHOLDER_COURSES.filter((c) => c.subject === subject.id);
  $: nextStarted = next ? ($courseStats[next.course.id]?.learned ?? 0) > 0 : false;
</script>

<svelte:head><title>{subject.name} | ConvertChess</title></svelte:head>

<div class="page s-{subject.id}">
  <div class="main">
    <a class="back" href="/"><ShellIcon name="back" size={16} /> All subjects</a>

    <header class="banner">
      <span class="badge"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="52" height="52" /></span>
      <div class="copy">
        <span class="ui-eyebrow">{subject.live ? 'Subject' : 'Coming soon'}</span>
        <h1 class="ui-h1">{subject.name}</h1>
        <p class="ui-lede">{subject.blurb}</p>
      </div>
      {#if subject.live}
        <div class="meter"><span>{totals.learned} / {totals.total}</span><small>positions learned</small><span class="ui-bar"><i style="width:{pct}%"></i></span></div>
      {/if}
    </header>

    {#if !subject.live}
      <p class="soon-note"><ShellIcon name="spark" size={16} /> {subject.name} courses are being built. Here is what is planned. <a href="/learn/endgames">Try Endgames meanwhile <ShellIcon name="arrow" size={14} stroke={2.5} /></a></p>
    {/if}

    {#if next}
      <a class="next ui-card" href="/learn/{subject.id}/{next.course.id}" on:click={() => shellEvent('subject_up_next', subject.id)}>
        <div><span class="ui-eyebrow">{nextStarted ? 'Pick up where you left off' : 'Up next'}</span><h2>{next.course.title}</h2><p>{first(next.course.description)}</p></div>
        <span class="ui-btn">{nextStarted ? 'Continue' : 'Start'} <ShellIcon name="arrow" size={16} stroke={2.5} /></span>
      </a>
    {/if}

    {#if planned.length}
      <div class="grid planned">
        {#each planned as course (course.id)}
          <CourseCard href={null} title={course.title} description={course.description} fen={course.fen} subject={course.subject} kicker="{subject.name} · coming soon" access="soon" />
        {/each}
      </div>
    {/if}

    {#each levels as level (level.id)}
      <div class="stage"><span class="ui-chip">{level.label}</span><strong>{level.name}</strong><i></i><small>{level.courses.length} courses</small></div>
      <div class="grid">
        {#each level.courses as course (course.id)}
          <CourseCard
            href="/learn/{subject.id}/{course.id}" title={course.title} description={first(course.description)} fen={course.startFen}
            subject="endgames" kicker="Endgames · {level.label} stage" access={course.free ? 'free' : 'premium'}
            progress={{ done: $courseStats[course.id]?.learned ?? 0, total: examplesIn(course) }} />
        {/each}
      </div>
    {/each}
  </div>

  <Rail />
</div>

<style>
  .page { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 32px; align-items: start; }
  .main { min-width: 0; }
  .back { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 20px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .banner {
    display: flex; align-items: center; gap: 20px; padding: 24px 28px; border-radius: var(--r-xl);
    background: color-mix(in srgb, var(--c) 14%, var(--surface)); border: 1px solid color-mix(in srgb, var(--c) 40%, var(--line));
  }
  .badge { display: grid; place-items: center; flex: none; width: 84px; height: 84px; border-radius: 24px; background: color-mix(in srgb, var(--c) 24%, var(--surface-2)); box-shadow: 0 5px 0 color-mix(in srgb, var(--c) 35%, var(--bg)); }
  .copy { flex: 1; min-width: 0; }
  .copy .ui-eyebrow { color: var(--c); }
  .copy .ui-h1 { margin-top: 6px; font-size: clamp(28px, 3vw, 36px); }
  .copy .ui-lede { margin-top: 6px; font-size: 14px; }
  .meter { flex: none; width: 170px; display: grid; gap: 4px; }
  .meter span:first-child { font-size: 22px; font-weight: 900; letter-spacing: -.03em; }
  .meter small { color: var(--muted); font-size: 11px; font-weight: 700; margin-bottom: 4px; }
  .soon-note { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 16px; padding: 13px 16px; border: 1px dashed var(--line-strong); border-radius: var(--r-md); color: var(--muted); font-size: 13px; }
  .soon-note a { display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-weight: 850; }

  .next { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-top: 20px; padding: 22px 26px; transition: border-color .15s; }
  .next:hover { border-color: var(--c); }
  .next h2 { margin: 6px 0 4px; font-size: 20px; font-weight: 900; letter-spacing: -.02em; }
  .next p { margin: 0; color: var(--muted); font-size: 14px; }
  .next .ui-eyebrow { color: var(--c); }
  .stage { display: flex; align-items: center; gap: 10px; margin: 30px 0 14px; }
  .stage .ui-chip { background: var(--surface-3); color: var(--accent); }
  .stage strong { font-size: 13px; }
  .stage i { flex: 1; height: 1px; background: var(--line); }
  .stage small { color: var(--faint); font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .planned { margin-top: 20px; opacity: .8; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }

  @media (max-width: 1100px) { .page { grid-template-columns: 1fr; } }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } .next { flex-direction: column; align-items: flex-start; } }
  @media (max-width: 640px) { .banner { flex-wrap: wrap; padding: 20px; } .meter { width: 100%; } .badge { width: 64px; height: 64px; } .badge img { width: 40px; height: 40px; } }
</style>
