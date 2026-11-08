<script lang="ts">
  import { onMount } from 'svelte';
  import PuzzlePlayer from '$lib/components/tactics/PuzzlePlayer.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { pickLesson, type TacticsPuzzle } from '$lib/tactics/pick';
  import { recordSolved } from '$lib/tactics/progress';

  let { data } = $props();
  const course = $derived(data.course);
  const lesson = $derived(data.lesson);
  const next = $derived(course.lessons[course.lessons.findIndex((l) => l.id === lesson.id) + 1] ?? null);

  type Stage = 'loading' | 'learn' | 'play' | 'done' | 'error';
  let stage = $state<Stage>('loading');
  let puzzles = $state<TacticsPuzzle[]>([]);
  let result = $state({ solved: 0, firstTry: 0 });

  onMount(async () => {
    try {
      const response = await fetch(`/pools/tactics/${lesson.pool}.json`);
      if (!response.ok) throw new Error('pool');
      const body = await response.json();
      puzzles = pickLesson(body.puzzles, lesson.count);
      if (!puzzles.length) throw new Error('empty');
      stage = 'learn';
      shellEvent('tactics_lesson_opened', lesson.id);
    } catch {
      stage = 'error';
    }
  });

  function begin() { stage = 'play'; shellEvent('tactics_lesson_started', lesson.id); }
  function finished(r: { solved: number; firstTry: number }) {
    result = r;
    stage = 'done';
    shellEvent('tactics_lesson_finished', lesson.id);
  }
</script>

<svelte:head><title>{lesson.title} | ConvertChess</title></svelte:head>

<div class="page s-tactics">
  <a class="back" href="/learn/tactics"><ShellIcon name="back" size={16} /> Tactics</a>

  {#if stage === 'loading'}
    <p class="note">Loading puzzles…</p>
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>These puzzles couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'learn'}
    <section class="card ui-card learn">
      <span class="ui-eyebrow">{course.title}</span>
      <h1 class="ui-h1">{lesson.title}</h1>
      {#each lesson.learn as line}<p>{line}</p>{/each}
      <button class="ui-btn" onclick={begin}>Start the puzzles →</button>
      <small>{puzzles.length} puzzles. The first two show you where to look.</small>
    </section>
  {:else if stage === 'play'}
    <h1 class="title">{lesson.title}</h1>
    <PuzzlePlayer
      {puzzles} ask={lesson.ask} guided={2}
      onsolved={(id, firstTry) => recordSolved(course.id, lesson.id, id, firstTry)}
      onfinish={finished} />
  {:else}
    <section class="card ui-card learn">
      <span class="ui-eyebrow">Lesson complete</span>
      <h1 class="ui-h1">{lesson.title}</h1>
      <p>You solved {result.solved} of {puzzles.length} puzzles, {result.firstTry} without a hint or a miss.</p>
      {#if next}
        <a class="ui-btn" href="/learn/tactics/{course.id}/{next.id}">Next: {next.title} →</a>
      {:else}
        <a class="ui-btn" href="/learn/tactics">Back to the path →</a>
      {/if}
      <a class="again" href="/learn/tactics/{course.id}/{lesson.id}" data-sveltekit-reload>Do it again</a>
    </section>
  {/if}
</div>

<style>
  .page { max-width: 980px; }
  .back { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 20px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .title { margin: 0 0 18px; font-size: 22px; font-weight: 900; letter-spacing: -.02em; }
  .note { color: var(--muted); }
  .card { display: grid; gap: 14px; max-width: 560px; padding: 28px; }
  .learn p { margin: 0; color: var(--muted); font-size: 16px; line-height: 1.55; }
  .learn .ui-btn { justify-self: start; margin-top: 8px; }
  .learn small { color: var(--faint); font-size: 12px; }
  .again { justify-self: start; color: var(--muted); font-size: 13px; font-weight: 800; }
  .again:hover { color: var(--text); }
</style>
