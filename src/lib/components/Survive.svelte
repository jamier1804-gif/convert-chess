<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme, addRatingGain, recordDrillFail } from '$lib/stores/progress';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import type { Drill } from '$lib/types';

  export let drills: Drill[];
  export let backHref: string = '/';

  const MAX_LIVES = 3;
  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;

  type Phase = 'playing' | 'results' | 'review';
  let phase: Phase = 'playing';

  let lives = MAX_LIVES;
  let score = 0;
  let totalAttempts = 0;
  let correctMoves = 0;
  let bestStreak = 0;
  let currentStreak = 0;

  let currentDrill: Drill | null = null;
  let drillMoveIndex = 0;
  let opponentTimer: ReturnType<typeof setTimeout> | undefined;
  let advanceTimer: ReturnType<typeof setTimeout> | undefined;
  let isFlashing: 'success' | 'error' | null = null;
  let livesShake = false;
  let playerColor: 'white' | 'black' = 'white';

  let personalBest: number | null = null;
  let isNewBest = false;

  // Review tracking (post-run)
  type DrillAttemptRecord = { drill: Drill; solved: boolean; wrongMoves: number; orientation: 'white' | 'black' };
  let drillHistory: DrillAttemptRecord[] = [];
  let currentDrillWrongMoves = 0;
  let currentDrillSolved = false;
  let reviewDrillIndex = 0;
  let reviewStepIndex = -1;

  let drillQueue: Drill[] = [];

  const STATS_KEY = 'survive-stats';
  type SurviveStatsBlob = {
    runs: number; bestRun: number; totalHeld: number;
    totalAttempts: number; correctMoves: number; bestStreak: number;
  };

  function readStats(): SurviveStatsBlob {
    const base: SurviveStatsBlob = { runs: 0, bestRun: 0, totalHeld: 0, totalAttempts: 0, correctMoves: 0, bestStreak: 0 };
    if (typeof window === 'undefined') return base;
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (raw) return { ...base, ...JSON.parse(raw) };
    } catch { /* ignore corrupt blob */ }
    return base;
  }

  function loadPersonalBest() {
    const s = readStats();
    personalBest = s.runs > 0 ? s.bestRun : null;
  }

  // Fold this run into the aggregate stat blob and sync it cross-device.
  // 'survive-stats' is in progressSync's STAT_KEYS, so syncXpAndCelebrate →
  // pushProgress persists it to the server — no per-device reset.
  function recordRunStats() {
    if (typeof window === 'undefined') return;
    const s = readStats();
    isNewBest = score > s.bestRun && score > 0;
    s.runs += 1;
    s.bestRun = Math.max(s.bestRun, score);
    s.totalHeld += score;
    s.totalAttempts += totalAttempts;
    s.correctMoves += correctMoves;
    s.bestStreak = Math.max(s.bestStreak, bestStreak);
    localStorage.setItem(STATS_KEY, JSON.stringify(s));
    personalBest = s.bestRun;
    void syncXpAndCelebrate();
  }

  function shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startGame() {
    unlockAudio();
    loadPersonalBest();
    phase = 'playing';
    lives = MAX_LIVES;
    score = 0;
    totalAttempts = 0;
    correctMoves = 0;
    bestStreak = 0;
    currentStreak = 0;
    isNewBest = false;
    drillHistory = [];
    currentDrillWrongMoves = 0;
    currentDrillSolved = false;
    currentDrill = null;
    drillQueue = shuffle(drills);
    loadNextPuzzle();
  }

  function clearOpponentTimer() {
    if (opponentTimer) clearTimeout(opponentTimer);
    opponentTimer = undefined;
  }

  function loadNextPuzzle() {
    clearOpponentTimer();

    if (currentDrill !== null) {
      drillHistory = [...drillHistory, { drill: currentDrill, solved: currentDrillSolved, wrongMoves: currentDrillWrongMoves, orientation: playerColor }];
    }
    currentDrillWrongMoves = 0;
    currentDrillSolved = false;

    if (drillQueue.length === 0) drillQueue = shuffle(drills);

    currentDrill = drillQueue.pop()!;
    drillMoveIndex = 0;
    engine.clearShapes();
    engine.setAutoArrowsAndSquares([], []);

    const orientation = (currentDrill.orientation as 'white' | 'black') || (currentDrill.fen.split(' ')[1] === 'b' ? 'black' : 'white');
    playerColor = orientation;

    engine.loadFen(currentDrill.fen);
    engine.setOrientation(orientation);
    engine.syncBoard();

    const firstStep = currentDrill.steps[0];
    if (firstStep?.auto) {
      playOpponent();
    } else {
      engine.enableUserMoves();
    }
  }

  function playOpponent() {
    if (!currentDrill) return;
    engine.disableUserMoves();
    opponentTimer = setTimeout(() => {
      if (!currentDrill) return;
      const step = currentDrill.steps[drillMoveIndex];
      if (!step) return;
      const { ok, capture } = engine.playStep(step);
      if (!ok) return;
      playSound(capture ? 'capture' : 'move');
      drillMoveIndex++;
      const nextStep = currentDrill.steps[drillMoveIndex];
      if (nextStep?.auto) {
        playOpponent();
      } else {
        engine.syncBoard();
      }
    }, 100);
  }

  function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing' || !currentDrill) return;
    const step = currentDrill.steps[drillMoveIndex];
    if (!step) return;

    totalAttempts++;
    const { ok, capture } = engine.tryUserMove(orig, dest, step);

    if (!ok) {
      // A wrong move costs a life — but you stay on the position and retry,
      // with the piece you need to move lit up.
      playSound('fail');
      currentStreak = 0;
      currentDrillWrongMoves++;
      if (currentDrill) recordDrillFail(currentDrill.id);
      isFlashing = 'error';
      lives = Math.max(0, lives - 1);
      livesShake = true;
      setTimeout(() => { livesShake = false; }, 450);

      if (lives <= 0) {
        // Out of lives — reveal the move you missed, then end the run.
        const resolved = engine.resolveStepMove(step);
        if (resolved) engine.drawArrow(resolved.from, resolved.to);
        engine.lockBoard();
        setTimeout(() => endGame(false), 1000);
        return;
      }

      // Highlight the piece to move and let them try the position again.
      const resolved = engine.resolveStepMove(step);
      if (resolved) engine.setAutoArrowsAndSquares([], [{ square: resolved.from, brush: 'y' }]);
      return;
    }

    correctMoves++;
    playSound(capture ? 'capture' : 'move');

    drillMoveIndex++;
    const isComplete = drillMoveIndex >= currentDrill.steps.length;

    if (isComplete) {
      // Streak = drills held, not individual moves played.
      currentStreak++;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      currentDrillSolved = true;
      score++;
      isFlashing = 'success';
      setTimeout(() => { isFlashing = null; }, 500);
      setTimeout(() => loadNextPuzzle(), 500);
    } else {
      engine.disableUserMoves();
      playOpponent();
    }
  }

  function endGame(_manual: boolean) {
    clearOpponentTimer();
    if (advanceTimer) clearTimeout(advanceTimer);
    engine.lockBoard();
    recordRunStats();
    if (currentDrill !== null) {
      drillHistory = [...drillHistory, { drill: currentDrill, solved: currentDrillSolved, wrongMoves: currentDrillWrongMoves, orientation: playerColor }];
    }
    addRatingGain(Math.min(60, Math.round(score * 2)));
    phase = 'results';
  }

  // ── Review ──────────────────────────────────────────────────────────
  async function enterReview() {
    if (drillHistory.length === 0) return;
    reviewDrillIndex = 0;
    reviewStepIndex = -1;
    phase = 'review';
    await tick();
    loadReviewDrill(0);
  }

  function loadReviewDrill(index: number) {
    reviewDrillIndex = index;
    reviewStepIndex = -1;
    const record = drillHistory[index];
    const drill = record.drill;
    const orientation = (drill.orientation as 'white' | 'black') || (drill.fen.split(' ')[1] === 'b' ? 'black' : 'white');
    playerColor = orientation;
    engine.loadFen(drill.fen);
    engine.setOrientation(orientation);
    engine.clearShapes();
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
    engine.disableUserMoves();
  }

  function reviewStepForward() {
    const record = drillHistory[reviewDrillIndex];
    if (reviewStepIndex >= record.drill.steps.length - 1) return;
    reviewStepIndex++;
    engine.playStep(record.drill.steps[reviewStepIndex]);
    playSound('move');
  }

  function reviewStepBackward() {
    if (reviewStepIndex < 0) return;
    reviewStepIndex--;
    const record = drillHistory[reviewDrillIndex];
    engine.loadFen(record.drill.fen);
    engine.clearShapes();
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
    for (let i = 0; i <= reviewStepIndex; i++) engine.playStep(record.drill.steps[i]);
    engine.disableUserMoves();
  }

  function getResultTitle(): string {
    if (score >= 20) return 'Unbreakable!';
    if (score >= 12) return 'Iron Defence!';
    if (score >= 8) return 'Held the Line!';
    if (score >= 5) return 'Solid Stand!';
    if (score >= 2) return 'You Survived a While';
    return 'Run Over';
  }

  $: accuracy = totalAttempts > 0 ? Math.round((correctMoves / totalAttempts) * 100) : 0;

  onMount(async () => {
    await tick();
    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
    // Jump straight into a run — no lobby.
    startGame();
  });

  onDestroy(() => {
    clearOpponentTimer();
    if (advanceTimer) clearTimeout(advanceTimer);
    engine.destroy();
  });
