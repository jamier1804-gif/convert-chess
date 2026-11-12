<script lang="ts">
  import { shellEvent } from '$lib/redesign/events';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { isPremium } from '$lib/stores/tier';
  import { FREE_PREMIUM_LESSONS_PER_DAY } from '$lib/limits';
  import { courseStats, examplesIn, masteredBy } from '$lib/redesign/progress';
  import { readLineProgress } from '$lib/courses/progress';
  import type { HomeCourse, HomeLevel } from '$lib/redesign/types';
  import type { PlaceholderCourse, Subject } from '$lib/redesign/subjects';
  import PuzzleCoursePage from '$lib/components/tactics/PuzzleCoursePage.svelte';
  import type { TacticsCourse } from '$lib/tactics/catalog';

  export let data: { subject: Subject; found: { course: HomeCourse; level: HomeLevel } | null; placeholder: PlaceholderCourse | null; puzzleCourse: TacticsCourse | null };

  $: subject = data.subject;
  let viewed = '';
  $: if (typeof window !== 'undefined' && `${subject.id}/${data.found?.course.id ?? data.placeholder?.id}` !== viewed) { viewed = `${subject.id}/${data.found?.course.id ?? data.placeholder?.id}`; shellEvent('course_viewed', subject.id, data.placeholder ? 'placeholder' : 'live'); }
  $: course = data.found?.course ?? null;
  $: title = course?.title ?? 'Course title';
  $: description = course?.description ?? data.placeholder?.description ?? '';
  $: fen = course?.startFen ?? data.placeholder?.fen ?? '8/8/8/8/8/8/8/8 w - - 0 1';
  $: stats = course ? ($courseStats[course.id] ?? { learned: 0, learnedLessons: 0 }) : null;
  $: total = course ? examplesIn(course) : 0;
  $: mastered = course ? Math.min(course.masteryTotal, $masteredBy[course.id] ?? 0) : 0;
  $: next = course?.lessons.find((l) => !readLineProgress(l.courseId, l.lessonId).learnCompletedAt) ?? course?.lessons[0];
  $: startHref = next ? `/courses/${next.courseId}/${next.lessonId}/learn` : null;
  $: learnedAll = !!course && !!stats && stats.learnedLessons >= course.lessons.length;
  $: started = (stats?.learned ?? 0) > 0;

  // The three beats every course follows. Placeholder courses show the same shape.
  $: steps = [
    { icon: 'learn' as const, label: 'Lesson', title: 'Learn the idea', text: 'Play through each position with guidance.', href: startHref, done: learnedAll },
    { icon: 'practice' as const, label: 'Practice', title: 'Play it out', text: 'Use the idea against a real opponent.', href: course ? `/practice/skill/${course.id}` : null, done: false },
    { icon: 'star' as const, label: 'Challenge', title: 'Prove it', text: 'A short test that brings it back later.', href: null, done: !!course && mastered >= course.masteryTotal },
  ];
</script>

