<script lang="ts">
  // Final course level: every lesson appears once in a shuffled run. The
  // board starts without coaching; the player can reveal the lesson text
  // with Hint when needed.
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { triggerWinConfetti } from '$lib/confetti';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { COURSE_PRACTICE_LINE_ID, courseLinesLearned, markLearnComplete } from '$lib/courses/progress';
  import type { Course, Line } from '$lib/courses/types';
  import { isFreeCourse } from '$lib/courses/entitlements';
  import {
    loadReviewFlags,
    isLineAvailableInPractice,
    type ReviewFlagsManifest,
  } from '$lib/courses/reviewFlags';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { get } from 'svelte/store';
  import { courseLearnLines } from '$lib/courses/learnLines';
  import { coachParagraphs } from '$lib/courses/coachCopy';
  import {
    allPracticeLevelsCorrect,
    isTaughtPracticeMove,
    practiceLines,
    type PracticeLevelStatuses,
  } from '$lib/courses/practice';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const courseId = $page.params.courseId as string;

  type Phase = 'loading' | 'not-found' | 'premium-locked' | 'locked' | 'guard-failed' | 'thinking' | 'playing' | 'failed' | 'round-complete' | 'complete' | 'error';
  let phase: Phase = 'loading';

  // T003b step 5: independent of static/course-review-flags.json (which
  // only excludes a whole Line if its startFen or a variant was already
  // known-bad at generation time) — this checks the actual FEN about to
  // reach the board, every time, including every randomly-picked variant.
  function guardOrFail(fen: string): boolean {
    const result = validatePosition(fen);
    if (!result.valid) {
      console.error('[practice] validatePosition rejected a position', fen, result.reasons, result.parseError);
      phase = 'guard-failed';
      return false;
    }
    return true;
  }

  let course: Course | null = null;
  let line: Line | null = null;
  let reviewFlags: ReviewFlagsManifest | null = null;
  let practiceLevels: Line[] = [];
  let queue: Line[] = [];
  let guidedLevelCount = 0;
  let queueIndex = 0;
  let hintVisible = false;
  // Shown when the learner plays a correct move that is not this practice line's move.
  let alternativeNote = false;

  let boardEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();
  let stepIndex = 0;
  let practiceStatuses: PracticeLevelStatuses = {};
  let editedCopy: Record<string, { steps?: Record<string, { coachText?: string }> }> = {};
  let panelEl: HTMLDivElement | null = null;
  let moveEffect: { dest: string; correct: boolean; id: number } | null = null;

  function showMoveEffect(dest: string, correct: boolean) {
    const id = Date.now();
    moveEffect = { dest, correct, id };
    setTimeout(() => {
      if (moveEffect?.id === id) moveEffect = null;
    }, 500);
  }

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  async function resetPanelScroll() {
    await tick();
    panelEl?.scrollTo({ top: 0 });
  }

  function waitForAuth(): Promise<void> {
    if (!get(authLoading)) return Promise.resolve();
    return new Promise((resolve) => {
      const unsubscribe = authLoading.subscribe((loading) => {
        if (!loading) { unsubscribe(); resolve(); }
      });
    });
  }

  function shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function startAttempt() {
    if (!line) return;
    if (!guardOrFail(line.startFen)) return;
    stepIndex = 0;
    hintVisible = false;
    engine.loadFen(line.startFen);
    engine.setOrientation((line?.sideToMove ?? 'white'));
    engine.syncBoard();
    await advanceToPlayerTurn();
  }

  function currentStep() {
    return line?.mainLine[stepIndex] ?? null;
  }

  function completePracticeLevel() {
    if (!line) return;
    practiceStatuses = { ...practiceStatuses, [line.id]: 'correct' };
    phase = 'round-complete';
    void resetPanelScroll();
  }

  async function advanceToPlayerTurn() {
    if (!line) return;
    phase = 'thinking';
    engine.disableUserMoves();

    while (currentStep() && currentStep()?.mover !== (line?.sideToMove ?? 'white')) {
      const reply = currentStep();
      if (!reply) break;
      await delay(450);
      const result = engine.playStep({ move: reply.moveSan, uci: reply.moveUci });
      if (!result.ok) { phase = 'error'; return; }
      if (!guardOrFail(engine.getFen())) return;
      engine.syncBoard([reply.moveUci.slice(0, 2) as any, reply.moveUci.slice(2, 4) as any]);
      playSound(result.capture ? 'capture' : 'move');
      stepIndex++;
    }

    if (!currentStep()) {
      completePracticeLevel();
      return;
    }
    phase = 'playing';
    engine.enableUserMoves();
  }

  async function onUserMove(orig: string, dest: string) {
    const step = currentStep();
    if (phase !== 'playing' || !line || !step || step.mover !== (line?.sideToMove ?? 'white')) return;
    phase = 'thinking';
    engine.disableUserMoves();
    engine.cancelPremove();
    unlockAudio();

    alternativeNote = false;
    const keepsResult = step.acceptedMoves?.some((uci) => uci.slice(0, 4) === orig + dest);
    if (!isTaughtPracticeMove(step, orig, dest, (line?.sideToMove ?? 'white')) && keepsResult) {
      // A tablebase-verified move that keeps the result is not a mistake, but
      // practice follows one scripted line, so ask for the lesson's move.
      engine.revertToCurrent();
      alternativeNote = true;
      phase = 'playing';
      engine.enableUserMoves();
      return;
    }
    if (!isTaughtPracticeMove(step, orig, dest, (line?.sideToMove ?? 'white'))) {
      engine.revertToCurrent();
      playSound('fail');
      showMoveEffect(dest, false);
      practiceStatuses = { ...practiceStatuses, [line.id]: 'failed' };
      hintVisible = false;
      phase = 'failed';
      void resetPanelScroll();
      track('course_final_practice_failed', { courseId, line_id: line.id, expected_move: step.moveSan });
      return;
    }

    const fenBeforeMove = engine.getFen();
    const promotion = step.moveUci.length > 4 ? step.moveUci[4] : undefined;
    engine.applyMoveToGame(orig, dest, promotion);
    if (!guardOrFail(engine.getFen())) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBeforeMove, orig, dest, promotion);
    showMoveEffect(dest, true);
    stepIndex++;
    await advanceToPlayerTurn();
  }

  function retryCurrentMove() {
    if (phase !== 'failed' || !currentStep()) return;
    hintVisible = false;
    phase = 'playing';
    engine.enableUserMoves();
  }

  onMount(async () => {
    track('course_final_practice_opened', { courseId });
    try {
      if (!isFreeCourse(courseId)) {
        await waitForAuth();
        const user = get(currentUser);
        if (user && !get(tierState).loaded) await loadUserTier(user.id);
        if (!get(isPremium)) { phase = 'premium-locked'; return; }
      }
      const res = await fetch(`/courses/${courseId}.json`);
      if (!res.ok) { phase = 'not-found'; return; }
      course = await res.json();
      if (!course?.lines.length) { phase = 'not-found'; return; }
      try {
        const saved = JSON.parse(localStorage.getItem(`convertchess:copy-draft:${courseId}`) ?? 'null');
        editedCopy = saved?.lines && typeof saved.lines === 'object' ? saved.lines : {};
      } catch { editedCopy = {}; }

      reviewFlags = await loadReviewFlags();
      const guidedLines = courseLearnLines(course);
      const guidedLineIds = guidedLines.map((item) => item.id);
      guidedLevelCount = guidedLines.length;
      if (courseLinesLearned(course.id, guidedLineIds) < guidedLineIds.length) {
        phase = 'locked';
        return;
      }
      practiceLevels = practiceLines(course, guidedLines).filter((item) => isLineAvailableInPractice(reviewFlags, courseId, item.id));
      if (!practiceLevels.length) { phase = 'not-found'; return; }
      practiceStatuses = Object.fromEntries(
        practiceLevels.map((item) => [item.id, 'pending'] as const),
      );
      queue = shuffle(practiceLevels);
      queueIndex = 0;
      line = queue[queueIndex];

      // Board only exists in the DOM once phase leaves 'loading' — flip
      // first, then tick, so boardEl is actually bound before we mount.
      phase = 'thinking';
      await tick();
      if (boardEl) engine.mount(boardEl, (o, d) => void onUserMove(o, d));
      engine.setPremoveEnabled(false);
      await startAttempt();
    } catch {
      phase = 'not-found';
    }
  });

  onDestroy(() => engine.destroy());

  async function nextLevel() {
    if (!course) return;
    if (queueIndex >= queue.length - 1) {
      if (!allPracticeLevelsCorrect(practiceLevels.map((item) => item.id), practiceStatuses)) {
        phase = 'error';
        return;
      }
      markLearnComplete(course.id, COURSE_PRACTICE_LINE_ID);
      track('course_final_practice_completed', { courseId, levels: queue.length });
      phase = 'complete';
      void resetPanelScroll();
      triggerWinConfetti();
      return;
    }
    queueIndex++;
    line = queue[queueIndex];
    void resetPanelScroll();
    await startAttempt();
  }

  $: practiceStep = line?.mainLine[stepIndex] ?? null;
  $: practiceHintText = line && practiceStep
    ? editedCopy[line.id]?.steps?.[String(practiceStep.ply)]?.coachText
      ?? practiceStep.coachText
      ?? line.techniqueSummary
    : line?.techniqueSummary ?? '';
  $: courseLibraryHref = course?.trackId ? `/#${course.trackId}` : '/#courses';
