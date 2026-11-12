<script lang="ts">
  // One lesson of a puzzle subject: the explanation (with a board position if it
  // has one), then either puzzles or, for a lesson that is only read, a button
  // to mark it done.
  import { onMount } from 'svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import PuzzlePlayer from '$lib/components/tactics/PuzzlePlayer.svelte';
  import LinePlayer from '$lib/components/tactics/LinePlayer.svelte';
  import SpotPlayer from '$lib/components/tactics/SpotPlayer.svelte';
  import TeachPlayer from '$lib/components/tactics/TeachPlayer.svelte';
  import PuzzleLessonLocked from '$lib/components/tactics/PuzzleLessonLocked.svelte';
  import { fetchTaught, withoutTaught, type TeachLesson } from '$lib/tactics/teach';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { isPremium } from '$lib/stores/tier';
  import { get } from 'svelte/store';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { boardFen as fenOf, type TacticsCourse, type TacticsLesson } from '$lib/tactics/catalog';
  import type { SpotQuestion } from '$lib/strategy/detect';
  import { pickLesson, type TacticsPuzzle } from '$lib/tactics/pick';
  import { recordSolved, stashGuestTacticsProgress } from '$lib/tactics/progress';
  import { lessonHref } from '$lib/tactics/registry';
  import { subjectById } from '$lib/redesign/subjects';
  import { authLoading, authModalRequested, currentUser, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { countStep } from '$lib/funnelCount';
  import { track } from '$lib/analytics';

  let { course, lesson }: { course: TacticsCourse; lesson: TacticsLesson } = $props();

  const subject = $derived(subjectById(course.subject)!);
  const next = $derived(course.lessons[course.lessons.findIndex((l) => l.id === lesson.id) + 1] ?? null);
  const boardFen = $derived(lesson.board ? fenOf(lesson.board) : null);
  // A lesson with a taught part shows it first, then the practice puzzles. It comes from the server, which only sends a
  // Premium lesson to a Premium account.
  let taught = $state<TeachLesson | null>(null);
  /** Why a Premium lesson did not open, and a free account's daily lessons when this one opened on them. */
  let lockReason = $state<'signin' | 'limit' | 'premium'>('premium');
  let allowance = $state<{ used: number; limit: number } | null>(null);
  // Read-only: no taught part, no puzzles and no questions, so the learner says when they are done.
  const reading = $derived(!taught && !lesson.pool && !lesson.spot && !lesson.lines);

  type Stage = 'loading' | 'locked' | 'learn' | 'teach' | 'play' | 'done' | 'error';
  let stage = $state<Stage>('loading');
  let puzzles = $state<TacticsPuzzle[]>([]);
  let questions = $state<(SpotQuestion & { id: string })[]>([]);
  const total = $derived(lesson.lines ? lesson.lines.reduce((n, l) => n + l.line.split(/\s+/).filter(Boolean).length, 0) : lesson.spot ? questions.length : puzzles.length);
  let result = $state({ solved: 0, firstTry: 0 });
  let progress = $state(0);

  // A guest's progress is not kept once they leave (see progressPersistence.ts), so the end of a
  // lesson is where they are asked, once, to save it: the same ask as the endgame lessons, which is
  // where most accounts come from. Closing the sign-in box drops the ask for the rest of the lesson.
  let saveBoxSeen = $state(false);
  let saveDeclined = $state(false);
  $effect(() => { if ($authModalRequested) saveBoxSeen = true; });
  $effect(() => { if (saveBoxSeen && !$authModalRequested && !$currentUser) saveDeclined = true; });
  const askToSave = $derived(!$authLoading && !$currentUser && !saveDeclined);
  /** Where the lesson goes next: the next lesson, or the course. */
  const nextHref = $derived(next ? lessonHref(course, next.id) : `/learn/${course.subject}/${course.id}`);

  /** Park what the guest solved, then open sign-up; the account's first sync folds it in and lands on `nextHref`. */
  function saveProgress() {
    track('lesson_save_clicked', { subject: course.subject, course: course.id, lesson: lesson.id });
    stashGuestTacticsProgress();
    setAuthReturnPath(nextHref);
    showSignInModal('lesson-save');
  }
  function lessonFinished() {
    shellEvent('lesson_finished', lesson.id);
    countStep('lesson_completed');
  }

  onMount(async () => {
    const free = isFreeSkill(course.id);
    const fetched = await fetchTaught(course.id, lesson.id, free);
    // The server decides every Premium lesson (Premium, or a free account's daily lessons); if it could not be asked,
    // the browser's own tier does.
    if (fetched.status === 'locked' || fetched.status === 'limit' || (!free && fetched.status !== 'ok' && !get(isPremium))) {
      lockReason = fetched.status === 'limit' ? 'limit' : fetched.status === 'locked' ? fetched.reason : 'premium';
      stage = 'locked';
      shellEvent('lesson_locked', lesson.id);
      return;
    }
    if (fetched.status === 'ok') { taught = fetched.lesson; allowance = fetched.allowance ?? null; }
    // Nothing more to fetch: a read-only lesson, one that is only taught, or an opening's line (it is in the lesson).
    if (!lesson.pool && !lesson.spot) { open(); return; }
    try {
      if (lesson.spot) {
        const response = await fetch(`/pools/strategy/${lesson.spot}.json`);
        if (!response.ok) throw new Error('pool');
        const all = (await response.json()).questions as (SpotQuestion & { id: string })[];
        // The same set each time, easy to hard is not a thing here, so just the first few.
        questions = all.slice(0, lesson.count);
        if (!questions.length) throw new Error('empty');
      } else {
        const response = await fetch(`/pools/tactics/${lesson.pool}.json`);
        if (!response.ok) throw new Error('pool');
        const body = await response.json();
        // Never a position the lesson itself just showed.
        puzzles = pickLesson(withoutTaught(body.puzzles, taught), lesson.count);
        if (!puzzles.length) throw new Error('empty');
      }
      open();
    } catch {
      stage = 'error';
    }
  });

  /** A taught lesson starts straight away, like an endgame lesson: its intro is the first thing the coach says. */
  function open() {
    shellEvent('lesson_opened', lesson.id);
    if (taught) { stage = 'teach'; shellEvent('lesson_started', lesson.id); countStep('lesson_started'); } else stage = 'learn';
  }
  function begin() { stage = taught ? 'teach' : 'play'; shellEvent('lesson_started', lesson.id); countStep('lesson_started'); }
  // After the taught part: the practice puzzles, or, for a lesson that has none, the end.
  function practise() {
    if (lesson.pool || lesson.spot || lesson.lines) { stage = 'play'; return; }
    recordSolved(course.id, lesson.id, 'read', true);
    lessonFinished();
    stage = 'done';
  }
  function finished(r: { solved: number; firstTry: number }) {
    result = r;
    stage = 'done';
    lessonFinished();
  }
  /** A reading lesson is finished when the learner says so. */
  function markRead() {
    recordSolved(course.id, lesson.id, 'read', true);
    lessonFinished();
    stage = 'done';
  }
</script>

<svelte:head><title>{lesson.title} | ConvertChess</title><meta name="description" content="{lesson.title}: {lesson.summary} A short lesson played on the board, then practice positions." /></svelte:head>

<div class="page s-{course.subject}" class:playing={stage === 'teach' || stage === 'play'}>
  {#if stage === 'teach' || stage === 'play'}
    <!-- Phones: the endgame lessons' header, an arrow with the lesson's progress, then what this is. -->
    <div class="mtop"><a href="/learn/{course.subject}/{course.id}" aria-label="Back to {course.title}"><ShellIcon name="back" size={22} stroke={2.6} /></a><span class="mbar"><i style="width:{Math.max(progress, 0.02) * 100}%"></i></span></div>
    <div class="mlabel"><strong>Learn</strong><span>{course.title}</span></div>
  {:else}
    <a class="back" href="/learn/{course.subject}/{course.id}"><ShellIcon name="back" size={16} /> {course.title}</a>
  {/if}

  {#if stage === 'loading'}
    <p class="note">Loading…</p>
  {:else if stage === 'locked'}
    <PuzzleLessonLocked {course} {lesson} reason={lockReason} />
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>This lesson couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'learn'}
    <section class="learn-wrap" class:with-board={!!boardFen}>
      <div class="card ui-card learn">
        <span class="ui-eyebrow">{course.title}{#if allowance} · Premium lesson {allowance.used} of {allowance.limit} free today{/if}</span>
        <h1 class="ui-h1">{lesson.title}</h1>
        {#each taught?.intro ?? lesson.learn as line}<p>{line}</p>{/each}
        {#if reading}
          <button class="ui-btn" onclick={markRead}>Got it →</button>
        {:else}
          <button class="ui-btn" onclick={begin}>{taught ? 'Start the lesson' : lesson.lines ? (lesson.lines.length > 1 ? 'Play the lines' : 'Play the line') : lesson.spot ? 'Start the questions' : 'Start the puzzles'} →</button>
          <small>{lesson.lines ? (lesson.lines.length > 1 ? `${taught ? 'A few short scenes, then the' : 'The'} trap on the board: spring it, then don't fall for it. Each once with the moves shown, once from memory.` : taught ? `A few short scenes, then you play the line yourself, ${Math.ceil(total / 2)} moves a side: once with the moves shown, once from memory.` : `The main line, ${Math.ceil(total / 2)} moves a side, both sides' moves: once with the moves shown, once from memory.`) : taught ? (lesson.pool || lesson.spot ? `A few short scenes, then ${total} ${lesson.spot ? 'questions' : 'puzzles'} to practise.` : 'A few short scenes.') : lesson.spot ? `${total} questions. Click the square on the board.` : `${total} puzzles. The first two show you where to look.`}</small>
        {/if}
      </div>
      {#if boardFen && lesson.board}
        <figure class="board ui-card">
          <MiniBoard fen={boardFen} size={300} />
          <figcaption>{lesson.board.caption}</figcaption>
        </figure>
      {/if}
    </section>
  {:else if stage === 'teach' && taught}
    <TeachPlayer scenes={taught.scenes} intro={taught.intro} onfinish={practise} bind:progress />
  {:else if stage === 'play'}
    {#if lesson.lines}
      <LinePlayer
        parts={lesson.lines} bind:progress
        onfinish={(r) => { recordSolved(course.id, lesson.id, 'line', r.firstTry === r.solved); finished(r); }} />
    {:else if lesson.spot}
      <SpotPlayer
        {questions} bind:progress
        onsolved={(id, firstTry) => recordSolved(course.id, lesson.id, id, firstTry)}
        onfinish={finished} />
    {:else}
      <PuzzlePlayer
        {puzzles} ask={lesson.ask} guided={2} bind:progress
        onsolved={(id, firstTry) => recordSolved(course.id, lesson.id, id, firstTry)}
        onfinish={finished} />
    {/if}
  {:else}
    <section class="card ui-card learn done">
      <span class="ui-eyebrow">Lesson complete</span>
      <h1 class="ui-h1">{lesson.title}</h1>
      {#if taught?.takeaway.length}
        <p class="ui-eyebrow">Remember</p>
        {#each taught.takeaway as line}<p>{line}</p>{/each}
      {/if}
      {#if lesson.lines}<p>You played {lesson.lines.length > 1 ? 'both lines' : 'the line'} from memory: {result.firstTry} of {total} moves right first time.</p>
      {:else if lesson.pool || lesson.spot}<p>You got {result.solved} of {total} {lesson.spot ? 'questions' : 'puzzles'}, {result.firstTry} {lesson.spot ? 'first time' : 'without a hint or a miss'}.</p>{/if}
      {#if askToSave}
        <!-- A guest's first finished lesson: the moment to ask them to keep it. The quiet link is the way on for anyone who'd rather not. -->
        <p class="save-note">You're not signed in, so this lesson isn't saved when you leave.</p>
        <button class="ui-btn" onclick={saveProgress}>Save &amp; {next ? `start ${next.title}` : 'continue'} →</button>
        <a class="again" href={nextHref} onclick={() => track('lesson_next_clicked', { course: course.id, lesson: lesson.id, saved: false })}>{next ? 'Next lesson' : `Back to ${course.title}`} without saving</a>
      {:else if next}
        <a class="ui-btn" href={lessonHref(course, next.id)}>Next: {next.title} →</a>
      {:else}
        <a class="ui-btn" href="/learn/{course.subject}/{course.id}">Back to {course.title} →</a>
      {/if}
      {#if !reading && !askToSave}<a class="again" href={lessonHref(course, lesson.id)} data-sveltekit-reload>Do it again</a>{/if}
    </section>
  {/if}
</div>

<style>
  .page { flex: 1; display: flex; flex-direction: column; padding: 12px 16px 24px; }
  .page > :global(.stage) { margin-top: auto; margin-bottom: auto; }
  .mtop, .mlabel { display: none; }
  .back { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 20px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .note { color: var(--muted); }
  .card { display: grid; gap: 14px; max-width: 560px; padding: 28px; }
  /* The finished lesson sits in the middle of the page, both ways (the page is a column, so auto margins take the room). */
  .card.done { width: 100%; margin: auto; }
  .learn p { margin: 0; color: var(--muted); font-size: 16px; line-height: 1.55; }
  .learn .ui-btn { justify-self: start; margin-top: 8px; }
  .learn small { color: var(--faint); font-size: 12px; }
  .save-note { color: var(--faint) !important; font-size: 13px !important; }
  .again { justify-self: start; color: var(--muted); font-size: 13px; font-weight: 800; }
  .again:hover { color: var(--text); }
  .learn-wrap.with-board { display: grid; grid-template-columns: minmax(0, 560px) auto; gap: 24px; align-items: start; }
  .board { margin: 0; display: grid; gap: 12px; padding: 18px; justify-items: center; }
  .board :global(.mini-board) { max-width: 100%; height: auto !important; aspect-ratio: 1; }
  .board figcaption { color: var(--muted); font-size: 13px; line-height: 1.45; max-width: 300px; text-align: center; }
  @media (max-width: 860px) {
    .page.playing { padding: 0 0 16px; }
    .mtop { display: flex; align-items: center; gap: 14px; padding: 14px 14px 10px; }
    .mtop a { display: grid; place-items: center; color: var(--text); }
    .mbar { flex: 1; height: 12px; border-radius: 999px; background: #2a4233; overflow: hidden; }
    .mbar i { display: block; height: 100%; border-radius: inherit; background: #b6eb88; transition: width .3s; }
    .mlabel { display: flex; align-items: baseline; gap: 10px; padding: 4px 14px 10px; font-size: 1.05rem; }
    .mlabel strong { color: #f2f0e9; font-weight: 900; }
    .mlabel span { color: #9a978f; font-weight: 700; }
  }
  @media (max-width: 640px) { .back { margin-bottom: 10px; } .card { padding: 22px; } }
  @media (max-width: 960px) { .learn-wrap.with-board { grid-template-columns: minmax(0, 1fr); } .board { justify-self: start; max-width: 100%; } }
</style>
