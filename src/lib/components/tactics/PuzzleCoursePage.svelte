<script lang="ts">
  // One course of Tactics, Openings or Strategy, in the same layout as an endgame course: the course up top with one way
  // in, then its lessons. The Learn page is the only place courses are browsed; a card there opens this.
  import { onMount } from 'svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import type { Subject } from '$lib/redesign/subjects';
  import type { TacticsCourse } from '$lib/tactics/catalog';
  import { lessonHref } from '$lib/tactics/registry';
  import { lessonDone, loadTacticsProgress, tacticsProgress } from '$lib/tactics/progress';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { isPremium } from '$lib/stores/tier';
  import { FREE_PREMIUM_LESSONS_PER_DAY } from '$lib/limits';

  export let subject: Subject;
  export let course: TacticsCourse;

  onMount(() => { loadTacticsProgress(); shellEvent('course_viewed', subject.id, 'live'); });

  $: free = isFreeSkill(course.id);
  // Every course opens: a Premium course's lessons are a free account's daily lessons (each lesson checks with the server).
  $: done = (lessonId: string, count: number) => lessonDone($tacticsProgress, course.id, lessonId, count);
  $: finished = course.lessons.filter((l) => done(l.id, l.count)).length;
  $: next = course.lessons.find((l) => !done(l.id, l.count)) ?? course.lessons[0];
  $: started = finished > 0;
  $: pct = course.lessons.length ? (finished / course.lessons.length) * 100 : 0;
</script>

<svelte:head>
  <title>{course.title} | {subject.name} | ConvertChess</title>
  <meta name="description" content="{course.description} {course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'} in the {subject.name} course on ConvertChess." />
</svelte:head>

<div class="page s-{subject.id}">
  <a class="back" href="/?subject={subject.id}#courses"><ShellIcon name="back" size={16} /> Learn</a>

  <header class="hero ui-card">
    <div class="copy">
      <span class="ui-eyebrow">{subject.name} · {course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'}</span>
      <h1 class="ui-h1">{course.title}</h1>
      <p class="ui-lede">{course.description}</p>
      <div class="meta">
        {#if free}<span class="ui-chip">Free course</span>{:else}<span class="ui-chip">Premium course</span>{/if}
        <span>{finished} of {course.lessons.length} lessons done</span>
      </div>
      <a class="ui-btn" href={lessonHref(course, next.id)}>{started ? 'Continue' : 'Start course'} <ShellIcon name="arrow" size={16} stroke={2.5} /></a>
      {#if !free && !$isPremium}
        <p class="allowance">Free accounts open {FREE_PREMIUM_LESSONS_PER_DAY} Premium lessons a day. <a href="/pricing?from=locked_course&course={course.id}">Unlimited with Premium</a></p>
      {/if}
    </div>
    <div class="art" aria-hidden="true"><span class="board"><MiniBoard fen={course.fen} size={220} /></span></div>
  </header>

  <section>
    <h2 class="list-h">Lessons</h2>
    <ul class="lessons">
      {#each course.lessons as lesson, i (lesson.id)}
        {@const complete = done(lesson.id, lesson.count)}
        <li>
          <a class="ui-card lesson" href={lessonHref(course, lesson.id)}>
            <span class="num" class:done={complete}>{#if complete}<ShellIcon name="check" size={16} stroke={3} />{:else}{i + 1}{/if}</span>
            <span class="what"><strong>{lesson.title}</strong><small>{lesson.summary}</small></span>
            <ShellIcon name="chevron" size={16} />
          </a>
        </li>
      {/each}
    </ul>
    <div class="progress"><span class="ui-bar"><i style="width:{pct}%"></i></span></div>
  </section>
</div>

<style>
  .page { display: grid; gap: 28px; }
  .back { justify-self: start; display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .hero { display: grid; grid-template-columns: minmax(0, 1fr) 300px; overflow: hidden; background: color-mix(in srgb, var(--c) 10%, var(--surface)); border-color: color-mix(in srgb, var(--c) 35%, var(--line)); }
  .copy { padding: 30px 34px; }
  .copy .ui-eyebrow { color: var(--c); }
  .copy .ui-h1 { margin-top: 10px; }
  .copy .ui-lede { margin-top: 10px; max-width: 520px; }
  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin: 18px 0 22px; color: var(--muted); font-size: 12px; font-weight: 750; }
  .art { display: grid; place-items: center; padding: 24px; background: color-mix(in srgb, var(--c) 14%, var(--surface-2)); border-left: 1px solid var(--line); }
  .board { display: block; border-radius: 8px; box-shadow: 0 8px 0 rgba(0, 0, 0, .3); transform: rotate(-3deg); }
  .allowance { margin: 12px 0 0; color: var(--muted); font-size: 13px; font-weight: 700; }
  .allowance a { color: var(--accent); font-weight: 850; }
  .list-h { margin: 0 0 12px; font-size: 14px; letter-spacing: .02em; }
  .lessons { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .lesson { display: flex; align-items: center; gap: 14px; padding: 14px 16px; }
  .lesson:hover { border-color: var(--c); }
  .num { display: grid; place-items: center; flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--surface-3); font-size: 12px; font-weight: 800; }
  .num.done { background: var(--c); color: var(--accent-ink); }
  .what { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .what strong { font-size: 14px; font-weight: 850; }
  .what small { color: var(--muted); font-size: 12px; line-height: 1.4; }
  .progress { margin-top: 16px; }
  @media (max-width: 760px) {
    .hero { grid-template-columns: 1fr; }
    .art { display: none; }
    .copy { padding: 22px 20px; }
  }
</style>
