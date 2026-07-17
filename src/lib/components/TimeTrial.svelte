<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { get } from 'svelte/store';
  import { pieceSet, boardTheme, userName, avatarPiece, addRatingGain, recordDrillFail } from '$lib/stores/progress';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import type { Drill } from '$lib/types';

  export let drills: Drill[];
  export let courseId: string;
  export let levelId: string;
  export let initialTime: number = 120;
  export let backHref: string | undefined = undefined;
  // Lobby branding — overridable so the same engine can power Countdown, Survive, etc.
  export let title: string = 'Countdown';
  export let subtitle: string = 'Solve as many puzzles as you can before time runs out.';
  $: resolvedBackHref = backHref ?? `/train/${courseId}`;

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;

  type Phase = 'lobby' | 'countdown' | 'playing' | 'results' | 'review';
  let phase: Phase = 'lobby';

  const PENALTY = 3;
  let selectedTime = initialTime;
  let sessionToken: string | null = null;

  let timeLeft = selectedTime;
  let timer: ReturnType<typeof setInterval> | undefined;

  let score = 0;
  let totalAttempts = 0;
  let correctMoves = 0;
  let bestStreak = 0;
  let currentStreak = 0;
  let totalSolveTime = 0;
  let puzzleStartTime = 0;
  let endedManually = false;
  let paused = false;
  let pausePendingOpponent = false;

  let currentDrill: Drill | null = null;
  let drillMoveIndex = 0;
  let opponentTimer: ReturnType<typeof setTimeout> | undefined;
  let isFlashing: 'success' | 'error' | null = null;

  let scoreBounce = false;
  let panelFlash: 'success' | 'error' | null = null;

  let recentResults: Array<'correct' | 'wrong'> = [];
  let showScorePopup = false;

  let playerColor: 'white' | 'black' = 'white';
  let moveEffect: { dest: string; orientation: 'white' | 'black'; id: number } | null = null;
  let hasWrongedCurrentPuzzle = false;
  let hintSquare: string | null = null;
  let showPenaltyPopup = false;
  let penaltySource: 'move' | 'hint' = 'move';

  let countdownValue: number | null = null;
  let personalBest: number | null = null;
  let isNewBest = false;

  // Drill review tracking
  type HintDetail = { moveIndex: number; from: string; to: string };
  type DrillAttemptRecord = { drill: Drill; solved: boolean; wrongMoves: number; hints: number; hintDetails: HintDetail[]; orientation: 'white' | 'black' };
  let drillHistory: DrillAttemptRecord[] = [];
  let currentDrillWrongMoves = 0;
  let currentDrillSolved = false;
  let currentDrillHints = 0;
  let currentDrillHintDetails: HintDetail[] = [];
  let reviewDrillIndex = 0;
  let reviewStepIndex = -1; // -1 = starting position, 0..n-1 = after that step

  const bestKey = () => `countdown-best-${courseId}-${levelId}-${selectedTime}`;

  function loadPersonalBest() {
    if (typeof window === 'undefined') return;
    const val = localStorage.getItem(bestKey());
    personalBest = val ? parseInt(val) : null;
  }

  function savePersonalBest(s: number) {
    if (typeof window === 'undefined') return;
    if (personalBest === null || s > personalBest) {
      localStorage.setItem(bestKey(), String(s));
      personalBest = s;
      isNewBest = true;
      // A new Countdown best can cross XP thresholds / unlock speed achievements.
      void syncXpAndCelebrate();
    }
  }

  function playTick() {
    if (typeof window === 'undefined') return;
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  function shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let drillQueue: Drill[] = [];

  async function beginCountdown() {
    unlockAudio();
    loadPersonalBest();
    sessionToken = null;
    phase = 'countdown';
    // Fetch session token while the 3-second countdown plays.
    // Guests (no auth) get a 401 and silently skip leaderboard submission.
    import('$lib/authedFetch').then(({ authedFetch }) =>
      authedFetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId, timeLimit: selectedTime }),
      })
    )
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.token) sessionToken = d.token; })
      .catch(() => { /* session fetch failed; submitScore will silently no-op */ });
    countdownValue = 3;
    const tick3 = setTimeout(() => { countdownValue = 2; }, 1000);
    const tick2 = setTimeout(() => { countdownValue = 1; }, 2000);
    const tick1 = setTimeout(() => { countdownValue = null; startGame(); }, 3000);
    // store to cancel if needed
    (_countdownTimeouts = [tick3, tick2, tick1]);
  }

  let _countdownTimeouts: ReturnType<typeof setTimeout>[] = [];

  function clearCountdownTimeouts() {
    _countdownTimeouts.forEach(clearTimeout);
    _countdownTimeouts = [];
  }

  function startGame() {
    phase = 'playing';
    timeLeft = selectedTime;
    score = 0;
    totalAttempts = 0;
    correctMoves = 0;
    bestStreak = 0;
    currentStreak = 0;
    totalSolveTime = 0;
    recentResults = [];
    endedManually = false;
    isNewBest = false;
    drillHistory = [];
    currentDrillWrongMoves = 0;
    currentDrillSolved = false;
    currentDrillHints = 0;
    drillQueue = shuffle(drills);
    startTimer();
    loadNextPuzzle();
  }

  function startTimer() {
    timer = setInterval(() => {
      timeLeft = Math.max(0, timeLeft - 1);
      if (timeLeft <= 10 && timeLeft > 0) playTick();
      if (timeLeft <= 0) endGame(false);
    }, 1000);
  }

  function clearTimer() {
    if (timer) clearInterval(timer);
    timer = undefined;
  }

  function clearOpponentTimer() {
    if (opponentTimer) clearTimeout(opponentTimer);
    opponentTimer = undefined;
  }

  function loadNextPuzzle() {
    clearOpponentTimer();

    // Record the drill we're leaving (if any)
    if (currentDrill !== null) {
      drillHistory = [...drillHistory, { drill: currentDrill, solved: currentDrillSolved, wrongMoves: currentDrillWrongMoves, hints: currentDrillHints, hintDetails: currentDrillHintDetails, orientation: playerColor }];
    }
    currentDrillWrongMoves = 0;
    currentDrillSolved = false;
    currentDrillHints = 0;
    currentDrillHintDetails = [];

    if (drillQueue.length === 0) drillQueue = shuffle(drills);

    currentDrill = drillQueue.pop()!;
    drillMoveIndex = 0;
    puzzleStartTime = Date.now();
    hasWrongedCurrentPuzzle = false;
    hintSquare = null;
    engine.clearShapes();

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
      playSound('fail');
      timeLeft = Math.max(0, timeLeft - PENALTY);
      currentStreak = 0;
      currentDrillWrongMoves++;

      if (currentDrill) recordDrillFail(currentDrill.id);
      hasWrongedCurrentPuzzle = true;
      panelFlash = 'error';
      penaltySource = 'move';
      showPenaltyPopup = true;
      setTimeout(() => { panelFlash = null; showPenaltyPopup = false; }, 900);

      if (timeLeft <= 0) { endGame(false); return; }
      return;
    }

    correctMoves++;
    playSound(capture ? 'capture' : 'move');

    moveEffect = { dest, orientation: playerColor, id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);

    currentStreak++;
    if (currentStreak > bestStreak) bestStreak = currentStreak;

    // Streak milestone bonus: every 3 consecutive correct moves → +3s
    if (currentStreak > 0 && currentStreak % 3 === 0) {
      timeLeft = Math.min(timeLeft + 3, selectedTime);
    }

    drillMoveIndex++;

    const isComplete = drillMoveIndex >= currentDrill.steps.length;

    if (isComplete) {
      currentDrillSolved = true;
      score++;
      totalSolveTime += (Date.now() - puzzleStartTime) / 1000;

      recentResults = [...recentResults.slice(-9), 'correct'];
      isFlashing = 'success';
      scoreBounce = true;
      panelFlash = 'success';
      showScorePopup = true;
      setTimeout(() => { isFlashing = null; scoreBounce = false; panelFlash = null; showScorePopup = false; }, 500);
      setTimeout(() => loadNextPuzzle(), 500);
    } else {
      engine.disableUserMoves();
      playOpponent();
    }
  }

  function showHint() {
    if (!currentDrill) return;
    const step = currentDrill.steps[drillMoveIndex];
    if (!step) return;
    const resolved = engine.resolveStepMove(step);
    if (!resolved) return;
    currentStreak = 0;
    currentDrillHints++;
    currentDrillHintDetails = [...currentDrillHintDetails, { moveIndex: drillMoveIndex, from: resolved.from, to: resolved.to }];
    // Hints cost time too
    timeLeft = Math.max(0, timeLeft - PENALTY);
    penaltySource = 'hint';
    showPenaltyPopup = true;
    setTimeout(() => { showPenaltyPopup = false; }, 900);
    engine.drawArrow(resolved.from, resolved.to);
    hintSquare = resolved.from;
    setTimeout(() => { engine.clearShapes(); hintSquare = null; }, 2000);
    if (timeLeft <= 0) endGame(false);
  }

  function skipDrill() {
    if (phase !== 'playing' || !currentDrill) return;
    currentStreak = 0;
    loadNextPuzzle();
  }

  function endGame(manual: boolean) {
    clearTimer();
    clearOpponentTimer();
    engine.lockBoard();
    endedManually = manual;
    savePersonalBest(score);
    // Record the current drill (not yet recorded by loadNextPuzzle)
    if (currentDrill !== null) {
      drillHistory = [...drillHistory, { drill: currentDrill, solved: currentDrillSolved, wrongMoves: currentDrillWrongMoves, hints: currentDrillHints, hintDetails: currentDrillHintDetails, orientation: playerColor }];
    }
    phase = 'results';
    if (score > 0) submitScore(score);
  }

  async function submitScore(s: number) {
    // Local rating bump happens regardless of leaderboard submission so that
    // offline play and guest sessions still feel rewarding.
    addRatingGain(Math.min(60, Math.round(s * 1.5)));
    if (!sessionToken) return;
    try {
      const acc = totalAttempts > 0 ? Math.round((correctMoves / totalAttempts) * 100) : null;
      const avgTimeSecs = s > 0 ? Math.round((totalSolveTime / s) * 100) / 100 : null;
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: get(userName),
          avatarPiece: get(avatarPiece),
          courseId,
          timeLimit: selectedTime,
          score: s,
          accuracy: acc,
          avgTimeSecs,
          sessionToken,
        }),
      });
    } catch {
      // fail silently — leaderboard submission should never break the game
    }
  }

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
    engine.syncBoard();
    engine.disableUserMoves();
  }

  function applyReviewHintArrow(record: DrillAttemptRecord, stepIndex: number) {
    const hint = record.hintDetails?.find(h => h.moveIndex === stepIndex);
    if (hint) {
      engine.setAutoArrows([{ orig: hint.from, dest: hint.to, brush: 'y' }]);
    } else {
      engine.setAutoArrows([]);
    }
  }

  function reviewStepForward() {
    const record = drillHistory[reviewDrillIndex];
    if (reviewStepIndex >= record.drill.steps.length - 1) return;
    reviewStepIndex++;
    engine.playStep(record.drill.steps[reviewStepIndex]);
    applyReviewHintArrow(record, reviewStepIndex);
    playSound('move');
  }

  function reviewStepBackward() {
    if (reviewStepIndex < 0) return;
    reviewStepIndex--;
    const record = drillHistory[reviewDrillIndex];
    engine.loadFen(record.drill.fen);
    engine.clearShapes();
    engine.syncBoard();
    for (let i = 0; i <= reviewStepIndex; i++) {
      engine.playStep(record.drill.steps[i]);
    }
    applyReviewHintArrow(record, reviewStepIndex);
    engine.disableUserMoves();
  }

  function togglePause() {
    if (phase !== 'playing') return;
    if (!paused) {
      paused = true;
      clearTimer();
      if (opponentTimer !== undefined) {
        clearOpponentTimer();
        pausePendingOpponent = true;
      }
    } else {
      paused = false;
      startTimer();
      if (pausePendingOpponent) {
        pausePendingOpponent = false;
        playOpponent();
      }
    }
  }

  function getResultTitle(): string {
    if (endedManually) return 'Session Ended';
    if (score >= 15) return 'Unstoppable!';
    if (score >= 10) return 'Beast Mode!';
    if (score >= 7) return 'Solid Run!';
    if (score >= 5) return 'Getting There!';
    if (score >= 3) return 'Keep Pushing!';
    return "Time's Up!";
  }

  $: accuracy = totalAttempts > 0 ? Math.round((correctMoves / totalAttempts) * 100) : 0;
  $: avgTime = score > 0 ? (totalSolveTime / score).toFixed(1) : '—';
  $: timerColor = timeLeft <= 20 ? '#ef4444' : timeLeft <= 40 ? '#f97316' : '#44cc44';
  $: timerPct = (timeLeft / selectedTime) * 100;
  $: accuracyColor = totalAttempts < 5 ? '#fff' : accuracy >= 80 ? '#44cc44' : accuracy >= 60 ? '#f97316' : '#ef4444';
  $: timerCritical = timeLeft <= 15;
  $: timerUrgent = timeLeft <= 30;

  let _keydownHandler: ((e: KeyboardEvent) => void) | null = null;

  onMount(async () => {
    await tick();
    if (boardEl) {
      engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
    }
    _keydownHandler = (e: KeyboardEvent) => {
      if (phase === 'playing' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) togglePause();
    };
    window.addEventListener('keydown', _keydownHandler);
  });

  onDestroy(() => {
    clearTimer();
    clearOpponentTimer();
    clearCountdownTimeouts();
    engine.destroy();
    if (_keydownHandler) window.removeEventListener('keydown', _keydownHandler);
  });
