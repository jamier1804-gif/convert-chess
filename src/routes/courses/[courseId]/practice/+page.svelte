<script lang="ts">
  // Final course level: every lesson appears once in a shuffled run. The
  // board starts without coaching; the player can reveal the lesson text
  // with Hint when needed.
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/stores';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { triggerWinConfetti } from '$lib/confetti';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { COURSE_PRACTICE_LINE_ID, courseLinesLearned, markLearnComplete } from '$lib/courses/progress';
  import { lookupPosition, type TablebaseLookup } from '$lib/courses/tablebase';
  import type { Course, Line } from '$lib/courses/types';
  import { isFreeCourse } from '$lib/courses/entitlements';
  import {
    loadReviewFlags,
    isLineAvailableInPractice,
    isStartFenBlockedForPractice,
    isVariantBlocked,
    type ReviewFlagsManifest,
  } from '$lib/courses/reviewFlags';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { get } from 'svelte/store';
  import { courseLearnLines } from '$lib/courses/learnLines';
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
  let queue: Line[] = [];
  let guidedLevelCount = 0;
  let queueIndex = 0;
  let hintVisible = false;

  let boardEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();
  let rootLookup: TablebaseLookup | null = null;
  let hadFailure = false;
  let moveCount = 0;

  let failInfo: { correctSan: string | null } | null = null;
  let panelEl: HTMLDivElement | null = null;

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

  // Excludes exactly the positions the manifest knows are illegal — a bad
  // variant among several good ones just drops out of the pool, it doesn't
  // take the whole line down (that's practiceBlocked's job, checked before
  // a line ever reaches this queue). guardOrFail() still runs after this as
  // an independent last check (validatePosition doesn't trust the manifest
  // either), but the point here is to not even offer a position we already
  // know is bad.
  function pickStartFen(l: Line): string {
    const pool: string[] = [];
    if (!isStartFenBlockedForPractice(reviewFlags, courseId, l.id)) pool.push(l.startFen);
    l.variants.forEach((v, i) => {
      if (!isVariantBlocked(reviewFlags, courseId, l.id, i)) pool.push(v.fen);
    });
    // Shouldn't happen — a line only reaches the queue if
    // isLineAvailableInPractice() was true, which guarantees a non-empty
    // pool here — but never hand back undefined if it somehow does.
    if (!pool.length) return l.startFen;
    return pool[Math.floor(Math.random() * pool.length)];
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
    const startFen = pickStartFen(line);
    if (!guardOrFail(startFen)) return;
    hadFailure = false;
    moveCount = 0;
    failInfo = null;
    hintVisible = false;
    engine.loadFen(startFen);
    engine.setOrientation('white');
    engine.syncBoard();
    // Practice always trains the learner as White. Some course positions
    // deliberately begin with Black to move; let the defender make that
    // reply before enabling White's pieces, otherwise the board says
    // "Your move" while every White move is illegal.
    if (new Chess(startFen).turn() === 'b') {
      await playDefenderReply();
    } else {
      await beginPlayerTurn();
    }
  }

  async function beginPlayerTurn() {
    phase = 'thinking';
    engine.disableUserMoves();
    const fen = engine.getFen();
    rootLookup = await lookupPosition(fen);
    if (!rootLookup) { phase = 'error'; return; }
    phase = 'playing';
    engine.enableUserMoves();
  }

  function findUciVerdict(lookup: TablebaseLookup, orig: string, dest: string): { uci: string; verdict: string } | null {
    const plain = orig + dest;
    const hit = lookup.moves.find((m) => m.uci === plain || m.uci.startsWith(plain));
    return hit ?? null;
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing' || !rootLookup || !line) return;
    // Lock on the same tick as the accepted board event. This prevents a
    // second fast gesture from racing the async defender reply.
    phase = 'thinking';
    engine.disableUserMoves();
    engine.cancelPremove();
    unlockAudio();
    const fenBefore = engine.getFen();
    const found = findUciVerdict(rootLookup, orig, dest);
    if (!found) {
      engine.revertToCurrent();
      phase = 'playing';
      engine.enableUserMoves();
      return;
    } // not a legal move per the lookup — shouldn't happen, chessground already restricts dests

    // A move preserves the line's target result iff the position it leads
    // to shows the corresponding value for the side to move afterward:
    // 'loss' for Black when White is trying to WIN, or 'draw' either way
    // when the line's target is holding a draw. Same convention the
    // generation pipeline uses (mainline.mjs's buildGenericLine).
    const preserved = line.expectedResult === 'draw' ? found.verdict === 'draw' : found.verdict === 'loss';

    engine.applyMoveToGame(orig, dest, found.uci.length > 4 ? found.uci[4] : undefined);
    if (!guardOrFail(engine.getFen())) return;
    engine.syncBoard([orig as any, dest as any]);
    playSound(preserved ? 'move' : 'fail');
    moveCount++;

    if (!preserved) {
      hadFailure = true;
      const preservingVerdict = line.expectedResult === 'draw' ? 'draw' : 'loss';
      const bestAlt = rootLookup.moves.find((m) => m.verdict === preservingVerdict);
      let correctSan: string | null = null;
      if (bestAlt) {
        try {
          const c = new Chess(fenBefore);
          const mv = c.move({ from: bestAlt.uci.slice(0, 2), to: bestAlt.uci.slice(2, 4), promotion: bestAlt.uci.length > 4 ? bestAlt.uci[4] : 'q' });
          correctSan = mv?.san ?? null;
        } catch { /* leave null */ }
      }
      failInfo = { correctSan };
      phase = 'failed';
      void resetPanelScroll();
      track('course_final_practice_failed', { courseId, line_id: line.id });
      return;
    }

    // Win lines finish at checkmate. Draw lines have no such natural end —
    // holding long enough (or reaching a tablebase/chess.js-recognized
    // draw) is the win condition instead.
    const drawHeldLongEnough = line.expectedResult === 'draw' && (engine.isDraw() || moveCount >= 30);
    if (engine.isCheckmate() || drawHeldLongEnough) {
      phase = 'round-complete';
      void resetPanelScroll();
      return;
    }

    await playDefenderReply();
  }

  async function playDefenderReply() {
    phase = 'thinking';
    engine.disableUserMoves();
    await delay(450);
    const fen = engine.getFen();
    const lookup = await lookupPosition(fen);
    if (!lookup || !line) { phase = 'error'; return; }
    // Defender's moves are categorised from White's POV afterward — 'win'
    // means White is still winning (this reply doesn't save Black), 'draw'
    // means the defender is holding its own draw. At runtime we only have
    // WDL (no DTZ), so among all such replies we pick uniformly at random
    // rather than favouring the "most stubborn" one — that's an
    // offline-generation refinement, not a runtime need.
    const preservingVerdict = line.expectedResult === 'draw' ? 'draw' : 'win';
    const stillLosing = lookup.moves.filter((m) => m.verdict === preservingVerdict);
    const pool = stillLosing.length ? stillLosing : lookup.moves;
    if (!pool.length) { phase = 'error'; return; }
    const choice = pool[Math.floor(Math.random() * pool.length)];

    try {
      const c = new Chess(fen);
      const mv = c.move({ from: choice.uci.slice(0, 2), to: choice.uci.slice(2, 4), promotion: choice.uci.length > 4 ? choice.uci[4] : 'q' });
      if (!mv) { phase = 'error'; return; }
      engine.applyMoveToGame(choice.uci.slice(0, 2), choice.uci.slice(2, 4), choice.uci.length > 4 ? choice.uci[4] : undefined);
      if (!guardOrFail(engine.getFen())) return;
      engine.syncBoard([choice.uci.slice(0, 2) as any, choice.uci.slice(2, 4) as any]);
      playSound('move');
    } catch { phase = 'error'; return; }

    if (engine.isCheckmate() || engine.isStalemate() || engine.isDraw()) {
      // For a draw line, the opponent's move ending in a recognized draw
      // (repetition, insufficient material) is the expected, successful
      // ending. For a win line this shouldn't happen from a genuinely
      // losing position, but handle it rather than getting stuck.
      phase = 'round-complete';
      void resetPanelScroll();
      return;
    }

    await beginPlayerTurn();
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

      // A line is excluded from the queue (and the "every line learned"
      // gate) only when NO valid starting position remains for it at all —
      // a line with one bad variant among several good ones, or a bad
      // variant but a fine startFen, stays in Practice with a smaller pool
      // (pickStartFen below). This is deliberately narrower than Learn's
      // isLineUnderReview gate, which fires on startFen/mainLine issues a
      // variant-only problem never touches.
      reviewFlags = await loadReviewFlags();
      const playableLines = course.lines.filter((l) => isLineAvailableInPractice(reviewFlags, courseId, l.id));
      if (!playableLines.length) { phase = 'not-found'; return; }

      const guidedLines = courseLearnLines(course);
      const guidedLineIds = guidedLines.map((item) => item.id);
      guidedLevelCount = guidedLines.length;
      if (courseLinesLearned(course.id, guidedLineIds) < guidedLineIds.length) {
        phase = 'locked';
        return;
      }
      queue = shuffle(playableLines);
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
</script>

<svelte:head>
  <title>{course ? `${course.title}: Final Practice` : 'Course Practice'} — ConvertChess</title>
</svelte:head>

<div class="page">
  <Navbar
    showStreakAndProfile={true}
    mobileTitle={course ? `${course.title} — Final practice` : null}
    mobileBackHref="/courses/{courseId}"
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
        <p>Complete every course level first. The final level mixes all of them together.</p>
        <a class="empty-cta" href="/courses/{courseId}">Back to course →</a>
      </div>
    </div>
  {:else if phase === 'guard-failed'}
    <div class="wrap">
      <div class="empty">
        <h1>This lesson is temporarily unavailable while we check it.</h1>
        <a class="empty-cta" href="/courses/{courseId}">Back to the course →</a>
      </div>
    </div>
  {:else if phase === 'premium-locked'}
    <div class="wrap">
      <div class="empty">
        <h1>Unlock course practice</h1>
        <p>Premium includes every guided course and its final mixed practice level.</p>
        <a class="empty-cta" href="/pricing">Start 7-day free trial →</a>
      </div>
    </div>
  {:else if phase === 'error'}
    <div class="wrap">
      <div class="empty">
        <h1>Couldn't verify that position</h1>
        <p>The tablebase lookup failed — try again.</p>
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
          <Board bind:el={boardEl} failed={phase === 'failed'} success={phase === 'complete' && !hadFailure} />
        </div>
      </div>

      <div class="arena-panel" class:arena-panel-active={phase === 'thinking' || phase === 'playing'} bind:this={panelEl}>
        <div class="lesson-head">
          <span class="lesson-name">Level {guidedLevelCount + 1} — Course Practice</span>
          <span class="lesson-count">{queueIndex + 1} / {queue.length}</span>
        </div>

        {#if phase === 'failed'}
          <div class="bubble bubble-wrong">
            <div class="bubble-text">
              <strong>{line?.expectedResult === 'draw' ? 'That move let the draw slip.' : 'That move let the win slip.'}</strong>
              {#if failInfo?.correctSan}<p>The move that kept it was <strong>{failInfo.correctSan}</strong>.</p>{/if}
            </div>
          </div>
          <button class="btn btn-primary" on:click={() => startAttempt()}>Try this position again →</button>
          <a class="btn btn-ghost" href="/courses/{courseId}">Back to course</a>
        {:else if phase === 'round-complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>{line?.expectedResult === 'draw' ? 'Draw held.' : 'Position converted.'}</strong>
              <p>{queueIndex + 1} of {queue.length} practice positions complete.</p>
            </div>
          </div>
          <button class="btn btn-primary" on:click={() => nextLevel()}>
            {queueIndex === queue.length - 1 ? 'Finish course →' : 'Next position →'}
          </button>
        {:else if phase === 'complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Course complete.</strong>
              <p>You completed every guided level and the full practice run.</p>
            </div>
          </div>
          <a class="btn btn-primary" href="/courses/{courseId}">Back to course →</a>
          <a class="btn btn-ghost" href="/">Back to home</a>
        {:else}
          {#if hintVisible}
            <div class="bubble bubble-soft">
              <div class="bubble-text">
                <strong>{line?.name}</strong>
                <p>{line?.mainLine[0]?.coachText ?? line?.techniqueSummary}</p>
              </div>
            </div>
          {/if}
          <div class="status-line">
            {#if phase === 'thinking'}
              <span>Thinking…</span>
            {:else}
              <span>Your move.</span>
            {/if}
          </div>
          <button class="btn btn-ghost hint-btn" on:click={() => hintVisible = true} disabled={hintVisible}>
            {hintVisible ? 'Hint shown' : 'Hint'}
          </button>
        {/if}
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

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 14px; font-family: 'Inter', sans-serif; }

  .lesson-head { display: flex; align-items: baseline; justify-content: space-between; min-width: 0; }
  .lesson-name { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #a78bfa; min-width: 0; overflow-wrap: anywhere; }
  .lesson-count { font-size: 0.82rem; font-weight: 800; color: #b7b4ac; font-variant-numeric: tabular-nums; }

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
  .hint-btn { margin-top: auto; }

  @media (max-width: 1000px) {
    .page {
      --mobile-nav-height: 58px;
      --mobile-panel-height: clamp(200px, 30vh, 260px);
      --mobile-panel-height: clamp(200px, 30svh, 260px);
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-arena-size: min(100vw, calc(100vh - var(--mobile-nav-height) - var(--mobile-panel-height) - var(--mobile-bottom-space)));
      --mobile-arena-size: min(100vw, calc(100svh - var(--mobile-nav-height) - var(--mobile-panel-height) - var(--mobile-bottom-space)));
      padding-bottom: var(--mobile-bottom-space);
    }
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); margin: 0 auto;
      width: max(280px, var(--mobile-arena-size)); max-width: min(100%, 480px);
    }
    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1; padding: 12px;
      order: 2; min-width: 0;
    }
    .arena-panel {
      position: relative; order: 1; min-width: 0; height: var(--mobile-panel-height);
      padding: 12px 16px; gap: 8px; overflow-y: auto;
      overscroll-behavior: contain; overflow-anchor: none;
    }
    .arena-panel-active { overflow-y: hidden; }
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
    .arena-panel-active .hint-btn {
      position: absolute; z-index: 1; top: 8px; left: 16px;
      width: auto; margin: 0; padding: 7px 12px;
    }
    .bubble { min-height: 72px; padding: 12px 14px; }
    .bubble-text { overflow-wrap: anywhere; }
    .btn { padding: 10px 12px; }
  }

  @media (max-width: 640px) {
    .page { --mobile-nav-height: 56px; }
  }
</style>