<svelte:head>{#if !data.puzzleCourse}<title>{title} | {subject.name} | ConvertChess</title>{/if}</svelte:head>

{#if data.puzzleCourse}
  <PuzzleCoursePage {subject} course={data.puzzleCourse} />
{:else}
<div class="page s-{subject.id}">
  <a class="back" href="/?subject={subject.id}#courses"><ShellIcon name="back" size={16} /> Learn</a>

  <header class="hero ui-card">
    <div class="copy">
      <span class="ui-eyebrow">{subject.name}{course ? ` · ${data.found?.level.label} stage` : ' · coming soon'}</span>
      <h1 class="ui-h1">{title}</h1>
      <p class="ui-lede">{description}</p>
      <div class="meta">
        {#if course}
          <span class="ui-chip">{course.free ? 'Free course' : 'Premium course'}</span>
          <span>{course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'}</span>
          <span>{total} positions</span>
        {:else}<span class="ui-chip soon">Placeholder</span>{/if}
      </div>
      {#if startHref}
        <a class="ui-btn" href={startHref}>{started ? 'Continue' : 'Start course'} <ShellIcon name="arrow" size={16} stroke={2.5} /></a>
        {#if course && 'free' in course && !course.free && !$isPremium}
          <p class="allowance">Free accounts open {FREE_PREMIUM_LESSONS_PER_DAY} Premium lessons a day. <a href="/pricing?from=locked_course&course={course.id}">Unlimited with Premium</a></p>
        {/if}
      {:else}
        <p class="soon-note">This course is a design placeholder. Lessons will appear here.</p>
      {/if}
    </div>
    <div class="art" aria-hidden="true"><span class="board"><MiniBoard {fen} size={220} /></span></div>
  </header>

  <div class="layout">
    <section>
      <span class="ui-eyebrow">Your course path</span>
      <h2 class="ui-h2">Learn it. Practise it. Keep it.</h2>
      <ol class="steps">
        {#each steps as step, i}
          <li class="step ui-card" class:done={step.done}>
            <span class="icon"><ShellIcon name={step.done ? 'check' : step.icon} size={24} stroke={step.done ? 3 : 2} /></span>
            <div class="text"><small>Step {i + 1} · {step.label}</small><strong>{step.title}</strong><p>{step.text}</p></div>
            {#if step.href}<a class="go" href={step.href}>{step.done ? 'Review' : 'Go'} <ShellIcon name="arrow" size={14} stroke={2.5} /></a>
            {:else}<span class="go off">{course ? 'In course' : 'Soon'}</span>{/if}
          </li>
        {/each}
      </ol>

      {#if course}
        <h3 class="list-h">Lessons</h3>
        <ul class="lessons">
          {#each course.lessons as lesson, i (lesson.lessonId)}
            {@const done = !!readLineProgress(lesson.courseId, lesson.lessonId).learnCompletedAt}
            <li>
              <a class="ui-card lesson" href="/courses/{lesson.courseId}/{lesson.lessonId}/learn">
                <span class="num" class:done>{#if done}<ShellIcon name="check" size={16} stroke={3} />{:else}{i + 1}{/if}</span>
                <span>Lesson {i + 1}</span><small>{lesson.examples} positions</small>
                <ShellIcon name="chevron" size={16} />
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </section>

    <aside class="ui-card note">
      <span class="note-icon"><ShellIcon name="spark" size={22} /></span>
      <h3>Learn at your pace</h3>
      <p>Each position builds on the last. Come back any time: your place is saved.</p>
      {#if course}
        <div class="ui-bar"><i style="width:{total ? Math.min(100, ((stats?.learned ?? 0) / total) * 100) : 0}%"></i></div>
        <small>{stats?.learned ?? 0} of {total} positions learned</small>
      {/if}
    </aside>
  </div>
</div>
{/if}

<style>
  .allowance { margin: 12px 0 0; color: var(--muted); font-size: 13px; font-weight: 700; }
  .allowance a { color: var(--accent); font-weight: 850; }
  .page { display: grid; gap: 28px; }
  .back { justify-self: start; display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .hero { display: grid; grid-template-columns: minmax(0, 1fr) 300px; overflow: hidden; background: color-mix(in srgb, var(--c) 10%, var(--surface)); border-color: color-mix(in srgb, var(--c) 35%, var(--line)); }
  .copy { padding: 30px 34px; }
  .copy .ui-eyebrow { color: var(--c); }
  .copy .ui-h1 { margin-top: 10px; }
  .copy .ui-lede { margin-top: 10px; max-width: 520px; }
  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin: 18px 0 22px; color: var(--muted); font-size: 12px; font-weight: 750; }
  .soon-note { padding: 12px 14px; border: 1px dashed var(--line-strong); border-radius: var(--r-md); color: var(--muted); font-size: 12px; }
  .art { display: grid; place-items: center; padding: 24px; background: color-mix(in srgb, var(--c) 14%, var(--surface-2)); border-left: 1px solid var(--line); }
  .board { display: block; border-radius: 8px; box-shadow: 0 8px 0 rgba(0, 0, 0, .3); transform: rotate(-3deg); }
  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 28px; align-items: start; }
  .layout .ui-h2 { margin-top: 6px; }
  .steps { display: grid; gap: 12px; margin: 20px 0 0; padding: 0; list-style: none; }
  .step { display: flex; align-items: center; gap: 16px; padding: 16px 18px; }
  .step .icon { display: grid; place-items: center; flex: none; width: 52px; height: 52px; border-radius: 50%; background: var(--surface-3); color: var(--c); box-shadow: 0 4px 0 var(--surface); }
  .step.done .icon { background: var(--c); color: var(--accent-ink); }
  .text { flex: 1; min-width: 0; }
  .text small { color: var(--c); font-size: 10px; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
  .text strong { display: block; margin-top: 4px; font-size: 15px; }
  .text p { margin-top: 3px; color: var(--muted); font-size: 12px; }
  .go { display: inline-flex; align-items: center; gap: 5px; flex: none; color: var(--c); font-size: 12px; font-weight: 850; }
  .go.off { color: var(--faint); }
  .list-h { margin: 32px 0 12px; font-size: 14px; letter-spacing: .02em; }
  .lessons { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .lesson { display: flex; align-items: center; gap: 14px; padding: 12px 16px; font-size: 13px; font-weight: 800; }
  .lesson:hover { border-color: var(--c); }
  .lesson small { margin-left: auto; color: var(--faint); font-size: 11px; font-weight: 700; }
  .num { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--surface-3); font-size: 12px; }
  .num.done { background: var(--c); color: var(--accent-ink); }
  .note { padding: 20px; display: grid; gap: 8px; }
  .note-icon { color: var(--c); }
  .note h3 { font-size: 16px; }
  .note p { color: var(--muted); font-size: 12px; line-height: 1.55; }
  .note .ui-bar { margin-top: 8px; }
  .note small { color: var(--faint); font-size: 11px; font-weight: 700; }
  @media (max-width: 900px) { .hero, .layout { grid-template-columns: 1fr; } .art { display: none; } .copy { padding: 24px 20px; } }
</style>