</script>

<div class="page-container">
  <Navbar {backHref} backLabel="Back" />
  <div class="arena-grid">

    <!-- Board column -->
    <div class="arena-board-container">
      <div class="board-wrapper">
        <div
          class="board-square"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board bind:el={boardEl} success={isFlashing === 'success'} failed={isFlashing === 'error'} />
        </div>
      </div>
    </div>

    <!-- Panel column -->
    <div class="arena-panel">
      <div class="panel-top">
        <span class="header-label">Survive</span>
      </div>

      {#if phase === 'playing' && currentDrill}
        <span class="turn-indicator">
          <span class="turn-dot" class:turn-white={playerColor === 'white'} class:turn-black={playerColor === 'black'}></span>
          {playerColor === 'white' ? 'White to move' : 'Black to move'}
        </span>
      {/if}

      {#if phase === 'playing'}
        <div class="board-stats">
          <span class="board-stat-lives" class:lives-shake={livesShake}>
            {#each Array(MAX_LIVES) as _, i}
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 21s-7-4.35-9.5-8.5C.5 9 2 5.5 5.5 5.5c2 0 3.2 1.2 4.5 3 1.3-1.8 2.5-3 4.5-3C18 5.5 19.5 9 17.5 12.5 15 16.65 12 21 12 21z" fill={i < lives ? '#ef4444' : 'none'} stroke={i < lives ? '#ef4444' : '#3a3835'} stroke-width="1.6"/></svg>
            {/each}
          </span>
          <span class="board-stat-streak" class:streak-cold={currentStreak === 0}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C12 2 7 8 7 13a5 5 0 0010 0c0-5-5-11-5-11z" fill="#ff6b1a" opacity="0.9"/>
              <path d="M12 7C12 7 9 11 9 13.5a3 3 0 006 0C15 11 12 7 12 7z" fill="#f5c542" opacity="0.85"/>
            </svg>
            {currentStreak}
          </span>
        </div>
      {/if}

      <!-- ── PLAYING ─────────────────────────────────────────────── -->
      {#if phase === 'playing'}
        <div class="question-section">
          {#if isFlashing === 'error'}
            <div class="result-card wrong">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Not the move
              </div>
              <p class="result-detail">Try again — the piece you need is highlighted.</p>
            </div>
          {:else if isFlashing === 'success'}
            <div class="result-card correct">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                Held!
              </div>
            </div>
          {:else}
            <p class="question-heading">Find the move that holds.</p>
            <p class="survive-blurb">One precise defence keeps you alive.</p>
          {/if}
        </div>
        <button class="btn-end" on:click={() => endGame(true)}>End run</button>

      <!-- ── RESULTS ─────────────────────────────────────────────── -->
      {:else if phase === 'results'}
        <div class="result-section">
          <div class="result-card" class:correct={score >= 8} class:wrong={score < 8}>
            <div class="result-title">{getResultTitle()}</div>
            <p class="result-detail">You held <strong>{score}</strong> position{score === 1 ? '' : 's'}.</p>
            {#if isNewBest && score > 0}
              <p class="survive-newbest">★ New best run!</p>
            {/if}
          </div>

          <div class="survive-stat-grid">
            <div class="survive-stat"><span class="ss-val">{accuracy}%</span><span class="ss-label">Accuracy</span></div>
            <div class="survive-stat"><span class="ss-val">{bestStreak}</span><span class="ss-label">Best streak</span></div>
            <div class="survive-stat"><span class="ss-val">{personalBest ?? score}</span><span class="ss-label">Best run</span></div>
          </div>

          <button class="btn-next" on:click={startGame}>
            Play again
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          {#if drillHistory.length > 0}
            <button class="btn-retry" on:click={enterReview}>Review run ({drillHistory.length})</button>
          {/if}
        </div>

      <!-- ── REVIEW ──────────────────────────────────────────────── -->
      {:else if phase === 'review'}
        {@const record = drillHistory[reviewDrillIndex]}
        {#if record}
          <div class="result-section">
            <div class="review-nav">
              <button class="seq-btn" aria-label="Previous position" disabled={reviewDrillIndex === 0} on:click={() => loadReviewDrill(reviewDrillIndex - 1)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <span class="review-count">Position {reviewDrillIndex + 1} / {drillHistory.length}</span>
              <button class="seq-btn" aria-label="Next position" disabled={reviewDrillIndex === drillHistory.length - 1} on:click={() => loadReviewDrill(reviewDrillIndex + 1)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>

            <div class="result-card" class:correct={record.solved} class:wrong={!record.solved}>
              <div class="result-title">
                {#if record.solved}
                  <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                  Held
                {:else}
                  <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  Cracked
                {/if}
              </div>
              <p class="result-detail">{record.orientation === 'white' ? 'White' : 'Black'} to move</p>
            </div>

            <div class="seq-nav">
              <button class="seq-btn" aria-label="Step back" disabled={reviewStepIndex < 0} on:click={reviewStepBackward}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <span class="seq-label">{reviewStepIndex === -1 ? 'Start' : `Move ${reviewStepIndex + 1} / ${record.drill.steps.length}`}</span>
              <button class="seq-btn" aria-label="Step forward" disabled={reviewStepIndex >= record.drill.steps.length - 1} on:click={reviewStepForward}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>

            <button class="btn-retry" on:click={() => { phase = 'results'; }}>← Back to results</button>
          </div>
        {/if}
      {/if}

      <!-- Stats footer -->
      {#if phase === 'playing' || phase === 'results'}
        <div class="stats-footer">
          <span class="stats-score">Survived {score}</span>
          {#if totalAttempts > 0}
            <span class="stats-pct">({accuracy}%)</span>
          {/if}
          <span class="stats-progress">Best {personalBest ?? '—'}</span>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .page-container {
    min-height: 100vh;
    background: #0a0a09;
    display: flex;
    flex-direction: column;
  }
  .arena-grid {
    margin: auto;
    display: grid;
    grid-template-columns: auto 380px;
    background: #262421;
    border-radius: 4px;
    overflow: hidden;
  }

  /* ── Board column ────────────────────────────────────────────────── */
  .arena-board-container {
    background: #161512;
    width: 85vh;
    height: 85vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 24px;
  }
  .board-wrapper {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
    height: 100%;
  }
  .board-square {
    height: 100%;
    aspect-ratio: 1 / 1;
    position: relative;
  }

  /* ── Panel column ────────────────────────────────────────────────── */
  .arena-panel {
    background: #161512;
    display: flex;
    flex-direction: column;
    padding: 20px;
    gap: 14px;
    overflow-y: auto;
    height: 85vh;
  }

  .panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid #1e1e1c;
  }
  .header-label {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #ef4444;
  }

  .turn-indicator {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    font-weight: 600;
    color: #666;
  }
  .turn-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1.5px solid #444;
    flex-shrink: 0;
  }
  .turn-dot.turn-white { background: #f0ede8; border-color: #888; }
  .turn-dot.turn-black { background: #1a1a18; border-color: #555; }

  /* ── Stats row (lives + streak) ──────────────────────────────────── */
  .board-stats {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 18px;
    padding: 4px 0;
  }
  .board-stat-lives {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .board-stat-lives svg { filter: drop-shadow(0 0 5px rgba(239, 68, 68, 0.4)); }
  .board-stat-lives.lives-shake { animation: livesShake 0.45s ease; }
  @keyframes livesShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-5px); }
    40% { transform: translateX(5px); }
    60% { transform: translateX(-3px); }
    80% { transform: translateX(3px); }
  }
  .board-stat-streak {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 1.2rem;
    font-weight: 900;
    color: #ff6b1a;
    text-shadow: 0 0 12px rgba(255, 107, 26, 0.6);
    letter-spacing: -0.3px;
  }
  .board-stat-streak.streak-cold {
    opacity: 0.45;
    color: #888;
    text-shadow: none;
  }

  /* ── Question / lobby / playing section ──────────────────────────── */
  .question-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: 1;
  }
  .question-heading {
    font-size: 1.3rem;
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.5px;
  }
  .survive-blurb {
    font-size: 0.85rem;
    color: #888;
    line-height: 1.5;
    margin: 0;
  }
  /* ── Result section ──────────────────────────────────────────────── */
  .result-section {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: 1;
  }
  .result-card {
    padding: 16px;
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    background: #181816;
    border: 1px solid #2a2a28;
  }
  .result-card.correct {
    background: rgba(68, 204, 68, 0.06);
    border: 1px solid rgba(68, 204, 68, 0.2);
  }
  .result-card.wrong {
    background: rgba(239, 68, 68, 0.06);
    border: 1px solid rgba(239, 68, 68, 0.2);
  }
  .result-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 1.05rem;
    font-weight: 800;
    color: #fff;
  }
  .result-card.correct .result-title { color: #44cc44; }
  .result-card.wrong .result-title { color: #ef4444; }
  .result-detail {
    font-size: 0.82rem;
    color: #ccc;
    margin: 0;
  }
  .result-detail strong { color: #fff; }
  .survive-newbest {
    margin: 0;
    font-size: 0.78rem;
    font-weight: 800;
    color: #f5c542;
    letter-spacing: 0.03em;
  }

  /* ── Results stat grid ───────────────────────────────────────────── */
  .survive-stat-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .survive-stat {
    background: #181816;
    border: 1px solid #2a2a28;
    border-radius: 10px;
    padding: 12px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .ss-val { font-size: 1.3rem; font-weight: 900; color: #fff; line-height: 1; }
  .ss-label { font-size: 0.6rem; font-weight: 700; color: #666; letter-spacing: 0.05em; text-transform: uppercase; }

  /* ── Buttons ─────────────────────────────────────────────────────── */
  .btn-next {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 18px;
    background: #44cc44;
    color: #000;
    border: none;
    border-radius: 10px;
    font-size: 0.95rem;
    font-weight: 800;
    cursor: pointer;
    transition: background 0.15s, transform 0.15s;
    box-shadow: 0 2px 12px rgba(68, 204, 68, 0.25);
  }
  .btn-next:hover { background: #55dd55; transform: translateY(-1px); }

  .btn-retry {
    padding: 10px 18px;
    background: #1a1a1a;
    border: 1px solid #2a2a2a;
    border-radius: 8px;
    color: #ccc;
    font-weight: 600;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  .btn-retry:hover { background: #222; color: #fff; }

  .btn-end {
    padding: 10px 18px;
    background: transparent;
    border: 1px solid #2e2c28;
    border-radius: 8px;
    color: #777;
    font-weight: 700;
    font-size: 0.82rem;
    cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background 0.15s;
  }
  .btn-end:hover { border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.07); }

  /* ── Review nav ──────────────────────────────────────────────────── */
  .review-nav, .seq-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: #181816;
    border: 1px solid #2a2a28;
    border-radius: 10px;
    padding: 8px 10px;
  }
  .review-count, .seq-label {
    font-size: 0.78rem;
    font-weight: 700;
    color: #999;
    text-align: center;
    flex: 1;
  }
  .seq-btn {
    background: #252320;
    border: 1px solid #333;
    color: #aaa;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.15s;
    flex-shrink: 0;
  }
  .seq-btn:hover:not(:disabled) { border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.1); }
  .seq-btn:disabled { opacity: 0.3; cursor: default; }

  /* ── Stats footer ────────────────────────────────────────────────── */
  .stats-footer {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.75rem;
    color: #444;
    padding-top: 12px;
    border-top: 1px solid #1e1e1e;
  }
  .stats-score { color: #555; font-weight: 600; }
  .stats-pct { color: #444; }
  .stats-progress { margin-left: auto; color: #3a3a3a; }

  /* ── Responsive: stack panel under board ─────────────────────────── */
  @media (max-width: 900px) {
    .page-container { align-items: flex-start; }
    .arena-grid {
      grid-template-columns: 1fr;
      grid-template-rows: auto auto;
      width: 100%;
      max-width: 480px;
    }
    .arena-board-container {
      width: 100%;
      height: auto;
      aspect-ratio: 1 / 1;
      padding: 10px;
    }
    .arena-panel {
      height: auto;
      max-height: none;
    }
  }
</style>
