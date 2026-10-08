<script lang="ts">
  // Daily review: today's due lessons, one position each, played from
  // memory with no coaching. Same scripted runner as Course Practice; the
  // difference is the result goes back to the review schedule — remembered
  // pushes the lesson further out, forgotten brings it back sooner.
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { triggerWinConfetti } from '$lib/confetti';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { currentUser, authLoading, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { isFreeCourse } from '$lib/courses/entitlements';
  import { loadReviewFlags, isLineAvailableInPractice, type ReviewFlagsManifest } from '$lib/courses/reviewFlags';
  import { isTaughtPracticeMove } from '$lib/courses/practice';
  import { coachParagraphs } from '$lib/courses/coachCopy';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import type { Course, Line } from '$lib/courses/types';
  import {
    MAX_REVIEW_BOX,
    dailyReviewQueue,
    describeDue,
    lessonReviewScenes,
    nextDueAt,
    pickReviewScene,
    type ReviewItem,
  } from '$lib/reviews/schedule';
  import {
    enrollCompletedLessons,
    fetchReviewItems,
    fetchReviewReminders,
    saveReviewReminders,
    submitReviewResult,
  } from '$lib/reviews/client';
  import { reviewTransformFor, transformLabel, transformLine, type BoardTransform } from '$lib/reviews/transform';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  type Phase =
    | 'loading' | 'signed-out' | 'empty' | 'all-done' | 'locked'
    | 'thinking' | 'playing' | 'failed' | 'item-done' | 'summary'
    | 'guard-failed' | 'error';
  let phase: Phase = 'loading';

  interface QueueEntry {
    item: ReviewItem;
    course: Course;
    scene: Line;
    transform: BoardTransform;
    lessonTitle: string;
  }

  let allItems: ReviewItem[] = [];
  let queue: QueueEntry[] = [];
  let queueIndex = 0;
  let lockedDueCount = 0;
  let entry: QueueEntry | null = null;
  let missed = false;
  let hintVisible = false;
  let alternativeNote = false;
  let outcome: { passed: boolean; item: ReviewItem; counted: boolean } | null = null;
  let results: boolean[] = [];

  // Opt-in "reviews due" email. null = unknown (signed out / failed load).
  let remindersEnabled: boolean | null = null;
  let remindersSaving = false;
  let remindersJustOff = false;

  async function toggleReminders() {
    if (remindersEnabled === null || remindersSaving) return;
    const next = !remindersEnabled;
    remindersSaving = true;
    if (await saveReviewReminders(next)) {
      remindersEnabled = next;
      remindersJustOff = false;
      track('review_reminders_changed', { enabled: next });
    }
    remindersSaving = false;
  }

  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();
  let stepIndex = 0;
  let moveEffect: { dest: string; correct: boolean; id: number } | null = null;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  function showMoveEffect(dest: string, correct: boolean) {
    const id = Date.now();
    moveEffect = { dest, correct, id };
    setTimeout(() => {
      if (moveEffect?.id === id) moveEffect = null;
    }, 500);
  }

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

  function guardOrFail(fen: string): boolean {
    const result = validatePosition(fen);
    if (!result.valid) {
      console.error('[review] validatePosition rejected a position', fen, result.reasons, result.parseError);
      phase = 'guard-failed';
      return false;
    }
    return true;
  }

  const courseCache = new Map<string, Course | null>();
  async function loadCourse(courseId: string): Promise<Course | null> {
    if (courseCache.has(courseId)) return courseCache.get(courseId) ?? null;
    const res = await fetch(`/courses/${encodeURIComponent(courseId)}.json`).catch(() => null);
    const course = res?.ok ? ((await res.json()) as Course) : null;
    courseCache.set(courseId, course);
    return course;
  }

  async function buildQueue(items: ReviewItem[], flags: ReviewFlagsManifest | null): Promise<QueueEntry[]> {
    const built: QueueEntry[] = [];
    for (const item of items) {
      if (item.source !== 'course') continue;
      const course = await loadCourse(item.courseId);
      if (!course) continue;
      const scenes = lessonReviewScenes(course, item.lessonId)
        .filter((line) => isLineAvailableInPractice(flags, course.id, line.id));
      const original = pickReviewScene(scenes, item.reps);
      if (!original) continue;
      // Once a lesson has been remembered a couple of times, show it
      // mirrored or colour-swapped so it's recalled as an idea, not a picture.
      const wanted = reviewTransformFor(item.box, item.reps);
      const transformed = transformLine(original, wanted);
      const scene = transformed ?? original;
      const transform = transformed ? wanted : 'none';
      const lessonTitle = course.lines.find((line) => line.id === item.lessonId)?.name ?? course.title;
      built.push({ item, course, scene, transform, lessonTitle });
    }
    return built;
  }

  function currentStep() {
    return entry?.scene.mainLine[stepIndex] ?? null;
  }

  async function startEntry() {
    if (!entry) return;
    if (!guardOrFail(entry.scene.startFen)) return;
    stepIndex = 0;
    missed = false;
    hintVisible = false;
    alternativeNote = false;
    outcome = null;
    engine.loadFen(entry.scene.startFen);
    engine.setOrientation(entry.scene.sideToMove);
    engine.syncBoard();
    await advanceToPlayerTurn();
  }

  async function advanceToPlayerTurn() {
    if (!entry) return;
    phase = 'thinking';
    engine.disableUserMoves();
    while (currentStep() && currentStep()?.mover !== entry.scene.sideToMove) {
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
      await finishEntry();
      return;
    }
    phase = 'playing';
    engine.enableUserMoves();
  }

  async function finishEntry() {
    if (!entry) return;
    const passed = !missed;
    results = [...results, passed];
    phase = 'item-done';
    void resetPanelScroll();
    const res = await submitReviewResult(entry.item.itemId, passed);
    outcome = res ? { passed, ...res } : { passed, item: entry.item, counted: false };
    track('review_item_completed', {
      item_id: entry.item.itemId,
      passed,
      box: outcome.item.box,
      counted: outcome.counted,
    });
  }

  async function onUserMove(orig: string, dest: string) {
    const step = currentStep();
    if (phase !== 'playing' || !entry || !step || step.mover !== entry.scene.sideToMove) return;
    phase = 'thinking';
    engine.disableUserMoves();
    engine.cancelPremove();
    unlockAudio();

    alternativeNote = false;
    const taught = isTaughtPracticeMove(step, orig, dest, entry.scene.sideToMove);
    const keepsResult = step.acceptedMoves?.some((uci) => uci.slice(0, 4) === orig + dest);
    if (!taught && keepsResult) {
      // Objectively fine, so not a miss — but the review checks the lesson's plan.
      engine.revertToCurrent();
      alternativeNote = true;
      phase = 'playing';
      engine.enableUserMoves();
      return;
    }
    if (!taught) {
      engine.revertToCurrent();
      playSound('fail');
      showMoveEffect(dest, false);
      missed = true;
      hintVisible = false;
      phase = 'failed';
      void resetPanelScroll();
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

  function retryMove() {
    if (phase !== 'failed') return;
    hintVisible = false;
    phase = 'playing';
    engine.enableUserMoves();
  }

  async function nextEntry() {
    if (queueIndex >= queue.length - 1) {
      allItems = (await fetchReviewItems()) ?? allItems;
      phase = 'summary';
      void resetPanelScroll();
      if (results.length && results.every(Boolean)) triggerWinConfetti();
      track('review_session_completed', {
        reviewed: results.length,
        remembered: results.filter(Boolean).length,
      });
      return;
    }
    queueIndex++;
    entry = queue[queueIndex];
    void resetPanelScroll();
    await startEntry();
  }

  onMount(async () => {
    track('review_opened');
    remindersJustOff = new URL(location.href).searchParams.get('reminders') === 'off';
    try {
      await waitForAuth();
      const user = get(currentUser);
      if (!user) { phase = 'signed-out'; return; }
      if (!get(tierState).loaded) await loadUserTier(user.id);
      await enrollCompletedLessons();
      const [items, flags, reminders] = await Promise.all([fetchReviewItems(), loadReviewFlags(), fetchReviewReminders()]);
      remindersEnabled = reminders;
      if (!items) { phase = 'error'; return; }
      allItems = items;
      if (!items.length) { phase = 'empty'; return; }

      const due = dailyReviewQueue(items);
      const allowed = get(isPremium) ? due : due.filter((item) => isFreeCourse(item.courseId));
      lockedDueCount = due.length - allowed.length;
      if (!due.length) { phase = 'all-done'; return; }
      if (!allowed.length) { phase = 'locked'; return; }

      queue = await buildQueue(allowed, flags);
      if (!queue.length) { phase = 'all-done'; return; }
      queueIndex = 0;
      entry = queue[0];
      track('review_session_started', { due: due.length, queued: queue.length, locked: lockedDueCount });

      phase = 'thinking';
      await tick();
      if (boardEl) engine.mount(boardEl, (o, d) => void onUserMove(o, d));
      engine.setPremoveEnabled(false);
      await startEntry();
    } catch (err) {
      console.error('[review] failed to start', err);
      phase = 'error';
    }
  });

  onDestroy(() => engine.destroy());

  $: step = currentStep();
  // A transformed scene has no coach text (it named the original squares),
  // so its hint is the lesson's move itself.
  $: hintText = entry?.transform !== 'none'
    ? (step ? `The lesson's move here is ${step.moveSan}.` : '')
    : step?.coachText ?? entry?.scene.techniqueSummary ?? '';
  $: transformNote = entry ? transformLabel(entry.transform) : null;
  $: upcoming = nextDueAt(allItems);
  $: remembered = results.filter(Boolean).length;
  $: boardActive = ['thinking', 'playing', 'failed', 'item-done'].includes(phase);
</script>

<svelte:head>
  <title>Daily Review — ConvertChess</title>
</svelte:head>

{#snippet reminderToggle()}
  {#if remindersEnabled !== null}
    <label class="reminder-toggle">
      <input type="checkbox" checked={remindersEnabled} disabled={remindersSaving} on:change={toggleReminders} />
      <span>Email me when reviews are due <span class="reminder-note">(at most every 3 days)</span></span>
    </label>
  {/if}
{/snippet}

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle="Daily review" mobileBackHref="/" />

  {#if remindersJustOff}
    <p class="reminder-off-note">Review reminders are off. You won't get any more of those emails.</p>
  {/if}

  {#if phase === 'loading'}
    <div class="wrap"><p class="loading-text">Loading your reviews…</p></div>
  {:else if phase === 'signed-out'}
    <div class="wrap">
      <div class="empty">
        <h1>Keep what you've learned</h1>
        <p>Every lesson you finish comes back for a quick review a day later, then after 3, 7, 16, 35 and 90 days. Sign in so your review schedule follows you.</p>
        <button class="empty-cta" on:click={() => showSignInModal()}>Sign in →</button>
      </div>
    </div>
  {:else if phase === 'empty'}
    <div class="wrap">
      <div class="empty">
        <h1>Nothing to review yet</h1>
        <p>Finish a lesson and it'll come back here tomorrow, so you remember it in your own games, not just today.</p>
        <a class="empty-cta" href="/#courses">Pick a lesson →</a>
        {@render reminderToggle()}
      </div>
    </div>
  {:else if phase === 'all-done'}
    <div class="wrap">
      <div class="empty">
        <h1>You're all caught up</h1>
        <p>
          {#if upcoming}Your next review is due {describeDue(upcoming)}.{:else}No reviews are scheduled.{/if}
          Learning a new lesson adds it to your schedule.
        </p>
        <a class="empty-cta" href="/#courses">Learn something new →</a>
        {@render reminderToggle()}
      </div>
    </div>
  {:else if phase === 'locked'}
    <div class="wrap">
      <div class="empty">
        <h1>{lockedDueCount} {lockedDueCount === 1 ? 'lesson is' : 'lessons are'} due for review</h1>
        <p>Reviews keep Premium lessons fresh. Without them, most of what you learned fades within a few weeks.</p>
        <a class="empty-cta" href="/pricing">Keep my reviews going →</a>
      </div>
    </div>
  {:else if phase === 'guard-failed'}
    <div class="wrap">
      <div class="empty">
        <h1>This position is temporarily unavailable while we check it.</h1>
        <button class="empty-cta" on:click={() => nextEntry()}>Skip to the next review →</button>
      </div>
    </div>
  {:else if phase === 'error'}
    <div class="wrap">
      <div class="empty">
        <h1>Couldn't load your reviews</h1>
        <p>Reload the page to try again.</p>
        <button class="empty-cta" on:click={() => location.reload()}>Reload</button>
      </div>
    </div>
  {:else if phase === 'summary'}
    <div class="wrap">
      <div class="empty">
        <h1>{!results.length ? 'Review finished' : remembered === results.length ? 'Everything remembered' : `${remembered} of ${results.length} remembered`}</h1>
        <p>
          {#if remembered < results.length}The ones you missed come back sooner, so they stick.{/if}
          {#if upcoming}Your next review is due {describeDue(upcoming)}.{/if}
        </p>
        {#if lockedDueCount}
          <p>{lockedDueCount} more {lockedDueCount === 1 ? 'review is' : 'reviews are'} waiting from Premium lessons.</p>
        {/if}
        <a class="empty-cta" href="/#courses">Back to courses →</a>
        {@render reminderToggle()}
      </div>
    </div>
  {/if}

  <!-- The board stays mounted for the whole session so chessground isn't rebuilt between positions. -->
  <div class="arena-grid" class:hidden={!boardActive}>
    <div class="arena-board-container">
      <div
        class="board-square"
        class:pieces-custom={$pieceSet === 'custom'}
        class:board-brown={$boardTheme === 'brown'}
        class:board-blue={$boardTheme === 'blue'}
        class:board-pink={$boardTheme === 'pink'}
      >
        <Board bind:el={boardEl} failed={phase === 'failed'} success={phase === 'item-done' && !missed} />
        {#if moveEffect}
          <MoveEffect dest={moveEffect.dest} correct={moveEffect.correct} orientation={entry?.scene.sideToMove ?? 'white'} />
        {/if}
      </div>
    </div>

    <div class="arena-panel" class:arena-panel-active={phase === 'thinking' || phase === 'playing'} bind:this={panelEl}>
      <div class="lesson-head">
        <span class="lesson-name">Daily review</span>
        <span class="lesson-count">{queueIndex + 1} / {queue.length}</span>
      </div>

      {#if entry}
        <div class="item-meta">
          <span class="item-course">{entry.course.title}</span>
          <strong class="item-lesson">{entry.lessonTitle}</strong>
          {#if transformNote}
            <span class="item-transform" title="Same lesson, different look — the idea hasn't changed.">{transformNote}</span>
          {/if}
          <span class="strength" aria-label="Memory strength {entry.item.box + 1} of {MAX_REVIEW_BOX + 1}">
            {#each Array(MAX_REVIEW_BOX + 1) as _, i}
              <span class="strength-pip" class:filled={i <= entry.item.box}></span>
            {/each}
          </span>
        </div>
      {/if}

      {#if alternativeNote && phase === 'playing'}
        <div class="bubble bubble-soft">
          <div class="bubble-text">
            <p>That move also keeps the result. This review checks the lesson's plan, so find the move it used.</p>
          </div>
        </div>
      {/if}

      {#if phase === 'failed'}
        <div class="bubble bubble-wrong">
          <div class="bubble-text">
            <strong>Not the lesson's move.</strong>
            <p>This one comes back sooner. Finish the position so the idea sticks.</p>
          </div>
        </div>
        {#if hintVisible}
          <div class="bubble bubble-soft">
            <div class="bubble-text">
              <strong>Lesson hint</strong>
              {#each coachParagraphs(hintText) as paragraph}
                <p>{paragraph}</p>
              {/each}
            </div>
          </div>
        {/if}
        <button class="btn btn-ghost" on:click={() => (hintVisible = true)} disabled={hintVisible}>
          {hintVisible ? 'Hint shown' : 'Show lesson hint'}
        </button>
        <button class="btn btn-primary" on:click={retryMove}>Try again →</button>
      {:else if phase === 'item-done'}
        <div class="bubble" class:bubble-complete={!missed} class:bubble-wrong={missed}>
          <div class="bubble-text">
            <strong>{missed ? 'Forgotten — back soon' : 'Remembered'}</strong>
            {#if !outcome}
              <p>Saving…</p>
            {:else if outcome.counted}
              <p>Next review {describeDue(outcome.item.dueAt)}.</p>
            {:else}
              <p>Couldn't save this review. It'll stay in today's list.</p>
            {/if}
          </div>
        </div>
        <button class="btn btn-primary" on:click={() => nextEntry()} disabled={!outcome}>
          {queueIndex === queue.length - 1 ? 'Finish review →' : 'Next position →'}
        </button>
      {:else}
        <div class="status-line">
          {#if phase === 'thinking'}<span>Thinking…</span>{:else}<span>Your move — play it from memory.</span>{/if}
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .page {
    min-height: 100vh; min-height: 100dvh; background: #0a0a09;
    display: flex; flex-direction: column; overflow-anchor: none;
  }
  .hidden { display: none !important; }
  .wrap { max-width: 640px; margin: 10vh auto 0; padding: 0 24px; font-family: 'Inter', sans-serif; text-align: center; }
  .loading-text { color: #9a978f; }
  .reminder-toggle {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    margin-top: 22px; color: #d8d4cb; font-size: 0.9rem; cursor: pointer;
  }
  .reminder-toggle input { width: 18px; height: 18px; accent-color: #43c76a; cursor: pointer; }
  .reminder-note { color: #8f8c85; }
  .reminder-off-note {
    max-width: 640px; width: calc(100% - 32px); margin: 16px auto 0; padding: 10px 16px; border-radius: 10px; box-sizing: border-box;
    background: rgba(245,197,66,0.08); border: 1px solid rgba(245,197,66,0.28);
    color: #e6e3db; font-family: 'Inter', sans-serif; font-size: 0.88rem; text-align: center;
  }
  .empty h1 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; }
  .empty p { color: #9a978f; margin: 0 0 20px; line-height: 1.5; }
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
  .lesson-name { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #a78bfa; }
  .lesson-count { font-size: 0.82rem; font-weight: 800; color: #b7b4ac; font-variant-numeric: tabular-nums; }

  .item-meta { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .item-course { color: #8f8c85; font-size: 0.78rem; font-weight: 700; }
  .item-lesson { color: #f2f0ec; font-size: 1.05rem; overflow-wrap: anywhere; }
  .item-transform {
    align-self: flex-start; margin-top: 2px; padding: 2px 8px; border-radius: 999px;
    background: rgba(245,197,66,0.12); color: #f5c542; font-size: 0.72rem; font-weight: 800;
  }
  .strength { display: flex; gap: 4px; margin-top: 4px; }
  .strength-pip { width: 22px; height: 6px; border-radius: 3px; background: #3a3833; }
  .strength-pip.filled { background: #43c76a; }

  .status-line { color: #8f8c85; font-size: 0.9rem; }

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
    .wrap { padding: 0 16px; }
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
    .board-square { width: min(100cqw, 100cqh); height: min(100cqw, 100cqh); }
    .arena-panel {
      position: relative; order: 1; min-width: 0;
      max-height: 45vh; max-height: 45svh;
      padding: 12px 16px; gap: 8px; overflow-y: auto;
      overscroll-behavior: contain; overflow-anchor: none;
    }
    .bubble { padding: 12px 14px; }
    .bubble-text { overflow-wrap: anywhere; }
    .btn { padding: 10px 12px; }
  }
</style>
