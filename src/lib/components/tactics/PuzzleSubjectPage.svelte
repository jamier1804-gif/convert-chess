<script lang="ts">
  // The Learn page of a puzzle subject (Tactics, Openings): the banner, an "Up
  // next" card, and each course as a card with its lessons as a list.
  import { onMount } from 'svelte';
  import Rail from '$lib/components/redesign/Rail.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { subjectById } from '$lib/redesign/subjects';
  import { PUZZLE_SUBJECTS, lessonHref, lessonKey } from '$lib/tactics/registry';
  import type { PuzzleSubject } from '$lib/tactics/catalog';
  import { lessonDone, loadTacticsProgress, tacticsProgress, tacticsTotals } from '$lib/tactics/progress';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { isPremium } from '$lib/stores/tier';

  let { subjectId }: { subjectId: PuzzleSubject } = $props();

  const subject = $derived(subjectById(subjectId)!);
  const courses = $derived(PUZZLE_SUBJECTS[subjectId].courses);
  const planned = $derived(PUZZLE_SUBJECTS[subjectId].planned);

  onMount(() => { loadTacticsProgress(); shellEvent('subject_viewed', subjectId); });

  const solvedIn = (progress: typeof $tacticsProgress, courseId: string, lessonId: string, count: number) =>
    Math.min(progress[lessonKey(courseId, lessonId)]?.solved.length ?? 0, count);

  const totals = $derived(tacticsTotals($tacticsProgress, courses));
  // Tactics counts puzzles; Openings mixes reading and puzzles, so it counts lessons.
  const meter = $derived(subjectId === 'tactics'
    ? { done: totals.puzzlesSolved, total: totals.puzzles, unit: 'puzzles solved' }
    : { done: totals.lessonsDone, total: totals.lessons, unit: 'lessons finished' });
  const pct = $derived(meter.total ? (meter.done / meter.total) * 100 : 0);
  // A free account is pointed at a lesson it can open; only when those are done does "up next" reach a Premium one.
  const open = (courseId: string) => $isPremium || isFreeSkill(courseId);
  const unfinished = $derived(courses.flatMap((course) => course.lessons.map((lesson) => ({ course, lesson })))
    .filter(({ course, lesson }) => !lessonDone($tacticsProgress, course.id, lesson.id, lesson.count)));
  const next = $derived(unfinished.find(({ course }) => open(course.id)) ?? unfinished[0]);
  const nextStarted = $derived(next ? solvedIn($tacticsProgress, next.course.id, next.lesson.id, next.lesson.count) > 0 : false);
</script>

<svelte:head><title>{subject.name} | ConvertChess</title></svelte:head>

<div class="page s-{subjectId}">
  <div class="main">
    <a class="back" href="/"><ShellIcon name="back" size={16} /> All subjects</a>

    <header class="banner">
      <span class="badge"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="52" height="52" /></span>
      <div class="copy">
        <span class="ui-eyebrow">Subject</span>
        <h1 class="ui-h1">{subject.name}</h1>
        <p class="ui-lede">{subject.blurb}</p>
      </div>
      <div class="meter"><span>{meter.done} / {meter.total}</span><small>{meter.unit}</small><span class="ui-bar"><i style="width:{pct}%"></i></span></div>
    </header>

    {#if next}
      <a class="next ui-card" href={lessonHref(next.course, next.lesson.id)} onclick={() => shellEvent('subject_up_next', subjectId)}>
        <div><span class="ui-eyebrow">{nextStarted ? 'Pick up where you left off' : 'Up next'}</span><h2>{next.lesson.title}</h2><p>{next.lesson.summary}</p></div>
        <span class="ui-btn">{!open(next.course.id) ? 'See it' : nextStarted ? 'Continue' : 'Start'} <ShellIcon name="arrow" size={16} stroke={2.5} /></span>
      </a>
    {/if}

    {#each courses as course (course.id)}
      <section class="course ui-card" aria-label={course.title}>
        <div class="course-head">
          {#if isFreeSkill(course.id)}<span class="ui-chip">Free</span>{:else}<span class="ui-chip premium"><ShellIcon name="lock" size={12} stroke={2.5} /> Premium</span>{/if}
          <div><h2>{course.title}</h2><p>{course.description}</p></div>
        </div>
        <ol class="lessons">
          {#each course.lessons as lesson, i (lesson.id)}
            {@const solved = solvedIn($tacticsProgress, course.id, lesson.id, lesson.count)}
            {@const done = lessonDone($tacticsProgress, course.id, lesson.id, lesson.count)}
            <li>
              <a href={lessonHref(course, lesson.id)}>
                <span class="mark" class:done>{#if done}<ShellIcon name="check" size={15} stroke={3} />{:else}{i + 1}{/if}</span>
                <span class="what"><strong>{lesson.title}</strong><small>{lesson.summary}</small></span>
                <span class="count">{!open(course.id) ? 'Premium' : lesson.pool ? `${solved} / ${lesson.count}` : done ? 'Read' : 'Short lesson'}</span>
                <ShellIcon name="arrow" size={15} stroke={2.5} />
              </a>
            </li>
          {/each}
        </ol>
      </section>
    {/each}

    {#if planned.length}
      <div class="stage"><span class="ui-chip soon">Soon</span><strong>More {subject.name.toLowerCase()} courses</strong><i></i></div>
      <ul class="planned">
        {#each planned as course (course.id)}<li>{course.title}</li>{/each}
      </ul>
    {/if}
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

  .next { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-top: 20px; padding: 22px 26px; transition: border-color .15s; }
  .next:hover { border-color: var(--c); }
  .next h2 { margin: 6px 0 4px; font-size: 20px; font-weight: 900; letter-spacing: -.02em; }
  .next p { margin: 0; color: var(--muted); font-size: 14px; }
  .next .ui-eyebrow { color: var(--c); }

  .course { margin-top: 20px; padding: 6px; }
  .course-head { display: flex; align-items: flex-start; gap: 14px; padding: 18px 18px 12px; }
  .course-head h2 { margin: 0; font-size: 20px; font-weight: 900; letter-spacing: -.02em; }
  .course-head p { margin: 4px 0 0; color: var(--muted); font-size: 14px; }
  .lessons { list-style: none; margin: 0; padding: 0; }
  .lessons a { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-radius: var(--r-md); color: var(--text); }
  .lessons a:hover { background: var(--surface-2); }
  .mark { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 50%; background: var(--surface-3); color: var(--muted); font-size: 13px; font-weight: 900; }
  .mark.done { background: var(--c); color: var(--accent-ink); }
  .what { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .what strong { font-size: 15px; font-weight: 850; }
  .what small { color: var(--muted); font-size: 12.5px; }
  .count { color: var(--faint); font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; }

  .stage { display: flex; align-items: center; gap: 10px; margin: 30px 0 14px; }
  .stage strong { font-size: 13px; }
  .stage i { flex: 1; height: 1px; background: var(--line); }
  .planned { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0; padding: 0; }
  .planned li { padding: 9px 14px; border: 1px dashed var(--line-strong); border-radius: 999px; color: var(--faint); font-size: 13px; font-weight: 700; }

  @media (max-width: 1100px) { .page { grid-template-columns: 1fr; } }
  @media (max-width: 760px) { .next { flex-direction: column; align-items: flex-start; } }
  @media (max-width: 640px) { .banner { flex-wrap: wrap; padding: 20px; } .meter { width: 100%; } .badge { width: 64px; height: 64px; } .badge img { width: 40px; height: 40px; } }
</style>