</script>

<svelte:head>
  <title>{course ? `${course.title}: Course Test` : 'Course Test'} — ConvertChess</title>
</svelte:head>

<div class="page">
  <Navbar
    showStreakAndProfile={true}
    mobileTitle={course ? `${course.title} — Course test` : null}
    mobileBackHref={courseLibraryHref}
  />

  {#if phase === 'loading'}
    <div class="wrap"><p class="loading-text">Loading…</p></div>
  {:else if phase === 'not-found'}
    <div class="wrap">
      <div class="empty">
        <h1>Couldn't load this lesson</h1>
        <a class="empty-cta" href="/">Back to home →</a>
      </div>
    </div>
  {:else if phase === 'locked'}
    <div class="wrap">
      <div class="empty">
        <h1>Practice is locked</h1>
        <p>Complete every lesson first. The final course test mixes all of them together.</p>
        <a class="empty-cta" href={courseLibraryHref}>Back to courses →</a>
      </div>
    </div>
  {:else if phase === 'guard-failed'}
    <div class="wrap">
      <div class="empty">
        <h1>This lesson is temporarily unavailable while we check it.</h1>
        <a class="empty-cta" href={courseLibraryHref}>Back to courses →</a>
      </div>
    </div>
  {:else if phase === 'premium-locked'}
    <div class="wrap">
      <div class="empty">
        <h1>Unlock this course test</h1>
        <p>Premium includes every guided course and its final mixed course test.</p>
        <a class="empty-cta" href="/pricing">Start 7-day free trial →</a>
      </div>
    </div>
  {:else if phase === 'error'}
    <div class="wrap">
      <div class="empty">
        <h1>Couldn't continue this course test</h1>
        <p>Reload the position and try again.</p>
        <button class="empty-cta" on:click={() => startAttempt()}>Try again</button>
      </div>
    </div>
  {:else}
    <div class="arena-grid">
      <div class="arena-board-container">
        <div
          class="board-square"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board bind:el={boardEl} failed={phase === 'failed'} success={phase === 'complete'} />
          {#if moveEffect}
            <MoveEffect dest={moveEffect.dest} correct={moveEffect.correct} orientation={line?.sideToMove ?? 'white'} />
          {/if}
        </div>
      </div>

      <div class="arena-panel" class:arena-panel-active={phase === 'thinking' || phase === 'playing'} bind:this={panelEl}>
        <div class="lesson-head">
          <span class="lesson-name">Course Test</span>
          <span class="lesson-count">{queueIndex + 1} / {queue.length}</span>
        </div>

        {#if alternativeNote && phase === 'playing'}
          <div class="bubble bubble-soft">
            <div class="bubble-text">
              <p>That move also keeps the result. This practice follows the lesson’s plan, so find the move it used.</p>
            </div>
          </div>
        {/if}
        {#if phase === 'failed'}
          <div class="bubble bubble-wrong">
            <div class="bubble-text">
              <strong>That isn't the move taught in this course.</strong>
              <p>Would you like to see the lesson explanation before trying again?</p>
            </div>
          </div>
          {#if hintVisible}
            <div class="bubble bubble-soft">
              <div class="bubble-text">
                <strong>Lesson hint</strong>
                {#each coachParagraphs(practiceHintText) as paragraph}
                  <p>{paragraph}</p>
                {/each}
              </div>
            </div>
          {/if}
          <button class="btn btn-ghost" on:click={() => hintVisible = true} disabled={hintVisible}>
            {hintVisible ? 'Hint shown' : 'Show lesson hint'}
          </button>
          <button class="btn btn-primary" on:click={retryCurrentMove}>Try this move again →</button>
        {:else if phase === 'round-complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Course correct.</strong>
              <p>{queueIndex + 1} of {queue.length} guided lessons recalled.</p>
            </div>
          </div>
          <button class="btn btn-primary" on:click={() => nextLevel()}>
            {queueIndex === queue.length - 1 ? 'Finish course →' : 'Next position →'}
          </button>
        {:else if phase === 'complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Course complete.</strong>
              <p>You completed every guided course and the full practice run.</p>
            </div>
          </div>
          <a class="btn btn-primary" href={courseLibraryHref}>Back to courses →</a>
          <a class="btn btn-ghost" href="/">Back to home</a>
        {:else}
          <div class="status-line">
            {#if phase === 'thinking'}
              <span>Thinking…</span>
            {:else}
              <span>Your move.</span>
            {/if}
          </div>
        {/if}

        <div class="practice-checklist" aria-label="Course test checklist">
          <strong class="checklist-title">Course checklist</strong>
          {#each practiceLevels as practiceLevel, index}
            <div class="checklist-row" class:checklist-active={practiceLevel.id === line?.id}>
              <span
                class="checklist-mark"
                class:checklist-correct={practiceStatuses[practiceLevel.id] === 'correct'}
                class:checklist-failed={practiceStatuses[practiceLevel.id] === 'failed'}
                aria-label={practiceStatuses[practiceLevel.id]}
              >
                {practiceStatuses[practiceLevel.id] === 'correct'
                  ? '✓'
                  : practiceStatuses[practiceLevel.id] === 'failed' ? '✕' : '○'}
              </span>
              <span>Course {index + 1}</span>
            </div>
          {/each}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .page {
    min-height: 100vh; min-height: 100dvh; background: #0a0a09;
    display: flex; flex-direction: column; overflow-anchor: none;
  }
  .wrap { max-width: 640px; margin: 10vh auto 0; padding: 0 24px; font-family: 'Inter', sans-serif; text-align: center; }
  .loading-text { color: #9a978f; }
  .empty h1 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; }
  .empty p { color: #9a978f; margin: 0 0 20px; }
  .empty-cta {
    display: inline-block; background: #43c76a; color: #06140a; font-weight: 800;
    text-decoration: none; padding: 11px 20px; border-radius: 12px; border: none; cursor: pointer; font: inherit;
  }

  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto 380px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 30px 24px;
  }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .arena-panel {
    max-height: 85vh; padding: 20px; display: flex; flex-direction: column; gap: 14px;
    overflow-y: auto; font-family: 'Inter', sans-serif;
  }

  .lesson-head { display: flex; align-items: baseline; justify-content: space-between; min-width: 0; }
  .lesson-name { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #a78bfa; min-width: 0; overflow-wrap: anywhere; }
  .lesson-count { font-size: 0.82rem; font-weight: 800; color: #b7b4ac; font-variant-numeric: tabular-nums; }

  .status-line { color: #8f8c85; font-size: 0.9rem; }

  .practice-checklist {
    display: flex; flex-direction: column; gap: 6px; margin-top: auto; padding: 12px;
    border: 1px solid #3a3833; border-radius: 12px; background: rgba(0,0,0,0.12);
  }
  .checklist-title {
    margin-bottom: 3px; color: #d8d4cb; font-size: 0.72rem;
    letter-spacing: 0.07em; text-transform: uppercase;
  }
  .checklist-row {
    display: flex; align-items: center; gap: 9px; min-width: 0; padding: 5px 7px;
    border-radius: 7px; color: #8f8c85; font-size: 0.8rem; font-weight: 750;
  }
  .checklist-row.checklist-active { color: #f0ede6; background: rgba(167,139,250,0.1); }
  .checklist-mark { width: 18px; flex: 0 0 18px; color: #706d66; text-align: center; font-weight: 900; }
  .checklist-mark.checklist-correct { color: #62db84; }
  .checklist-mark.checklist-failed { color: #f87171; }

  .bubble {
    display: flex; gap: 12px; padding: 14px 16px; border-radius: 14px;
    background: rgba(167,139,250,0.08); border: 1px solid rgba(167,139,250,0.24);
  }
  .bubble.bubble-wrong { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.28); }
  .bubble.bubble-complete { background: rgba(67,199,106,0.08); border-color: rgba(67,199,106,0.28); }
  .bubble.bubble-soft { background: rgba(245,197,66,0.08); border-color: rgba(245,197,66,0.28); }
  .bubble-text { min-width: 0; }
  .bubble-text strong { color: #f2f0ec; font-size: 0.95rem; }
  .bubble-text p { margin: 6px 0 0; font-size: 0.88rem; color: #e6e3db; line-height: 1.5; }

  .btn {
    width: 100%; padding: 13px; border-radius: 12px; border: none; cursor: pointer;
    font: inherit; font-size: 0.95rem; font-weight: 800; text-align: center;
    text-decoration: none; display: block;
  }
  .btn-primary { background: #43c76a; color: #06140a; }
  .btn-primary:hover { background: #56d67d; }
  .btn-ghost { background: none; color: #8f8c85; border: 1px solid #2f2d29; }
  .btn-ghost:hover { color: #d8d4cb; }
  .btn:disabled { opacity: 0.55; cursor: default; }
  @media (max-width: 1000px) {
    .page {
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      padding-bottom: var(--mobile-bottom-space);
    }
    /* The panel's content height varies a lot by phase (a one-line "Your
       move." vs. a failed/complete bubble with a paragraph and a button),
       so a fixed panel height either overflowed or left a dead gap above
       the checklist. Let the panel size to its own content (capped, with
       internal scroll for the rare long bubble) and let the board — not a
       precomputed size — claim whatever vertical space is actually left. */
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr);
      flex: 1 1 auto; min-height: 0;
      margin: 0 auto; width: 100%; max-width: min(100%, 480px);
    }
    .arena-board-container {
      width: 100%; height: 100%; min-width: 0; min-height: 0;
      padding: 12px; order: 2;
      display: flex; align-items: flex-start; justify-content: center;
      container-type: size;
    }
    .board-square {
      width: min(100cqw, 100cqh); height: min(100cqw, 100cqh);
    }
    .arena-panel {
      position: relative; order: 1; min-width: 0;
      max-height: 45vh; max-height: 45svh;
      padding: 12px 16px; gap: 8px; overflow-y: auto;
      overscroll-behavior: contain; overflow-anchor: none;
    }
    .arena-panel-active { overflow-y: auto; }
    .arena-panel-active .lesson-head {
      min-height: 28px; flex-shrink: 0; justify-content: flex-end;
      padding-left: 92px;
    }
    .arena-panel-active .lesson-name { display: none; }
    .arena-panel-active .bubble {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    .arena-panel-active .status-line { flex-shrink: 0; }
    .bubble { min-height: 72px; padding: 12px 14px; }
    .bubble-text { overflow-wrap: anywhere; }
    .btn { padding: 10px 12px; }

    /* A vertical list of 6+ rows doesn't fit the mobile panel's fixed
       height, so it was cut off and needed its own internal scroll inside
       the already-scrolling panel. A horizontal strip fits the space and
       scrolls naturally with the rest of the page. */
    .practice-checklist {
      flex-shrink: 0; flex-direction: row; align-items: center;
      overflow-x: auto; overflow-y: visible; gap: 6px; padding: 8px 10px;
      -webkit-overflow-scrolling: touch;
    }
    .checklist-title { flex-shrink: 0; margin-bottom: 0; }
    .checklist-row { flex: 0 0 auto; white-space: nowrap; }
  }

</style>
