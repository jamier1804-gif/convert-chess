<script lang="ts">
  // What a Premium lesson of Tactics, Openings or Strategy shows when it does not open: what the lesson is about (the
  // public teaser from the catalogue, never the taught scenes) and the way in. A guest is offered a free account (which
  // opens a few Premium lessons a day), a free account past today's lessons is told when they come back, and either can
  // go Premium or try a free lesson instead.
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { track } from '$lib/analytics';
  import { boardFen as fenOf, type TacticsCourse, type TacticsLesson } from '$lib/tactics/catalog';
  import { PUZZLE_SUBJECTS, lessonHref } from '$lib/tactics/registry';
  import { freeSkillsFor } from '$lib/courses/entitlements';
  import { subjectById } from '$lib/redesign/subjects';
  import { priceSummary, pricingVariant } from '$lib/experiments/pricing';
  import { FREE_PREMIUM_LESSONS_PER_DAY } from '$lib/limits';
  import { setAuthReturnPath, showSignInModal } from '$lib/stores/auth';

  let { course, lesson, reason = 'premium' }: { course: TacticsCourse; lesson: TacticsLesson; reason?: 'signin' | 'limit' | 'premium' } = $props();

  const subject = $derived(subjectById(course.subject)!);
  /** What follows the guided part: an opening's line played on the board, or practice puzzles. */
  const practice = $derived(lesson.lines ? (lesson.lines.length > 1 ? 'you play the trap on the board' : 'you play the line yourself') : 'practice puzzles');
  const fen = $derived(lesson.board ? fenOf(lesson.board) : null);
  // The first lesson of the subject's first free course.
  const freeLesson = $derived.by(() => {
    const freeCourse = PUZZLE_SUBJECTS[course.subject].courses.find((c) => freeSkillsFor(course.subject).includes(c.id));
    return freeCourse?.lessons[0] ? { course: freeCourse, lesson: freeCourse.lessons[0] } : null;
  });
</script>

<div class="locked ui-card">
  {#if fen}<span class="board" aria-hidden="true"><MiniBoard {fen} size={180} /></span>{/if}
  <span class="ui-eyebrow">{course.title} · Premium</span>
  <h1 class="ui-h1">{lesson.title}</h1>
  <p class="lede">{lesson.summary}</p>
  <ul>{#each lesson.learn.slice(0, 2) as line}<li>{line}</li>{/each}</ul>
  {#if reason === 'signin'}
    <p class="what">A Premium lesson of {subject.name}: a short guided lesson with the mistakes played out, then {practice}. A free account opens {FREE_PREMIUM_LESSONS_PER_DAY} Premium lessons a day, in full.</p>
    <button class="ui-btn" onclick={() => { track('locked_lesson_signup_clicked'); setAuthReturnPath(location.pathname + location.search); showSignInModal('lesson-save'); }}>Create a free account <ShellIcon name="arrow" size={16} stroke={2.5} /></button>
    <a class="free" href="/pricing?from=locked_lesson&course={course.id}&lesson={lesson.id}">Or go unlimited with Premium</a>
  {:else}
    <p class="what">{reason === 'limit' ? `That's today's ${FREE_PREMIUM_LESSONS_PER_DAY} free Premium lessons. This one opens again tomorrow, or go unlimited with Premium: ${priceSummary(pricingVariant())} with a 7-day free trial.` : `This lesson is part of the ${subject.name} Premium courses: a short guided lesson with the mistakes played out, then ${practice}. Premium opens every course, ${priceSummary(pricingVariant())} with a 7-day free trial.`}</p>
    <a class="ui-btn" href="/pricing?from=locked_lesson&course={course.id}&lesson={lesson.id}" onclick={() => track('locked_lesson_trial_clicked')}>Try Premium free <ShellIcon name="arrow" size={16} stroke={2.5} /></a>
  {/if}
  {#if freeLesson}
    <a class="free" href={lessonHref(freeLesson.course, freeLesson.lesson.id)} onclick={() => track('locked_lesson_free_alternative_clicked')}>Try a free lesson instead: {freeLesson.lesson.title}</a>
  {/if}
</div>

<style>
  /* Centred in the page, both ways (the page is a column, so auto margins take the free space). */
  .locked { display: grid; gap: 14px; width: 100%; max-width: 560px; margin: auto; padding: 28px; justify-items: center; text-align: center; }
  .board { display: block; width: 180px; height: 180px; overflow: hidden; border-radius: 12px; box-shadow: 0 10px 30px rgba(0, 0, 0, .45); }
  .board :global(.mini-board) { max-width: 100%; height: auto !important; aspect-ratio: 1; }
  .lede { margin: 0; color: var(--text); font-size: 16px; line-height: 1.5; }
  ul { margin: 0; padding-left: 18px; text-align: left; color: var(--muted); font-size: 14px; line-height: 1.55; }
  .what { margin: 0; color: var(--faint); font-size: 13px; line-height: 1.5; }
  .free { color: var(--muted); font-size: 13px; font-weight: 800; }
  .free:hover { color: var(--text); }
  @media (max-width: 640px) { .locked { padding: 22px; } }
</style>
