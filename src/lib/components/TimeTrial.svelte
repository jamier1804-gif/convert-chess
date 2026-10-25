<script lang="ts">
  import { localYmd } from '$lib/journey/rewards';
  import type { CountdownRunLog } from '$lib/arcade/runLog';
  import { onMount, onDestroy, tick } from 'svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme, addRatingGain } from '$lib/stores/progress';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { recordModeScore } from '$lib/skill/history';
  import { classifyEndgame } from '$lib/endgame/categories';
  import { conceptFromPuzzle } from '$lib/endgame/concepts';
  import { celebratePersonalBest } from '$lib/confetti';
  import { checkRankUpAndNotify } from '$lib/utils/rankUp';
  import { popScore } from '$lib/juice';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import GameResult from '$lib/components/GameResult.svelte';
  import ArcadeLeaderboard from '$lib/components/ArcadeLeaderboard.svelte';
  import type { GameDef } from '$lib/data/skills';
  import type { Drill } from '$lib/types';
  import { markArcadeRunPlayed, requestArcadeRun } from '$lib/arcadeSession';
  import { countStepOnce } from '$lib/funnelCount';
  import { puzzleSolverSide } from '$lib/arcade/puzzleSide';
  import { track } from '$lib/analytics';

  export let drills: Drill[];
  export let courseId: string;
  export let levelId: string;
  export let initialTime: number = 120;
  export let backHref: string | undefined = undefined;
  /** Label for the back link on the intro / results screens. */
  export let backLabel = 'Back to training area';
  // The arcade lobby + results use the unified GameIntro / GameResult screens,
  // which pull name/objective/icon from this registry entry.
  export let game: GameDef | null = null;
  $: resolvedBackHref = backHref ?? '/practice';

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;

  type Phase = 'lobby' | 'ready' | 'playing' | 'results' | 'review';
  let phase: Phase = 'lobby';

  const PENALTY = 3;
  let selectedTime = initialTime;
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on beginCountdown() is in flight

  let timeLeft = selectedTime;
  let timer: ReturnType<typeof setInterval> | undefined;

  let score = 0;
  // Pool ids solved this run, for the leaderboard server to re-score.
  let solvedIds: string[] = [];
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

  let personalBest: number | null = null;
  let isNewBest = false;
  let showLeaderboard = false;
  let leaderboardKey = 0;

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
      const hadBest = personalBest !== null;
      localStorage.setItem(bestKey(), String(s));
      personalBest = s;
      isNewBest = true;
      if (hadBest && s > 0) celebratePersonalBest(); // only for beating an existing best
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

  // No intro card: the game starts as soon as it's ready. The run only counts
  // against the daily allowance once the first move is made, so arriving or
  // reloading never uses one up. The intro card is kept only as the fallback
  // when a start is refused (allowance used) or loading fails.
  let runCharged = true;
  async function chargeRunOnFirstMove() {
    if (runCharged) return;
    runCharged = true;
    countStepOnce('first_play');
    unlockAudio();
    const access = await markArcadeRunPlayed('countdown');
    if (access.token) sessionToken = access.token;
  }
  let autoStartTried = false;
  $: if (drills.length > 0 && !!game && phase === 'lobby' && !autoStartTried) {
    autoStartTried = true;
    void beginCountdown();
  }

  async function beginCountdown() {
    unlockAudio();
    loadPersonalBest();
    sessionToken = null;
    startingRun = true;

    try {
      const access = await requestArcadeRun('countdown', {}, { chargeOnPlay: true });
      if (!access.allowed) return;
      sessionToken = access.token;
      runCharged = false;
    } finally {
      startingRun = false;
    }

    phase = 'ready';
  }

  function startFromReady() {
    if (phase !== 'ready') return;
    startGame();
  }

  function startGame() {
    phase = 'playing';
    timeLeft = selectedTime;
    score = 0;
    solvedIds = [];
    totalAttempts = 0;
    correctMoves = 0;
    bestStreak = 0;
    currentStreak = 0;
    totalSolveTime = 0;
    recentResults = [];
    endedManually = false;
    isNewBest = false;
    showLeaderboard = false;
    drillHistory = [];
    currentDrillWrongMoves = 0;
    currentDrillSolved = false;
    currentDrillHints = 0;
    drillQueue = shuffle(drills);
    startTimer();
    loadNextPuzzle();
  }

  // A moment to read the first position before the clock moves.
  const READ_GRACE_MS = 1000;
  let graceTimer: ReturnType<typeof setTimeout> | undefined;
  function startTimer() {
    clearTimeout(graceTimer);
    graceTimer = setTimeout(() => {
      graceTimer = undefined;
      timer = setInterval(() => {
        timeLeft = Math.max(0, timeLeft - 1);
        if (timeLeft <= 10 && timeLeft > 0) playTick();
        if (timeLeft <= 0) endGame(false);
      }, 1000);
    }, READ_GRACE_MS);
  }

  function clearTimer() {
    clearTimeout(graceTimer);
    graceTimer = undefined;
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

    const orientation = puzzleSolverSide(currentDrill);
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

    // Brief pause so the move reads as "just happened" (the Lichess-format
    // puzzles' first auto step is the opponent's setup move — this is the
    // player's only look at it, and the clearest signal of which side
    // they're playing) without adding real drag to a timed puzzle-rush mode.
    // Chessground's own piece-slide is 200ms; this only needs to clear that.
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
    }, 220);
  }

  function onUserMove(orig: string, dest: string) {
    void chargeRunOnFirstMove();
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
      popScore('+3s', { big: true, color: '#44cc44' });
    }

    drillMoveIndex++;

    const isComplete = drillMoveIndex >= currentDrill.steps.length;

    if (isComplete) {
      currentDrillSolved = true;
      score++;
      solvedIds = [...solvedIds, currentDrill.id];
      popScore('+1', { color: '#44cc44' });
      totalSolveTime += (Date.now() - puzzleStartTime) / 1000;

      // Endgame Rush 'mixed': record first-try accuracy on the rated
      // Lichess-pool puzzles only (they carry a `rating`). Correct = no wrong
      // move. Category is client-classified from the pool entry's themes/FEN.
      const rating = (currentDrill as any).rating;
      if (courseId === 'mixed' && typeof rating === 'number') {
        recordSkillAttempt({
          gameKey: 'countdown',
          contentId: currentDrill.id,
          answer: !hasWrongedCurrentPuzzle,
          correct: !hasWrongedCurrentPuzzle,
          difficulty: rating,
          category: classifyEndgame(currentDrill.fen, (currentDrill as any).themes ?? []),
          concept: conceptFromPuzzle((currentDrill as any).themes ?? []),
        });
      }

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

  function endGame(manual: boolean) {
    clearTimer();
    clearOpponentTimer();
    engine.lockBoard();
    endedManually = manual;
    savePersonalBest(score);
    // Per-mode progress graph (Countdown mixed run → one point per run).
    if (courseId === 'mixed') {
      recordModeScore('countdown', score);
      track('activation_completed', { kind: 'arcade', mode: 'countdown', score, manual });
      saveCountdownStat();
    }
    // Record the current drill (not yet recorded by loadNextPuzzle)
    if (currentDrill !== null) {
      drillHistory = [...drillHistory, { drill: currentDrill, solved: currentDrillSolved, wrongMoves: currentDrillWrongMoves, hints: currentDrillHints, hintDetails: currentDrillHintDetails, orientation: playerColor }];
    }
    phase = 'results';
    if (score > 0) submitScore(score);
  }

  // Cumulative lifetime accuracy + runs, separate from the per-time-limit
  // personal-best keys (bestKey()) — those only ever hold a single number,
  // nothing the stats page can build a breakdown from.
  function saveCountdownStat() {
    if (typeof localStorage === 'undefined') return;
    const key = `${game?.key ?? 'countdown'}-stats`;
    const raw = localStorage.getItem(key);
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, bestScore: 0, totalAttempts: 0, totalCorrect: 0, bestStreakEver: 0 };
    st.runsPlayed = (st.runsPlayed ?? 0) + 1;
    if (score > (st.bestScore ?? 0)) st.bestScore = score;
    st.totalAttempts = (st.totalAttempts ?? 0) + totalAttempts;
    st.totalCorrect = (st.totalCorrect ?? 0) + correctMoves;
    st.bestStreakEver = Math.max(st.bestStreakEver ?? 0, bestStreak);
    localStorage.setItem(key, JSON.stringify(st));
  }

  async function submitScore(s: number) {
    // Local rating bump happens regardless of leaderboard submission so that
    // offline play and guest sessions still feel rewarding.
    addRatingGain(Math.min(60, Math.round(s * 1.5)));
    // Only the canonical 'mixed' run feeds the global Countdown leaderboard —
    // per-course practice runs aren't comparable and stay off the board.
    if (!sessionToken || courseId !== 'mixed') return;
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/arcade/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'countdown',
          sessionToken,
          // The player's own date, so a finished run counts towards their training streak.
          localDate: localYmd(),
          log: { timeSecs: selectedTime, solved: solvedIds, wrongMoves: totalAttempts - correctMoves } satisfies CountdownRunLog,
        }),
      });
      leaderboardKey += 1;
      void checkRankUpAndNotify('countdown');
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
    if (panelEl) panelEl.scrollTop = 0;
    loadReviewDrill(0);
  }

  function loadReviewDrill(index: number) {
    reviewDrillIndex = index;
    reviewStepIndex = -1;
    const record = drillHistory[index];
    const drill = record.drill;
    const orientation = puzzleSolverSide(drill);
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
    const result = engine.playStep(record.drill.steps[reviewStepIndex]);
    applyReviewHintArrow(record, reviewStepIndex);
    playSound(result.capture ? 'capture' : 'move');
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
  $: displayTimeLeft = phase === 'ready' ? selectedTime : timeLeft;
  $: timerColor = displayTimeLeft <= 20 ? '#ef4444' : displayTimeLeft <= 40 ? '#f97316' : '#44cc44';
  $: timerPct = (displayTimeLeft / selectedTime) * 100;
  $: timerCritical = displayTimeLeft <= 15;
  $: timerUrgent = displayTimeLeft <= 30;

  let _keydownHandler: ((e: KeyboardEvent) => void) | null = null;

  onMount(async () => {
    await tick();
    if (boardEl) {
      engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
    }
    _keydownHandler = (e: KeyboardEvent) => {
      if (phase === 'playing' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) togglePause();
      else if (phase === 'ready' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startFromReady();
      }
    };
    window.addEventListener('keydown', _keydownHandler);
  });

  onDestroy(() => {
    clearTimer();
    clearOpponentTimer();
    // Leaving mid-run (without hitting "give up" or running out of time)
    // shouldn't lose drills already solved — `score` only increments once
    // a drill is fully completed, so a drill still in progress never
    // contributes. Guarded so a run that already ended never double-saves.
    if (phase === 'playing' && score > 0) endGame(true);
    engine.destroy();
    if (_keydownHandler) window.removeEventListener('keydown', _keydownHandler);
  });
</script>

<div class="countdown-container">

  <div class="playing-layout" class:hidden={phase !== 'playing' && phase !== 'review' && phase !== 'ready'} class:panel-success={panelFlash === 'success'} class:panel-error={panelFlash === 'error'}>

    <!-- Board column — matches Safe or Blunder's arena board (~85vh) -->
    <div class="arena-board-container">
      <div class="board-wrapper">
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

      {#if phase === 'ready'}
        <div class="ready-board-overlay">
          <div class="pause-inner">
            <h2 class="pause-title">Ready?</h2>
            <p class="pause-sub">The clock starts when you press Start.</p>
            <button class="pause-resume-btn" on:click={startFromReady}>Start</button>
          </div>
        </div>
      {/if}
    </div>

    <!-- Side panel — single 380px column, like Safe or Blunder -->
    <div
      bind:this={panelEl}
      class="arena-panel"
      class:review-panel={phase === 'review'}
      class:hint-visible={phase === 'playing' && hasWrongedCurrentPuzzle}
    >
      {#if phase === 'review'}
        {@const record = drillHistory[reviewDrillIndex]}
        <div class="panel-top"><span class="header-label">Drill review</span></div>
        <div class="review-drill-list">
          {#each drillHistory as rec, i}
            <button
              class="review-drill-item"
              class:active={reviewDrillIndex === i}
              on:click={() => loadReviewDrill(i)}
            >
              <span class="rdl-badge" class:rdl-solved={rec.solved} class:rdl-failed={!rec.solved}>
                {rec.solved ? '✓' : '✗'}
              </span>
              <span class="rdl-name">{rec.drill.name}</span>
            </button>
          {/each}
        </div>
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
        <div class="panel-top"><span class="header-label">{game?.name ?? 'Countdown'}</span></div>
        {#if phase === 'ready'}
          <p class="puzzle-instruction">
            Solve as many endgame puzzles as you can in {selectedTime} seconds. Wrong moves cost 3 seconds.
          </p>
        {:else}
          <p class="puzzle-instruction">
            <strong>{playerColor === 'white' ? 'White' : 'Black'} to move.</strong>
            <span class="instruction-rest">Find the strongest continuation. Correct solutions gain points; wrong moves cost 3 seconds.</span>
          </p>
        {/if}

        <!-- Timer — the heartbeat of the mode, given panel prominence -->
        <div class="time-block" class:critical={timerCritical} class:urgent={timerUrgent}>
          <div class="time-label">TIME LEFT</div>
          <div class="time-val" style="color: {timerColor};">{displayTimeLeft}<span class="time-unit">s</span></div>
          {#if showPenaltyPopup}
            <div class="penalty-popup">−3s {penaltySource === 'hint' ? '(hint)' : ''}</div>
          {/if}
        </div>
        <div class="timer-bar-wrap" class:bar-critical={timerCritical}>
          <div class="timer-bar" style="width: {timerPct}%; background: {timerColor};"></div>
        </div>

        <div class="hud-grid">
          <div class="stat-block" class:bounce={scoreBounce}>
            <div class="stat-label">SOLVED</div>
            <div class="stat-value green">{phase === 'ready' ? 0 : score}</div>
          </div>
          <div class="stat-block">
            <div class="stat-label">STREAK</div>
            <div class="stat-value">{phase === 'ready' ? 0 : currentStreak}{#if phase !== 'ready' && currentStreak >= 3}<svg class="icon-flame" width="18" height="18" viewBox="0 0 16 16" fill="none"><path d="M8 1.5C8 4.5 11 6 9.5 9.5C8.8 11.3 7 12 6.2 10.5C5.4 9 6.5 7 4.5 5.5C4.5 8 3 9.5 3 11C3 13.2 5.3 14.5 8 14.5C10.7 14.5 13 13 13 11C13 7.5 9 5.5 8 1.5Z" fill="#f97316"/></svg>{/if}</div>
          </div>
          <div class="stat-block pb-block">
            <div class="stat-label">PERSONAL BEST</div>
            <div class="stat-value pb-val">{personalBest ?? '—'}</div>
          </div>
        </div>

        {#if phase !== 'ready' && recentResults.some(r => r === 'correct')}
          <div class="recent-results">
            {#each recentResults.filter(r => r === 'correct') as _result, i}
              <div class="result-dot dot-correct" class:dot-latest={i === recentResults.filter(r => r === 'correct').length - 1}></div>
            {/each}
          </div>
        {/if}

        {#if phase === 'ready'}
          <div class="panel-action-row" style="margin-top: auto;">
            <button class="start-btn" on:click={startFromReady}>Start</button>
          </div>
        {:else}
          <div class="panel-action-row" style="margin-top: auto;">
            {#if hasWrongedCurrentPuzzle}
              <button class="hint-btn hint-btn-panel" on:click={showHint} title="Show which piece to move (costs −3s)">
                <svg class="icon-hint" width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="5.5" r="3.5" stroke="#f97316" stroke-width="1.5"/><path d="M5.5 10.5H8.5M6 12H8" stroke="#f97316" stroke-width="1.5" stroke-linecap="round"/></svg> Hint <span class="hint-cost">−3s</span>
              </button>
            {/if}
            <button class="give-up-btn" on:click={() => endGame(true)}>
              End Early
            </button>
          </div>
        {/if}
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

  {#if phase === 'lobby' && game && autoStartTried && !startingRun}
    <GameIntro
      {backLabel}
      backHref={resolvedBackHref}
      {game}
      freeRunsMode={game.key}
      rules={game.rules}
      bestLabel={personalBest !== null ? String(personalBest) : null}
      bestSubLabel="Best score"
      playLabel="Start"
      loading={startingRun}
      on:start={beginCountdown}
    />
  {/if}

  {#if phase === 'results' && game}
    <GameResult
      {backLabel}
      {game}
      title={getResultTitle()}
      subtitle="{score} {score === 1 ? 'puzzle' : 'puzzles'} solved before the clock ran out"
      newBest={isNewBest && score > 0}
      stats={[
        { label: 'Score', value: String(score), sub: 'puzzles solved' },
        { label: 'Accuracy', value: `${accuracy}%`, sub: `${correctMoves}/${totalAttempts} moves` },
        { label: 'Best score', value: String(personalBest ?? score), sub: 'personal best' },
        { label: 'Avg time', value: score > 0 ? `${avgTime}s` : '—', sub: 'per puzzle' },
      ]}
      primaryLabel="Play again"
      primaryLoading={startingRun}
      backHref={resolvedBackHref}
      insightTitle={`${accuracy}% move accuracy`}
      insightBody="Your first-try accuracy across this timed run."
      offerBody="Premium unlocks every related lesson and unlimited timed practice."
      insightAttempts={totalAttempts}
      on:primary={beginCountdown}
    >
      <svelte:fragment slot="extra">
        {#if showLeaderboard && courseId === 'mixed'}
          <ArcadeLeaderboard mode="countdown" accent={game.accent} reloadKey={leaderboardKey} />
        {/if}
      </svelte:fragment>
      <svelte:fragment slot="actions">
        {#if courseId === 'mixed'}
          <button class="result-secondary" on:click={() => (showLeaderboard = !showLeaderboard)}>
            {showLeaderboard ? 'Hide leaderboard' : 'View leaderboard'}
          </button>
        {/if}
        {#if drillHistory.length > 0}
          <button class="result-secondary" on:click={enterReview}>
            Review drills ({drillHistory.length})
          </button>
        {/if}
      </svelte:fragment>
    </GameResult>
  {/if}

</div>

<style>
  .countdown-container {
    min-height: calc(100vh - 58px);
    min-height: calc(100dvh - 58px);
    background: #0a0a09;
    color: white;
    font-family: 'Inter', sans-serif;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* ── Playing layout (curriculum-style centred card) ──────────── */
  /* ── Layout: 2-column arena, identical to Safe or Blunder ───────── */
  .puzzle-instruction { margin: 8px 12px 12px; color: #d4d9cf; font-size: .83rem; line-height: 1.45; }
  .puzzle-instruction strong { color: #a9f1b8; }
  .playing-layout {
    display: grid;
    grid-template-columns: auto 380px;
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

  .arena-board-container {
    background: #161512;
    width: 85vh;
    height: 85vh;
    display: flex;
    flex-direction: column;
    background-image: radial-gradient(ellipse at center, #1e1c18 0%, #161512 70%);
    position: relative;
  }
  .board-wrapper {
    flex: 1;
    padding: 20px 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  .arena-panel {
    background: #121110;
    border-left: 1px solid #1e1e1c;
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
  }
  .panel-top { display: flex; align-items: center; justify-content: space-between; }
  .header-label { font-size: 0.7rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #6a6a6a; }
  .green { color: #44cc44; }

  /* Timer — panel centrepiece */
  .time-block {
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 12px;
    padding: 14px 16px;
    text-align: center;
    position: relative;
    transition: border-color 0.2s, background 0.2s;
  }
  .time-label { font-size: 0.65rem; font-weight: 800; color: #9ca3af; letter-spacing: 1.5px; margin-bottom: 6px; }
  .time-val { font-size: 3rem; font-weight: 900; line-height: 1; font-variant-numeric: tabular-nums; transition: color 0.2s; }
  .time-unit { font-size: 1.1rem; font-weight: 800; margin-left: 2px; opacity: 0.7; }
  .time-block.urgent .time-val { animation: pulse 0.8s infinite ease-in-out; }
  .time-block.critical { border-color: rgba(239, 68, 68, 0.5); background: rgba(239, 68, 68, 0.06); }

  .hud-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .hud-grid .pb-block { grid-column: 1 / -1; }

  .stat-block {
    background: #1a1917;
    border: 1px solid #2a2928;
    border-radius: 10px;
    padding: 12px 14px;
  }
  .stat-block.bounce { animation: statBounce 0.4s ease; }
  @keyframes statBounce { 0%,100% { transform: scale(1); } 40% { transform: scale(1.06); } }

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
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .pb-val { color: #44cc44; }

  /* ── Board area ──────────────────────────────────────────────────── */
  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50%       { transform: scale(1.08); }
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
    width: 100%;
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

  /* Board — fills the 85vh container like Safe or Blunder */
  .board-square {
    height: 100%;
    aspect-ratio: 1 / 1;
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

  .recent-results {
    display: flex;
    gap: 5px;
    align-items: center;
    flex-wrap: wrap;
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

  .start-btn {
    background: #44cc44;
    color: #000;
    border: none;
    padding: 14px;
    border-radius: 10px;
    font-size: 0.95rem;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.5px;
  }

  .start-btn:hover {
    background: #55dd55;
    transform: translateY(-1px);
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

  .pause-overlay, .ready-board-overlay {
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
  .review-drill-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow-y: auto;
    max-height: 34vh;
    flex-shrink: 0;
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

  /* ── Mobile responsive ───────────────────────────────────────────── */
  @media (max-width: 900px) {
    .countdown-container {
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 58px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100vh - 58px - 12px - var(--mobile-bottom-space) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - var(--mobile-arena-size))));
      min-height: calc(100vh - 58px);
      min-height: calc(100dvh - 58px);
      align-items: flex-start;
      padding: 12px 0 var(--mobile-bottom-space);
      overflow-anchor: none;
    }
    /* Collapse to a single column with controls first and the board below. */
    .playing-layout {
      grid-template-columns: 1fr;
      width: min(100%, var(--mobile-arena-size));
      max-width: 480px;
      height: auto;
      min-height: 0;
      overflow-anchor: none;
    }

    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1; order: 2;
      min-width: 0; touch-action: none; overflow-anchor: none;
    }
    .board-wrapper { padding: 8px; }
    .arena-panel {
      order: 1;
      border-left: none;
      border-top: none;
      border-bottom: 1px solid #1e1e1c;
      /* A floor, not a fixed height: the board stays put in normal play, and
         a long hint or review grows the page instead of hiding behind an
         inner scrollbar that cut the panel off on phones. */
      min-height: var(--mobile-panel-height);
      overflow-anchor: none;
    }
    .arena-panel:not(.review-panel) { padding: 9px 10px; gap: 6px; }
    .arena-panel:not(.review-panel) .time-block { padding: 8px 12px; }
    .arena-panel:not(.review-panel) .time-label { margin-bottom: 3px; }
    .arena-panel:not(.review-panel) .time-val { font-size: 2.25rem; }
    .arena-panel:not(.review-panel) .timer-bar-wrap { height: 6px; }
    .arena-panel:not(.review-panel) .hud-grid { gap: 6px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .arena-panel:not(.review-panel) .hud-grid .pb-block { grid-column: auto; }
    .arena-panel:not(.review-panel) .stat-block { padding: 7px 10px; }
    .arena-panel:not(.review-panel) .stat-value { font-size: 1.2rem; }
    .arena-panel:not(.review-panel) .stat-label { font-size: 0.56rem; margin-bottom: 2px; }
    .arena-panel:not(.review-panel) .recent-results { display: none; }
    .puzzle-instruction { margin: 0 2px 2px; font-size: .8rem; }
    .instruction-rest { display: none; }
    .arena-panel:not(.review-panel) .panel-action-row { gap: 5px; }
    .arena-panel:not(.review-panel) .hint-btn-panel,
    .arena-panel:not(.review-panel) .give-up-btn { padding: 8px 10px; font-size: 0.78rem; }
    .arena-panel.hint-visible .panel-action-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    .arena-panel.hint-visible .hint-btn-panel,
    .arena-panel.hint-visible .give-up-btn { grid-column: 1 / -1; }
    .arena-panel.review-panel {
      padding: 8px 10px;
      gap: 5px;
    }
    .review-panel > .panel-top,
    .review-panel .review-drill-list,
    .review-panel .rdi-orientation,
    .review-panel .rdi-stats-row { display: none; }
    .review-panel .review-drill-info { padding: 7px 9px; gap: 3px; }
    .review-panel .solution-step-nav { padding: 5px 8px; }
    .review-panel .step-arrow-btn { width: 28px; height: 28px; }
    .review-panel .review-nav { margin-top: 0; }
    .review-panel .rev-nav-btn { padding: 5px 9px; }
    .review-panel .give-up-btn { padding: 8px 10px; font-size: 0.78rem; }

    .give-up-btn { padding: 12px; font-size: 0.85rem; }
      .hint-btn-panel { padding: 12px; font-size: 0.85rem; justify-content: center; }
    .start-btn { padding: 12px; font-size: 0.85rem; }

  }

  @media (max-width: 640px) {
    .countdown-container {
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 56px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100vh - 56px - 12px - var(--mobile-bottom-space) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 56px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100svh - 56px - 12px - var(--mobile-bottom-space) - var(--mobile-arena-size))));
      min-height: calc(100vh - 56px);
      min-height: calc(100dvh - 56px);
    }
  }
</style>