</script>

<div class="countdown-container">

  <div class="playing-layout" class:hidden={phase !== 'playing' && phase !== 'review'} class:review-mode={phase === 'review'} class:panel-success={panelFlash === 'success'} class:panel-error={panelFlash === 'error'}>

    <div class="stats-panel" class:review-list-panel={phase === 'review'}>
      {#if phase === 'review'}
        <div class="review-panel-header">DRILL REVIEW</div>
        <div class="review-drill-list">
          {#each drillHistory as record, i}
            <button
              class="review-drill-item"
              class:active={reviewDrillIndex === i}
              on:click={() => loadReviewDrill(i)}
            >
              <span class="rdl-badge" class:rdl-solved={record.solved} class:rdl-failed={!record.solved}>
                {record.solved ? '✓' : '✗'}
              </span>
              <span class="rdl-name">{record.drill.name}</span>
            </button>
          {/each}
        </div>
      {:else}
        <a href={resolvedBackHref} class="brand-link">
          <div class="brand-logo-frame">
            <img src="/logo1.png" alt="Logo" class="brand-logo" />
          </div>
          <span class="brand-text"><span class="silver">Convert</span><span class="green">Chess</span></span>
        </a>

        <div class="divider"></div>

        <div class="stat-block">
          <div class="stat-label">PERSONAL BEST</div>
          <div class="stat-value pb-val">{personalBest ?? '—'}</div>
        </div>

        <div class="stat-block">
          <div class="stat-label">SOLVED</div>
          <div class="stat-value">{score}</div>
        </div>

        <div class="stat-block">
          <div class="stat-label">STREAK</div>
          <div class="stat-value">{currentStreak}</div>
        </div>
      {/if}
    </div>

    <div class="board-area">
      <div class="hud-row" class:hidden={phase === 'review'}>
        <div class="hud-stat" class:bounce={scoreBounce}>
          <span class="hud-label">SCORE</span>
          <span class="hud-value green">{score}</span>
        </div>

        <div class="timer-center" class:critical={timerCritical} class:urgent={timerUrgent}>
          <div class="timer-number" style="color: {timerColor};">{timeLeft}</div>
          <div class="timer-unit">SEC</div>
          {#if showPenaltyPopup}
            <div class="penalty-popup">−3s {penaltySource === 'hint' ? '(hint)' : ''}</div>
          {/if}
        </div>

        <div class="hud-stat">
          <span class="hud-label">STREAK</span>
          <span class="hud-value">{currentStreak}{#if currentStreak >= 3}<svg class="icon-flame" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.5C8 4.5 11 6 9.5 9.5C8.8 11.3 7 12 6.2 10.5C5.4 9 6.5 7 4.5 5.5C4.5 8 3 9.5 3 11C3 13.2 5.3 14.5 8 14.5C10.7 14.5 13 13 13 11C13 7.5 9 5.5 8 1.5Z" fill="#f97316"/></svg>{/if}</span>
        </div>
      </div>

      <div class="timer-bar-wrap" class:bar-critical={timerCritical} class:hidden={phase === 'review'}>
        <div class="timer-bar" style="width: {timerPct}%; background: {timerColor};"></div>
      </div>

      <div class="board-wrap">
        <div
          class="board-square"
          class:flash-success={isFlashing === 'success'}
          class:flash-error={panelFlash === 'error'}
          class:board-white={playerColor === 'white'}
          class:board-black={playerColor === 'black'}
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <div bind:this={boardEl} class="board-el"></div>

          {#if moveEffect}
            {@const file = moveEffect.dest.charCodeAt(0) - 97}
            {@const rank = 8 - parseInt(moveEffect.dest[1])}
            {@const x = moveEffect.orientation === 'white' ? file : 7 - file}
            {@const y = moveEffect.orientation === 'white' ? rank : 7 - rank}
            <div class="effect-container" style="left: {x * 12.5}%; top: {y * 12.5}%;">
              <div class="ring-pulse success"></div>
            </div>
          {/if}

          {#if hintSquare}
            {@const file = hintSquare.charCodeAt(0) - 97}
            {@const rank = 8 - parseInt(hintSquare[1])}
            {@const x = playerColor === 'white' ? file : 7 - file}
            {@const y = playerColor === 'white' ? rank : 7 - rank}
            <div class="effect-container" style="left: {x * 12.5}%; top: {y * 12.5}%;">
              <div class="ring-pulse hint"></div>
            </div>
          {/if}

          {#if showScorePopup}
            <div class="score-popup">+1</div>
          {/if}
        </div>
      </div>

      <div class="below-board-row" class:hidden={phase === 'review'}>
        <div class="recent-results">
          {#each recentResults.filter(r => r === 'correct') as result, i}
            <div
              class="result-dot dot-correct"
              class:dot-latest={i === recentResults.filter(r => r === 'correct').length - 1}
            ></div>
          {/each}
        </div>

      </div>
    </div>

    <div class="info-panel">
      {#if phase === 'review'}
        {@const record = drillHistory[reviewDrillIndex]}
        {#if record}
          <div class="review-drill-info">
            <div class="rdi-result" class:rdi-solved={record.solved} class:rdi-failed={!record.solved}>
              {record.solved ? '✓ Solved' : '✗ Failed'}
            </div>
            <div class="rdi-name">{record.drill.name}</div>
            <div class="rdi-orientation">
              <span class="rdi-color-dot" class:dot-white={record.orientation === 'white'} class:dot-black={record.orientation === 'black'}></span>
              Playing as {record.orientation}
            </div>
            <div class="rdi-stats-row">
              {#if record.wrongMoves > 0}
                <span class="rdi-mistakes">✗ {record.wrongMoves} mistake{record.wrongMoves === 1 ? '' : 's'}</span>
              {/if}
              {#if record.hints > 0}
                <span class="rdi-hints">
                  <svg class="icon-bulb" width="11" height="11" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="5.5" r="3.5" stroke="#f59e0b" stroke-width="1.5"/><path d="M5.5 10.5H8.5M6 12H8" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round"/></svg>
                  {record.hints} hint{record.hints === 1 ? '' : 's'} used
                </span>
              {/if}
              {#if record.wrongMoves === 0 && record.hints === 0}
                <span class="rdi-clean">✦ Clean</span>
              {/if}
            </div>
          </div>

          <div class="solution-step-nav">
            <button class="step-arrow-btn" aria-label="Previous step" disabled={reviewStepIndex < 0} on:click={reviewStepBackward}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8L10 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <span class="step-counter">
              {reviewStepIndex === -1 ? 'Start' : `${reviewStepIndex + 1} / ${record.drill.steps.length}`}
            </span>
            <button class="step-arrow-btn" aria-label="Next step" disabled={reviewStepIndex >= record.drill.steps.length - 1} on:click={reviewStepForward}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 3L11 8L6 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>

          <div class="review-nav">
            <button class="rev-nav-btn" disabled={reviewDrillIndex === 0} on:click={() => loadReviewDrill(reviewDrillIndex - 1)}>← Prev</button>
            <span class="rev-nav-count">{reviewDrillIndex + 1} / {drillHistory.length}</span>
            <button class="rev-nav-btn" disabled={reviewDrillIndex === drillHistory.length - 1} on:click={() => loadReviewDrill(reviewDrillIndex + 1)}>Next →</button>
          </div>
        {/if}

        <button class="give-up-btn" style="margin-top: auto;" on:click={() => { phase = 'results'; }}>
          ← Back to Results
        </button>
      {:else}
        <div class="panel-action-row">
          {#if hasWrongedCurrentPuzzle}
            <button class="hint-btn hint-btn-panel" on:click={showHint} title="Show which piece to move (costs −3s)">
              <svg class="icon-hint" width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="5.5" r="3.5" stroke="#f97316" stroke-width="1.5"/><path d="M5.5 10.5H8.5M6 12H8" stroke="#f97316" stroke-width="1.5" stroke-linecap="round"/></svg> Hint <span class="hint-cost">−3s</span>
            </button>
          {/if}
          <button class="skip-btn" on:click={skipDrill} title="Skip this puzzle (no penalty)">
            Skip →
          </button>
          <button class="give-up-btn" on:click={() => endGame(true)}>
            End Early
          </button>
        </div>
      {/if}
    </div>

  {#if paused}
    <div class="pause-overlay">
      <div class="pause-inner">
        <div class="pause-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
        </div>
        <h2 class="pause-title">Paused</h2>
        <p class="pause-sub">Press P or Esc to resume</p>
        <button class="pause-resume-btn" on:click={togglePause}>Resume →</button>
      </div>
    </div>
  {/if}
  </div>

  {#if phase === 'lobby'}
    <div class="overlay">
      <div class="lobby-inner">
        <div class="lobby-icon">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="28" stroke="#44cc44" stroke-width="3" fill="rgba(68,204,68,0.06)" style="filter:drop-shadow(0 0 12px #44cc44)"/>
            <line x1="32" y1="10" x2="32" y2="20" stroke="#44cc44" stroke-width="3" stroke-linecap="round"/>
            <line x1="32" y1="44" x2="32" y2="54" stroke="#44cc44" stroke-width="3" stroke-linecap="round"/>
            <line x1="10" y1="32" x2="20" y2="32" stroke="#44cc44" stroke-width="3" stroke-linecap="round"/>
            <line x1="44" y1="32" x2="54" y2="32" stroke="#44cc44" stroke-width="3" stroke-linecap="round"/>
            <line x1="32" y1="32" x2="44" y2="24" stroke="#44cc44" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="32" y1="32" x2="32" y2="20" stroke="#44cc44" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
          </svg>
        </div>
        <h1>{title}</h1>
        <p class="lobby-subtitle">{subtitle}</p>

<div class="lobby-rules">
          <div class="rule">
            <span class="rule-icon"><svg class="icon-check" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 10L8.5 14.5L16 6" stroke="#44cc44" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            <span>Solve a puzzle → next loads instantly</span>
          </div>
          <div class="rule">
            <span class="rule-icon"><svg class="icon-x" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 5L15 15M15 5L5 15" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/></svg></span>
            <span>Wrong move → <strong>−3 seconds</strong>, hint → <strong>−3 seconds</strong>, skip → <strong>free</strong></span>
          </div>
          <div class="rule">
            <span class="rule-icon"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2C10 6 13.5 7.5 12 11.5C11.2 13.5 9 14.5 8 13C7 11.5 8.2 9.5 6 8C6 10.5 4 12 4 13.5C4 16 6.8 18 10 18C13.2 18 16 16 16 13.5C16 9.5 11 7.5 10 2Z" fill="#f97316" style="filter:drop-shadow(0 0 5px #f97316)"/></svg></span>
            <span>3-streak → <strong>+3 seconds</strong> bonus</span>
          </div>
        </div>

        {#if personalBest !== null}
          <div class="pb-banner">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><polygon points="8,1 9.8,5.8 15,5.8 10.9,8.9 12.5,13.8 8,10.7 3.5,13.8 5.1,8.9 1,5.8 6.2,5.8" fill="#44cc44" opacity="0.9"/></svg>
            Your best: <strong>{personalBest} puzzles</strong>
          </div>
        {/if}

        <button class="start-btn" on:click={beginCountdown}>
          Start Countdown →
        </button>

        <a href={resolvedBackHref} class="back-link">← Back to course</a>
      </div>
    </div>
  {/if}

  {#if phase === 'countdown'}
    <div class="overlay">
      <div class="countdown-splash">
        {#if countdownValue !== null}
          {#key countdownValue}
            <div class="countdown-number">{countdownValue}</div>
          {/key}
        {:else}
          <div class="countdown-go">GO!</div>
        {/if}
      </div>
    </div>
  {/if}

  {#if phase === 'results'}
    <div class="overlay">
      <div class="results-inner">
        <div class="results-icon">
          {#if score >= 10}
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none"><path d="M20 10H44V32C44 40 38 46 32 46C26 46 20 40 20 32Z" stroke="#44cc44" stroke-width="2" fill="rgba(68,204,68,0.1)"/><path d="M20 18H13C13 18 11 28 20 30" stroke="#44cc44" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M44 18H51C51 18 53 28 44 30" stroke="#44cc44" stroke-width="2" stroke-linecap="round" fill="none"/><line x1="32" y1="46" x2="32" y2="52" stroke="#44cc44" stroke-width="2"/><line x1="23" y1="56" x2="41" y2="56" stroke="#44cc44" stroke-width="2.5" stroke-linecap="round"/></svg>
          {:else if score >= 5}
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none"><path d="M32 8L36.9 23.5H53L40.1 32.9L44.9 48.5L32 39L19.1 48.5L23.9 32.9L11 23.5H27.1Z" stroke="#44cc44" stroke-width="2" fill="rgba(68,204,68,0.1)" stroke-linejoin="round"/></svg>
          {:else}
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="24" stroke="#ef4444" stroke-width="2"/><circle cx="32" cy="32" r="16" stroke="#ef4444" stroke-width="2" opacity="0.6"/><circle cx="32" cy="32" r="8" stroke="#ef4444" stroke-width="2" opacity="0.3"/><circle cx="32" cy="32" r="2.5" fill="#ef4444"/></svg>
          {/if}
        </div>
        <h1>{getResultTitle()}</h1>

        {#if isNewBest && score > 0}
          <div class="new-best-badge">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><polygon points="8,1 9.8,5.8 15,5.8 10.9,8.9 12.5,13.8 8,10.7 3.5,13.8 5.1,8.9 1,5.8 6.2,5.8" fill="#44cc44"/></svg>
            New Personal Best!
          </div>
        {/if}

        <div class="results-grid">
          <div class="result-card primary">
            <div class="rc-label">SCORE</div>
            <div class="rc-value">{score}</div>
            <div class="rc-sub">puzzles solved</div>
          </div>
          <div class="result-card">
            <div class="rc-label">ACCURACY</div>
            <div class="rc-value" style="color: {accuracyColor}">{accuracy}%</div>
            <div class="rc-sub">{correctMoves} / {totalAttempts} moves correct</div>
          </div>
          <div class="result-card">
            <div class="rc-label">BEST STREAK</div>
            <div class="rc-value">{bestStreak} <svg class="icon-flame" width="24" height="24" viewBox="0 0 16 16" fill="none"><path d="M8 1.5C8 4.5 11 6 9.5 9.5C8.8 11.3 7 12 6.2 10.5C5.4 9 6.5 7 4.5 5.5C4.5 8 3 9.5 3 11C3 13.2 5.3 14.5 8 14.5C10.7 14.5 13 13 13 11C13 7.5 9 5.5 8 1.5Z" fill="#f97316"/></svg></div>
            <div class="rc-sub">in a row</div>
          </div>
          <div class="result-card">
            <div class="rc-label">AVG TIME</div>
            <div class="rc-value">{avgTime}s</div>
            <div class="rc-sub">per puzzle</div>
          </div>
        </div>

        <div class="results-actions">
          <button class="start-btn" on:click={beginCountdown}>Play Again →</button>
          {#if drillHistory.length > 0}
            <button class="review-btn" on:click={enterReview}>Review Drills ({drillHistory.length})</button>
          {/if}
          <a href={resolvedBackHref} class="back-link">← Back to course</a>
        </div>
      </div>
    </div>
  {/if}

</div>

<style>
  .countdown-container {
    min-height: 100vh;
    background: #0a0a09;
    color: white;
    font-family: 'Inter', sans-serif;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .overlay {
    position: fixed;
    inset: 0;
    background: #0f0f0f;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }

  /* ── Lobby ────────────────────────────────────────────────────────── */
  .lobby-inner {
    text-align: center;
    max-width: 500px;
    padding: 40px 24px;
  }

  .lobby-icon { font-size: 4rem; margin-bottom: 16px; }

  .lobby-inner h1 {
    font-size: 3.5rem;
    font-weight: 900;
    letter-spacing: -2px;
    margin: 0 0 10px;
  }

  .lobby-subtitle { color: #888; font-size: 1rem; margin-bottom: 28px; }



  .lobby-rules {
    background: #1a1a1a;
    border: 1px solid #333;
    border-radius: 16px;
    padding: 24px;
    margin-bottom: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    text-align: left;
  }

  .rule { display: flex; align-items: center; gap: 14px; font-size: 0.95rem; color: #ccc; }
  .rule-icon { font-size: 1.2rem; flex-shrink: 0; }

  /* Personal best banner */
  .pb-banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: rgba(245, 158, 11, 0.08);
    border: 1px solid rgba(245, 158, 11, 0.3);
    border-radius: 10px;
    padding: 10px 20px;
    font-size: 0.9rem;
    color: #44cc44;
    margin-bottom: 24px;
  }

  .start-btn {
    background: #44cc44;
    color: #000;
    border: none;
    padding: 16px 48px;
    border-radius: 12px;
    font-size: 1.1rem;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 20px rgba(245, 197, 66, 0.4);
    display: inline-block;
  }

  .start-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 30px rgba(245, 197, 66, 0.5);
    background: #55dd55;
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 20px;
    padding: 8px 14px;
    color: #ddd;
    text-decoration: none;
    font-size: 0.92rem;
    font-weight: 600;
    background: #1f1d1a;
    border: 1px solid #2e2c28;
    border-radius: 8px;
    transition: background 0.15s, border-color 0.15s, color 0.15s;
  }
  .back-link:hover { background: #2a2825; border-color: #3a3835; color: #fff; }

  /* ── 3-2-1 Countdown overlay ─────────────────────────────────────── */
  .countdown-splash {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .countdown-number {
    font-size: 16rem;
    font-weight: 900;
    letter-spacing: -8px;
    color: #44cc44;
    text-shadow: 0 0 60px rgba(68, 204, 68, 0.7), 0 0 120px rgba(68, 204, 68, 0.3);
    animation: countdownPop 0.9s cubic-bezier(0.175, 0.885, 0.32, 1.2) forwards;
    line-height: 1;
  }

  .countdown-go {
    font-size: 8rem;
    font-weight: 900;
    letter-spacing: -4px;
    color: #44cc44;
    text-shadow: 0 0 60px rgba(68, 204, 68, 0.9);
    animation: countdownPop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.2) forwards;
  }

  @keyframes countdownPop {
    0%   { transform: scale(1.5); opacity: 0; }
    40%  { opacity: 1; transform: scale(1); }
    80%  { opacity: 1; }
    100% { opacity: 0; transform: scale(0.8); }
  }

  /* ── Playing layout (curriculum-style centred card) ──────────── */
  .playing-layout {
    display: grid;
    grid-template-columns: 200px auto 220px;
    background: #262421;
    border-radius: 4px;
    overflow: hidden;
    height: 85vh;
    transition: background 0.2s;
    position: relative;
  }

  .playing-layout.hidden {
    visibility: hidden;
    pointer-events: none;
  }

  .playing-layout.panel-success { background: rgba(245, 197, 66, 0.04); }
  .playing-layout.panel-error   { background: rgba(239, 68, 68, 0.04); }
  .playing-layout.review-mode   { grid-template-columns: 200px 1fr 260px; }

  .stats-panel {
    background: #121110;
    border-right: 1px solid #2a2928;
    padding: 20px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .brand-link { text-decoration: none; display: flex; align-items: center; gap: 8px; }
  .brand-logo-frame { width: 32px; height: 32px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
  .brand-logo { width: 100%; height: 100%; object-fit: contain; }
  .brand-text { font-size: 1.1rem; font-weight: 800; white-space: nowrap; }
  .silver { color: #fff; }
  .green { color: #44cc44; }

  .stat-block {
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 10px;
    padding: 12px 14px;
  }

  .stat-label {
    font-size: 0.65rem;
    font-weight: 800;
    color: #9ca3af;
    letter-spacing: 1.5px;
    margin-bottom: 4px;
  }

  .stat-value {
    font-size: 1.6rem;
    font-weight: 900;
    color: #fff;
    line-height: 1;
    transition: color 0.3s;
  }

  .pb-val { color: #44cc44; }

  .divider { height: 1px; background: #2a2928; }

  /* ── Board area ──────────────────────────────────────────────────── */
  .board-area {
    width: 85vh;
    height: 85vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: #161512;
    padding: 12px 16px;
    gap: 6px;
    background-image: radial-gradient(ellipse at center, #1e1c18 0%, #161512 70%);
  }

  .hud-row {
    display: flex;
    gap: 0;
    align-items: center;
    justify-content: space-between;
    width: min(70vh, 680px);
  }

  .hud-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 80px;
  }

  .hud-label {
    font-size: 0.65rem;
    font-weight: 800;
    color: #9ca3af;
    letter-spacing: 1.5px;
  }

  .hud-value {
    font-size: 1.6rem;
    font-weight: 900;
    color: #fff;
    line-height: 1;
  }

  .hud-value.green { color: #44cc44; }

  .hud-stat.bounce {
    animation: bounceUp 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  @keyframes bounceUp {
    0%   { transform: scale(1); }
    50%  { transform: scale(1.35); }
    100% { transform: scale(1); }
  }

  /* Central timer */
  .timer-center {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
    transition: transform 0.1s;
    position: relative;
  }

  .timer-center.urgent .timer-number {
    text-shadow: 0 0 20px currentColor;
  }

  .timer-center.critical {
    animation: timerPulse 0.8s ease-in-out infinite;
  }

  @keyframes timerPulse {
    0%, 100% { transform: scale(1); }
    50%       { transform: scale(1.08); }
  }

  .timer-number {
    font-size: 3.8rem;
    font-weight: 900;
    letter-spacing: -3px;
    line-height: 1;
    transition: color 0.5s;
  }

  .timer-unit {
    font-size: 0.55rem;
    font-weight: 800;
    color: #555;
    letter-spacing: 2px;
  }

  /* −5s penalty popup */
  .penalty-popup {
    position: absolute;
    top: -8px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 1rem;
    font-weight: 900;
    color: #ef4444;
    text-shadow: 0 0 16px rgba(239, 68, 68, 0.9);
    pointer-events: none;
    white-space: nowrap;
    animation: penaltyFloat 0.9s ease forwards;
  }

  @keyframes penaltyFloat {
    0%   { opacity: 0; transform: translateX(-50%) translateY(0) scale(0.7); }
    25%  { opacity: 1; transform: translateX(-50%) translateY(-22px) scale(1.15); }
    100% { opacity: 0; transform: translateX(-50%) translateY(-48px) scale(1); }
  }

  /* Timer bar */
  .timer-bar-wrap {
    width: min(70vh, 680px);
    height: 10px;
    background: #2a2928;
    border-radius: 5px;
    overflow: hidden;
  }

  .timer-bar-wrap.bar-critical .timer-bar {
    animation: barPulse 0.8s ease-in-out infinite;
  }

  @keyframes barPulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.6; }
  }

  .timer-bar {
    height: 100%;
    border-radius: 5px;
    transition: width 1s linear, background 0.5s;
  }

  /* Board */
  .board-wrap {
    width: min(70vh, 680px);
    height: min(70vh, 680px);
  }

  .board-square {
    width: 100%;
    height: 100%;
    position: relative;
  }

  .board-el { width: 100%; height: 100%; }

  /* Chessground floors `cg-container` to a multiple of 8 device pixels so the
     squares render crisp — that means `.cg-wrap` (which fills the parent) is a
     few pixels larger than the visible board. Apply the ring to `cg-container`
     so it hugs the real edges. */
  .board-square :global(cg-container) {
    border-radius: 4px;
    transition: box-shadow 0.15s;
  }
  .board-square.board-white :global(cg-container) {
    box-shadow: 0 0 0 3px rgba(240, 217, 181, 0.5), 0 0 24px rgba(240, 217, 181, 0.12);
  }
  .board-square.board-black :global(cg-container) {
    box-shadow: 0 0 0 3px rgba(90, 110, 160, 0.5), 0 0 24px rgba(90, 110, 160, 0.12);
  }
  .board-square.flash-success :global(cg-container) {
    box-shadow: 0 0 0 5px #44cc44, 0 0 40px rgba(68, 204, 68, 0.6) !important;
  }
  .board-square.flash-error :global(cg-container) {
    box-shadow: 0 0 0 5px #ef4444, 0 0 40px rgba(239, 68, 68, 0.6) !important;
  }

  /* Sparkle ring effect */
  .effect-container {
    position: absolute;
    width: 12.5%;
    height: 12.5%;
    z-index: 100;
    pointer-events: none;
  }

  .ring-pulse {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    animation: ringExpand 0.5s ease-out forwards;
  }

  .ring-pulse.success { border: 4px solid #44cc44; }
  .ring-pulse.hint    { border: 4px solid #f97316; animation: ringPulseHint 1.5s ease-in-out infinite; }

  @keyframes ringExpand {
    0%   { transform: scale(0.8); opacity: 1; }
    100% { transform: scale(1.7); opacity: 0; }
  }

  @keyframes ringPulseHint {
    0%, 100% { transform: scale(0.9); opacity: 0.9; }
    50%       { transform: scale(1.2); opacity: 0.4; }
  }

  /* Below board row */
  .below-board-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: min(70vh, 680px);
    min-height: 22px;
  }

  .recent-results {
    display: flex;
    gap: 5px;
    align-items: center;
  }

  .hint-btn {
    background: rgba(249, 115, 22, 0.14);
    border: 1px solid rgba(249, 115, 22, 0.5);
    color: #f97316;
    padding: 6px 16px;
    border-radius: 8px;
    font-size: 0.85rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.3px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .hint-cost {
    font-size: 0.75rem;
    opacity: 0.7;
  }

  .hint-btn:hover {
    background: rgba(249, 115, 22, 0.28);
    border-color: #f97316;
    transform: translateY(-1px);
  }

  /* +1 score popup */
  .score-popup {
    position: absolute;
    top: 20%;
    left: 50%;
    transform: translateX(-50%);
    font-size: 3rem;
    font-weight: 900;
    color: #44cc44;
    text-shadow: 0 0 20px rgba(68, 204, 68, 0.8);
    pointer-events: none;
    z-index: 5;
    animation: scoreFloat 0.5s ease forwards;
  }

  @keyframes scoreFloat {
    0%   { opacity: 0; transform: translateX(-50%) translateY(0) scale(0.6); }
    40%  { opacity: 1; transform: translateX(-50%) translateY(-20px) scale(1.2); }
    100% { opacity: 0; transform: translateX(-50%) translateY(-50px) scale(1); }
  }

  .result-dot {
    width: 22px;
    height: 8px;
    border-radius: 4px;
    transition: all 0.2s;
    flex-shrink: 0;
  }

  .dot-correct {
    background: #44cc44;
    box-shadow: 0 0 8px rgba(68, 204, 68, 0.7);
  }

  .dot-latest {
    animation: dotPop 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.4);
  }

  @keyframes dotPop {
    0%   { transform: scale(0.4); opacity: 0.4; }
    70%  { transform: scale(1.25); }
    100% { transform: scale(1); opacity: 1; }
  }

  /* ── Right info panel ────────────────────────────────────────────── */
  .info-panel {
    background: #121110;
    border-left: 1px solid #2a2928;
    padding: 20px 14px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .hint-btn-panel {
    width: 100%;
    justify-content: center;
    padding: 12px 14px;
    font-size: 0.9rem;
  }

  .panel-action-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .give-up-btn {
    background: #1a1917;
    border: 1px solid #3a3835;
    color: #888;
    padding: 14px;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.5px;
  }

  .give-up-btn:hover {
    border-color: #ef4444;
    color: #ef4444;
    background: rgba(239, 68, 68, 0.08);
  }

  .skip-btn {
    background: #1a1917;
    border: 1px solid #3a3835;
    color: #9ca3af;
    padding: 14px;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.5px;
    width: 100%;
  }

  .skip-btn:hover {
    border-color: #6b7280;
    color: #d1d5db;
    background: rgba(107, 114, 128, 0.1);
  }

  /* ── Results ─────────────────────────────────────────────────────── */
  .results-inner {
    text-align: center;
    max-width: 600px;
    padding: 40px 24px;
  }

  .results-icon { font-size: 4rem; margin-bottom: 16px; }

  .results-inner h1 {
    font-size: 3rem;
    font-weight: 900;
    letter-spacing: -2px;
    margin: 0 0 16px;
  }

  .new-best-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(245, 158, 11, 0.12);
    border: 1px solid rgba(245, 158, 11, 0.4);
    border-radius: 20px;
    padding: 6px 18px;
    font-size: 0.85rem;
    font-weight: 800;
    color: #44cc44;
    letter-spacing: 0.5px;
    margin-bottom: 24px;
    animation: badgePop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.4);
  }

  @keyframes badgePop {
    0%   { transform: scale(0.7); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
  }

  .results-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 32px;
  }

  .result-card {
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 16px;
    padding: 24px;
    text-align: center;
  }

  .result-card.primary { border-color: #44cc44; }

  .rc-label {
    font-size: 0.65rem;
    font-weight: 800;
    color: #555;
    letter-spacing: 1.5px;
    margin-bottom: 8px;
  }

  .rc-value {
    font-size: 2.5rem;
    font-weight: 900;
    color: #fff;
    line-height: 1;
    margin-bottom: 6px;
  }

  .result-card.primary .rc-value { color: #44cc44; }
  .rc-sub { font-size: 0.75rem; color: #555; font-weight: 600; }

  .results-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }

  /* Neon SVG icons */
  .icon-flame {
    display: inline-block;
    vertical-align: middle;
    margin-left: 2px;
    filter: drop-shadow(0 0 5px #f97316);
  }

  .icon-hint {
    display: inline-block;
    vertical-align: middle;
    filter: drop-shadow(0 0 4px #f97316);
  }

  .icon-check {
    display: inline-block;
    vertical-align: middle;
    filter: drop-shadow(0 0 5px #44cc44);
  }

  .icon-x {
    display: inline-block;
    vertical-align: middle;
    filter: drop-shadow(0 0 5px #ef4444);
  }

  .results-icon svg {
    filter: drop-shadow(0 0 14px currentColor);
  }

  .lobby-icon svg {
    display: block;
    margin: 0 auto;
  }

  .pause-overlay {
    position: absolute;
    inset: 0;
    background: rgba(10, 10, 9, 0.92);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 50;
    backdrop-filter: blur(6px);
  }
  .pause-inner {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .pause-title { font-size: 2.5rem; font-weight: 900; color: #fff; margin: 0; }
  .pause-sub { color: #555; font-size: 0.9rem; margin: 0; }
  .pause-resume-btn {
    background: #44cc44; color: #000; border: none; padding: 12px 32px;
    border-radius: 10px; font-weight: 800; font-size: 1rem; cursor: pointer;
    transition: all 0.2s; margin-top: 8px;
  }
  .pause-resume-btn:hover { background: #55dd55; transform: translateY(-2px); }
  /* ── Review mode ──────────────────────────────────────────────────── */
  .review-list-panel {
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #333 transparent;
  }

  .review-panel-header {
    font-size: 0.6rem;
    font-weight: 900;
    color: #44cc44;
    letter-spacing: 2.5px;
    text-transform: uppercase;
    padding-bottom: 8px;
    border-bottom: 1px solid #2a2928;
    margin-bottom: 4px;
    flex-shrink: 0;
  }

  .review-drill-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow-y: auto;
    flex: 1;
    scrollbar-width: thin;
    scrollbar-color: #333 transparent;
  }

  .review-drill-item {
    display: flex;
    align-items: center;
    gap: 6px;
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 8px;
    padding: 6px 8px;
    cursor: pointer;
    text-align: left;
    transition: all 0.15s;
    width: 100%;
  }

  .review-drill-item:hover { border-color: #444; background: #222; }
  .review-drill-item.active { border-color: #44cc44; background: rgba(68, 204, 68, 0.06); }

  .rdl-badge {
    font-size: 0.65rem;
    font-weight: 900;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .rdl-solved { background: rgba(68,204,68,0.2); color: #44cc44; }
  .rdl-failed { background: rgba(239,68,68,0.2); color: #ef4444; }

  .rdl-name {
    font-size: 0.7rem;
    font-weight: 600;
    color: #ccc;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Right panel review info */
  .review-drill-info {
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 10px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .rdi-result { font-size: 0.75rem; font-weight: 900; letter-spacing: 0.5px; }
  .rdi-solved { color: #44cc44; }
  .rdi-failed { color: #ef4444; }
  .rdi-name { font-size: 0.8rem; font-weight: 700; color: #fff; line-height: 1.3; }
  .rdi-orientation {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.7rem;
    font-weight: 600;
    color: #888;
  }

  .rdi-color-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .rdi-color-dot.dot-white {
    background: #f0d9b5;
    border: 1.5px solid #aaa;
    box-shadow: 0 0 4px rgba(240, 217, 181, 0.5);
  }

  .rdi-color-dot.dot-black {
    background: #2a2a2a;
    border: 1.5px solid #666;
    box-shadow: 0 0 4px rgba(255, 255, 255, 0.15);
  }

  .rdi-stats-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 4px;
  }

  .rdi-mistakes { font-size: 0.72rem; color: #f97316; font-weight: 700; display: flex; align-items: center; gap: 4px; }
  .rdi-hints    { font-size: 0.72rem; color: #f59e0b; font-weight: 700; display: flex; align-items: center; gap: 4px; }
  .rdi-clean    { font-size: 0.72rem; color: #44cc44; font-weight: 700; }

  .icon-bulb {
    display: inline-block;
    vertical-align: middle;
    filter: drop-shadow(0 0 4px #f59e0b);
    flex-shrink: 0;
  }

  .solution-step-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 10px;
    padding: 10px 12px;
    gap: 8px;
  }

  .step-arrow-btn {
    background: #252320;
    border: 1px solid #333;
    color: #aaa;
    width: 34px;
    height: 34px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.15s;
    flex-shrink: 0;
  }

  .step-arrow-btn:hover:not(:disabled) { border-color: #44cc44; color: #44cc44; background: rgba(68,204,68,0.1); }
  .step-arrow-btn:disabled { opacity: 0.3; cursor: default; }

  .step-counter {
    font-size: 0.78rem;
    font-weight: 800;
    color: #888;
    letter-spacing: 0.5px;
    flex: 1;
    text-align: center;
  }

  .review-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }

  .rev-nav-btn {
    background: #1a1917;
    border: 1px solid #333;
    color: #888;
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 0.75rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s;
  }

  .rev-nav-btn:hover:not(:disabled) { border-color: #555; color: #fff; }
  .rev-nav-btn:disabled { opacity: 0.3; cursor: default; }
  .rev-nav-count { font-size: 0.72rem; color: #555; font-weight: 700; }

  /* Review button in results */
  .review-btn {
    background: #1a1917;
    border: 1px solid #44cc44;
    color: #44cc44;
    padding: 12px 32px;
    border-radius: 12px;
    font-size: 0.95rem;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.3px;
  }

  .review-btn:hover { background: rgba(68,204,68,0.12); transform: translateY(-1px); }

  /* ── Mobile responsive ───────────────────────────────────────────── */
  @media (max-width: 900px) {
    .countdown-container { align-items: flex-start; padding: 12px 0; }
    /* Collapse 3-column grid to single column */
    .playing-layout {
      grid-template-columns: 1fr;
      width: 100%;
      max-width: 480px;
      height: auto;
      min-height: 100dvh;
    }

    /* Hide stat side panels — HUD row above board covers score/streak/timer */
    .stats-panel { display: none; }

    /* Move info panel to a compact bottom bar */
    .info-panel {
      flex-direction: row;
      padding: 10px 12px;
      gap: 10px;
      align-items: center;
    }
    .give-up-btn { flex: 1; padding: 10px; font-size: 0.82rem; }
    .skip-btn { flex: 1; padding: 10px; font-size: 0.82rem; }
    .hint-btn-panel { flex: 1; padding: 10px 12px; font-size: 0.82rem; justify-content: center; }
    .panel-action-row { flex-direction: row; flex: 1; }

    /* Board area fills full width */
    .board-area { width: 100%; height: auto; padding: 8px; gap: 6px; }
    .board-wrap { width: min(94vw, 680px); height: min(94vw, 680px); }
    .hud-row { width: min(94vw, 680px); }
    .timer-bar-wrap { width: min(94vw, 680px); }
    .below-board-row { width: min(94vw, 680px); }

    /* Lobby/results text sizing */
    .lobby-inner h1 { font-size: 2.4rem; }
    .results-inner h1 { font-size: 2.2rem; }
    .countdown-number { font-size: 10rem; }
    .results-grid { grid-template-columns: 1fr; }

  }
</style>
