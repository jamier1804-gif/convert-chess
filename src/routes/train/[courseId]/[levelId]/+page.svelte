<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/state';
  import { goto, afterNavigate } from '$app/navigation';

  // --- Components ---
  import Board from '$lib/components/Board.svelte';
  import CoachPanel from '$lib/components/CoachPanel.svelte';
  import DrillSidebar from '$lib/components/DrillSidebar.svelte';
  import TimeTrial from '$lib/components/TimeTrial.svelte';

  // --- Styles ---
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  // --- Logic & Data ---
  import { getCourse } from '$lib/data/drills';
  import { gateCourse } from '$lib/courseGate';
  $: gateCourse(page.params.courseId ?? '');
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { createCoach } from '$lib/trainer/coach';
  import { markDrillComplete, markPracticeDrillComplete, setLastVisited, completedDrills, practiceCompletedDrills, loginStreak as loginStreakStore, addRatingGain, playerRating, pieceSet, boardTheme } from '$lib/stores/progress';
  import { get } from 'svelte/store';
  import { playSound, unlockAudio } from '$lib/sound';
  import { triggerWinConfetti } from '$lib/confetti';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';

  $: courseId = page.params.courseId as string;
  $: levelId = page.params.levelId as string;

  $: course = getCourse(courseId);
  $: level = course?.levels?.find((l) => l.id === levelId);
  $: notFound = !course || !level;
  $: drills = level?.drills || [];

  $: isPracticeLevel = level?.id?.includes('practice') || false;
  $: practiceMode = page.url.searchParams.get('mode') === 'practice';
  $: isLevelComplete = drills.length > 0 && drills.every(d => $completedDrills.includes(d.id));
  $: isPracticeLevelComplete = drills.length > 0 && drills.every(d => $practiceCompletedDrills.includes(d.id));

  $: levelIndex = course?.levels?.findIndex(l => l.id === levelId) ?? -1;
  $: levelTitle = level?.subtitle || (levelIndex >= 0 ? `Level ${levelIndex + 1}` : 'Level');

  // --- State ---
  let boardEl: HTMLDivElement | null = null;
  let status = 'Loading...';
  let isShaking = false;
  let isSuccess = false;
  let isFailed = false;
  let progress = 0;
  let streak = 0;
  let sessionStartTime = 0;
  let showLevelComplete = false;

  let moveEffect: { dest: string; type: 'success' | 'error'; orientation: 'white' | 'black'; id: number } | null = null;

  let coachHidden = false;
  // Per-drill tracking for rating calculation (indexed by drill position)
  let drillHadError: boolean[] = [];
  // Rating awarded on level complete
  let sessionRatingGain = 0;
  let sessionNewRating = 800;
  // Flash animation state
  let displayGain = 0;
  let flashFadingOut = false;
  let ratingLineVisible = false;
  let currentDrillIndex = 0;
  let drillMoveIndex = 0;
  let opponentTimer: ReturnType<typeof setTimeout> | undefined;

  const engine = createTrainerEngine();
  const coach = createCoach();

  // --- Functions ---

  function clearTimer() {
    if (opponentTimer) clearTimeout(opponentTimer);
    opponentTimer = undefined;
  }

  function updateProgress() {
    const drill = drills[currentDrillIndex];
    if (!drill) return;
    const total = drill.steps.length;
    progress = Math.min(100, Math.round((drillMoveIndex / total) * 100));
  }

  function updateCoach() {
    const drill = drills[currentDrillIndex];
    if (!drill) return;
    status = coach.getStatus({ drill, isSuccess, drillMoveIndex, practiceMode });
    if (coachHidden) {
      engine.clearShapes();
      engine.setAutoArrowsAndSquares([], []);
      return;
    }
    coach.renderHint({ drill, drillMoveIndex, engine, practiceMode });
    engine.setAutoArrowsAndSquares(
      coach.getArrows({ drill, drillMoveIndex, practiceMode }),
      coach.getSquares({ drill, drillMoveIndex, practiceMode })
    );
  }

  function loadDrill(index: number) {
    clearTimer();
    isSuccess = false;
    isFailed = false;
    isShaking = false;

    const drill = drills[index];
    if (!drill) {
      status = 'No drills found for this level.';
      return;
    }

    currentDrillIndex = index;
    drillMoveIndex = 0;

    engine.setOrientation(drill.orientation || 'white');
    engine.loadFen(drill.fen);
    engine.syncBoard();

    updateProgress();
    updateCoach();

    const firstStep = drill.steps[0];
    if (firstStep && firstStep.auto) {
      playOpponent();
    }
  }

  function resetDrill() {
    streak = 0; 
    loadDrill(currentDrillIndex);
  }

  function retryStep() {
    isFailed = false;
    engine.revertToCurrent();
    updateCoach();
  }

  function nextDrill() {
    const next = (currentDrillIndex + 1) % drills.length;
    loadDrill(next);
  }

  async function rejectMove(dest: string) {
    await unlockAudio();
    playSound('fail');
    streak = 0;
    isFailed = true;
    drillHadError[currentDrillIndex] = true;
    isShaking = true;
    setTimeout(() => { isShaking = false; }, 500);

    const currentOrientation = drills[currentDrillIndex]?.orientation || 'white';
    moveEffect = { dest, type: 'error', orientation: currentOrientation as 'white' | 'black', id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);

    const drill = drills[currentDrillIndex];
    if (drill) {
      if (practiceMode) {
        const step = drill.steps[drillMoveIndex];
        const stepText = step?.text || '';
        status = stepText ? stepText.replace(/\n\n/g, '<br><br>') : 'Not the best move. Think again.';
      } else {
        status = drill.failMessage || 'Incorrect move.';
      }
    }
  }

  function checkWin() {
    const drill = drills[currentDrillIndex];
    if (!drill) return false;

    if (drillMoveIndex >= drill.steps.length) {
      unlockAudio(); 
      playSound('success');
      triggerWinConfetti();

      isSuccess = true;
      progress = 100;

      const lastStep = drill.steps[drill.steps.length - 1];
      if (lastStep?.text) status = lastStep.text;

      if (practiceMode) {
        const practiceWasAlreadyComplete = drills.every(d => get(practiceCompletedDrills).includes(d.id));
        markPracticeDrillComplete(drill.id);
        const currentPractice = get(practiceCompletedDrills);
        if (!practiceWasAlreadyComplete && drills.every(d => currentPractice.includes(d.id))) {
          setTimeout(() => goto(`/train/${courseId}`), 1200);
        }
      } else {
        const wasAlreadyComplete = drills.every(d => get(completedDrills).includes(d.id));
        markDrillComplete(drill.id);
        const currentCompleted = get(completedDrills);
        if (!wasAlreadyComplete && drills.every(d => currentCompleted.includes(d.id))) {
          calculateAndAwardRating();
          setTimeout(() => triggerLevelComplete(), 1200);
        }
      }

      // Recompute XP now this drill counts — pops a Level Up / Objective Complete
      // card if it crossed a level threshold or unlocked an achievement.
      void syncXpAndCelebrate();

      clearTimer();
      coach.clearVisuals(engine);
      engine.lockBoard();
      return true;
    }
    return false;
  }

  function playOpponent() {
    clearTimer();
    const drill = drills[currentDrillIndex];
    if (!drill) return;

    opponentTimer = setTimeout(async () => {
      const step = drill.steps[drillMoveIndex];
      if (!step) return;

      const { ok, capture } = engine.playStep(step);
      if (!ok) return;

      await unlockAudio();
      playSound(capture ? 'capture' : 'move');
      drillMoveIndex++;
      updateProgress();

      const nextStep = drill.steps[drillMoveIndex];
      if (nextStep && nextStep.auto) {
        playOpponent();
      } else {
        if (!checkWin()) updateCoach();
      }
    }, 400);
  }

  async function onUserMove(detail: { orig: string; dest: string }) {
    if (isFailed || isSuccess) return;

    const drill = drills[currentDrillIndex];
    const step = drill?.steps[drillMoveIndex];
    if (!step) return;

    const { ok, capture } = engine.tryUserMove(detail.orig, detail.dest, step);
    if (!ok) {
      await rejectMove(detail.dest);
      return;
    }

    await unlockAudio();
    playSound(capture ? 'capture' : 'move');
    streak++;

    const currentOrientation = drill.orientation || 'white';
    moveEffect = { dest: detail.dest, type: 'success', orientation: currentOrientation as 'white' | 'black', id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);

    drillMoveIndex++;
    updateProgress();
    coach.clearVisuals(engine);
    engine.disableUserMoves();
    
    if (!checkWin()) {
      playOpponent();
    }
  }

  function onToggleCoach() {
    coachHidden = !coachHidden;
    updateCoach();
  }

  function goBack() {
    clearTimer();
    coach.clearVisuals(engine);
    const undone = engine.undoToUserTurn();
    if (!undone) return;

    drillMoveIndex = Math.max(0, drillMoveIndex - undone);
    isSuccess = false;
    isFailed = false;

    updateProgress();
    updateCoach();
  }

  async function goForward() {
    if (isSuccess || isFailed) return;

    const drill = drills[currentDrillIndex];
    if (!drill) return;

    const step = drill.steps[drillMoveIndex];
    if (!step) return;

    const { ok } = engine.playStep(step);
    if (!ok) return;

    await unlockAudio();
    playSound('move');
    drillMoveIndex++;
    updateProgress();

    if (!checkWin()) {
      const nextStep = drill.steps[drillMoveIndex];
      const userColor = drill.orientation || 'white';
      if (nextStep && engine.turn() !== userColor) {
        engine.disableUserMoves();
        playOpponent();
      } else {
        updateCoach();
      }
    }
  }

  function attachHotkeys() {
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;

      if (e.key === 'ArrowLeft') { e.preventDefault(); goBack(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goForward(); }
      else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); resetDrill(); }
      else if (e.key === 'h' || e.key === 'H') { e.preventDefault(); onToggleCoach(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }

  let detachHotkeys: () => void;

  function getNextLevelId(): string | null {
    if (!course) return null;
    const learnLevels = (course.levels ?? []).filter(l => !l.id.includes('practice'));
    const idx = learnLevels.findIndex(l => l.id === levelId);
    return (idx >= 0 && idx + 1 < learnLevels.length) ? learnLevels[idx + 1].id : null;
  }

  function triggerLevelComplete() {
    if (sessionRatingGain === 0) {
      // Already awarded on a previous run — just navigate
      const nextId = getNextLevelId();
      goto(nextId ? `/train/${courseId}/${nextId}` : `/train/${courseId}`);
      return;
    }

    displayGain = 0;
    ratingLineVisible = false;
    flashFadingOut = false;
    showLevelComplete = true;

    const target = sessionRatingGain;
    const duration = 750;
    const startTime = performance.now();

    function tick(now: number) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      displayGain = Math.round(target * eased);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        displayGain = target;
        ratingLineVisible = true;
        setTimeout(() => {
          flashFadingOut = true;
          setTimeout(() => {
            showLevelComplete = false;
            const nextId = getNextLevelId();
            goto(nextId ? `/train/${courseId}/${nextId}` : `/train/${courseId}`);
          }, 350);
        }, 650);
      }
    }
    requestAnimationFrame(tick);
  }

  function calculateAndAwardRating() {
    const awardKey = `ratingAwarded-${courseId}-${levelId}`;
    if (typeof localStorage !== 'undefined' && localStorage.getItem(awardKey)) return;

    const firstAttemptDrills = drills.filter((_, i) => !drillHadError[i]).length;
    const errorDrills = drills.length - firstAttemptDrills;

    // 8 pts for clean first-attempt drills, 1 pt for drills with errors
    const rawGain = firstAttemptDrills * 8 + errorDrills * 1;

    const streak = get(loginStreakStore);
    const multiplier = streak >= 7 ? 1.2 : streak >= 3 ? 1.1 : 1.0;
    const gain = Math.round(rawGain * multiplier);

    sessionRatingGain = gain;
    sessionNewRating = addRatingGain(gain);
    if (typeof localStorage !== 'undefined') localStorage.setItem(awardKey, '1');
  }

  onMount(() => {
    if (notFound) return;
    setLastVisited(`/train/${courseId}/${levelId}`);
    if (isPracticeLevel) return; // Countdown handles its own mount

    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, capture: true });

    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove({ orig, dest }));
    detachHotkeys = attachHotkeys();

    drillHadError = new Array(drills.length).fill(false);
    sessionNewRating = get(playerRating);
    sessionStartTime = Date.now();
    if (drills.length) loadDrill(0);
    else status = 'No drills found for this level.';
  });

  onDestroy(() => {
    if (notFound || isPracticeLevel) return;
    clearTimer();
    detachHotkeys?.();
    engine.destroy();
  });

  afterNavigate(({ from }) => {
    // Skip initial load (handled by onMount) and practice levels
    if (!from) return;
    if (notFound || isPracticeLevel) return;

    drillHadError = new Array(drills.length).fill(false);
    sessionRatingGain = 0;
    sessionNewRating = get(playerRating);
    sessionStartTime = Date.now();
    currentDrillIndex = 0;
    isSuccess = false;
    isFailed = false;
    showLevelComplete = false;
    setLastVisited(`/train/${courseId}/${levelId}`);

    if (drills.length) loadDrill(0);
    else status = 'No drills found for this level.';
  });

  function handleSidebarSelect(drill: any) {
    const index = drills.findIndex((d) => d.id === drill.id);
    if (index !== -1 && index !== currentDrillIndex) {
      loadDrill(index);
    }
  }
</script>

{#if notFound}
  <div class="not-found-container">
    <div class="not-found-inner">
      <div class="not-found-icon">♟</div>
      <h2 class="not-found-title">Level Not Found</h2>
      <p class="not-found-desc">The level <code>{courseId}/{levelId}</code> doesn't exist.</p>
      <a href="/" class="not-found-btn">← Back to Home</a>
    </div>
  </div>
{:else if isPracticeLevel}
  <TimeTrial
    drills={drills}
    courseId={courseId}
    levelId={levelId}
  />
{:else if practiceMode && !isLevelComplete}
  <div class="not-found-container">
    <div class="not-found-inner">
      <div class="not-found-icon">🔒</div>
      <h2 class="not-found-title">Practice Mode Locked</h2>
      <p class="not-found-desc">Complete all drills in this level first to unlock Practice Mode.</p>
      <a href="/train/{courseId}/{levelId}" class="not-found-btn">Back to Level</a>
    </div>
  </div>
{:else}
  <div class="page-container" class:practice-mode={practiceMode}>
    <div class="arena-grid">
      <div class="arena-sidebar">
        <DrillSidebar
          drills={drills}
          currentDrillId={drills[currentDrillIndex]?.id}
          levelTitle={levelTitle}
          onSelect={handleSidebarSelect}
          {practiceMode}
        />
      </div>

      <div class="arena-board-container">
        <div class="progress-bar-wrapper">
          <div class="progress-bar" style="width: {progress}%"></div>
        </div>

        <div class="board-wrapper">
          <div class="board-square" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
            <Board bind:el={boardEl} success={isSuccess} failed={isFailed} />

            {#if moveEffect}
              {@const file = moveEffect.dest.charCodeAt(0) - 97}
              {@const rank = 8 - parseInt(moveEffect.dest[1])}
              {@const x = moveEffect.orientation === 'white' ? file : 7 - file}
              {@const y = moveEffect.orientation === 'white' ? rank : 7 - rank}
              <div class="effect-container" style="left: {x * 12.5}%; top: {y * 12.5}%;">
                <div class="ring-pulse {moveEffect.type}"></div>
              </div>
            {/if}
          </div>
        </div>

        <!-- Mobile-only controls below the board -->
        <div class="mobile-controls">
          <a href="/train/{courseId}" class="mob-icon-btn" title="Back to Menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          </a>
          {#if isSuccess}
            <button class="mob-btn-next" on:click={nextDrill}>
              Next Drill
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          {:else if isFailed}
            <button class="mob-btn-retry" on:click={retryStep}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4"/></svg>
              Try Again
            </button>
            <button class="mob-icon-btn" on:click={resetDrill} title="Reset">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
          {:else}
            <div class="mob-left">
              <button class="mob-icon-btn" class:active={coachHidden} on:click={onToggleCoach} title={coachHidden ? 'Show help' : 'Hide help'}>
                {#if coachHidden}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                {:else}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                {/if}
              </button>
              <button class="mob-icon-btn" on:click={resetDrill} title="Reset">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              </button>
            </div>
            <div class="mob-nav">
              <button class="mob-nav-btn" aria-label="Previous move" on:click={goBack} disabled={drillMoveIndex === 0}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button class="mob-nav-btn" aria-label="Next move" on:click={goForward} disabled={isSuccess}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          {/if}
        </div>
      </div>

      <div class="arena-panel">
        <CoachPanel
          {status}
          {streak}
          isShaking={isShaking}
          isSuccess={isSuccess}
          isFailed={isFailed}
          drillName={drills[currentDrillIndex]?.name || 'Loading...'}
          drillIndex={currentDrillIndex}
          drillMoveIndex={drillMoveIndex}
          {coachHidden}
          {practiceMode}
          onToggleCoach={onToggleCoach}
          onReset={resetDrill}
          onRetry={retryStep}
          onBack={goBack}
          onForward={goForward}
          onNext={nextDrill}
        />
      </div>
    </div>
  </div>

  {#if showLevelComplete}
    <div class="flash-overlay" class:fading={flashFadingOut}>
      <p class="flash-label">Level Complete</p>
      <div class="flash-gain">+{displayGain}<span class="flash-star"> ★</span></div>
      <p class="flash-rating" class:visible={ratingLineVisible}>
        Rating <span class="flash-rating-num">{sessionNewRating}</span>
      </p>
    </div>
  {/if}
{/if}

<style>
  .page-container {
    min-height: 100vh;
    background: #0a0a09;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .arena-grid {
    display: grid;
    grid-template-columns: 260px auto 420px;
    background: #262421;
    border-radius: 4px;
    overflow: hidden;
  }
.arena-sidebar { height: 85vh; overflow-y: auto; }
  .arena-board-container { background: #161512; width: 85vh; height: 85vh; display: flex; flex-direction: column; }
  .progress-bar-wrapper { width: 100%; height: 6px; background: #222; flex-shrink: 0; }
  .progress-bar { height: 100%; background: #44cc44; transition: width 0.3s ease; }
  .board-wrapper { flex: 1; padding: 20px 24px 0; display: flex; align-items: center; justify-content: center; min-height: 0; }
  .board-square { height: 100%; aspect-ratio: 1/1; position: relative; }
  .arena-panel { background: #161512; padding: 20px; }

  .board-hints {
    flex-shrink: 0;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #444;
    font-size: 0.72rem;
    letter-spacing: 0.3px;
    gap: 4px;
  }


  .effect-container { position: absolute; width: 12.5%; height: 12.5%; z-index: 100; pointer-events: none; }
  .ring-pulse { width: 100%; height: 100%; border-radius: 50%; animation: ringExpand 0.5s forwards; }
  .ring-pulse.success { border: 4px solid #44cc44; }
  .ring-pulse.error { border: 4px solid #ef4444; }

  @keyframes ringExpand { 0% { transform: scale(0.8); opacity: 1; } 100% { transform: scale(1.6); opacity: 0; } }

  /* Flash overlay */
  .flash-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.93);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 200;
    gap: 4px;
    animation: flashFadeIn 0.2s ease-out forwards;
    pointer-events: none;
  }
  .flash-overlay.fading { animation: flashFadeOut 0.35s ease-in forwards; }
  @keyframes flashFadeIn  { from { opacity: 0; } to { opacity: 1; } }
  @keyframes flashFadeOut { from { opacity: 1; } to { opacity: 0; } }

  .flash-label {
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 5px;
    color: #444;
    text-transform: uppercase;
    margin: 0 0 8px;
  }
  .flash-gain {
    font-size: 7rem;
    font-weight: 900;
    color: #f5c542;
    line-height: 1;
    letter-spacing: -4px;
    text-shadow: 0 0 50px rgba(245, 197, 66, 0.55), 0 0 100px rgba(245, 197, 66, 0.25);
  }
  .flash-star { font-size: 4rem; letter-spacing: 0; vertical-align: middle; }
  .flash-rating {
    font-size: 0.85rem;
    font-weight: 600;
    color: transparent;
    margin: 12px 0 0;
    transition: color 0.5s ease;
  }
  .flash-rating.visible { color: #666; }
  .flash-rating-num { color: #44cc44; font-weight: 800; }

  /* RESPONSIVE */

  /* Tablet: sidebar + board on top row, panel full-width below */
  @media (max-width: 1200px) {
    .page-container { align-items: flex-start; padding: 0; }
    .arena-grid {
      grid-template-columns: 220px 1fr;
      grid-template-rows: auto auto;
      width: 100vw;
      min-height: 100vh;
      border-radius: 0;
    }
    .arena-grid.practice-layout { grid-template-columns: 220px 1fr; }
    .arena-sidebar { grid-column: 1; grid-row: 1 / 3; height: 100vh; }
    .arena-board-container { grid-column: 2; grid-row: 1; width: 100%; height: auto; aspect-ratio: 1 / 1; }
    .arena-panel {
      grid-column: 2;
      grid-row: 2;
      padding: 16px 20px;
    }
    .arena-panel :global(.coach-panel) { height: auto; max-height: none; }
  }

  /* Mobile controls (hidden on desktop) */
  .mobile-controls { display: none; }

  /* Mobile: coach text → board → controls */
  @media (max-width: 700px) {
    .page-container { align-items: flex-start; }
    .arena-grid {
      grid-template-columns: 1fr;
      grid-template-rows: auto auto;
      width: 100vw;
      border-radius: 0;
    }
    /* Hide sidebar entirely on mobile */
    .arena-sidebar { display: none; }
    /* Coach panel goes first */
    .arena-panel {
      grid-column: 1;
      grid-row: 1;
      padding: 0;
      background: #161512;
    }
    .arena-panel :global(.coach-panel) { height: auto; max-height: none; max-width: 100%; }
    /* Board goes second */
    .arena-board-container {
      grid-column: 1;
      grid-row: 2;
      width: 100vw;
      height: auto;
    }
    /* Make the board-wrapper itself square so controls sit below */
    .board-wrapper {
      flex: none;
      width: 100vw;
      aspect-ratio: 1 / 1;
      padding: 8px 8px 0;
      min-height: unset;
    }
    .board-square { width: 100%; height: 100%; }
    /* Hide keyboard hints — replaced by mobile-controls */
    .board-hints { display: none; }
    /* Progress bar stays but slim */
    .progress-bar-wrapper { height: 4px; }
    /* Show mobile controls */
    .mobile-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      background: #161512;
      border-top: 1px solid #2a2928;
      gap: 10px;
    }
    .mob-left { display: flex; gap: 10px; }
    .mob-nav { display: flex; gap: 8px; }
    .mob-icon-btn {
      background: #252422; border: 1px solid #333; color: #999;
      width: 44px; height: 44px; border-radius: 10px;
      display: grid; place-items: center; cursor: pointer; transition: all 0.15s;
      text-decoration: none; flex-shrink: 0;
    }
    .mob-icon-btn:hover, .mob-icon-btn:active { background: #333; color: #fff; }
    .mob-icon-btn.used { opacity: 0.3; cursor: not-allowed; }
    .mob-nav-btn {
      background: #252422; border: 1px solid #333; color: #ccc;
      width: 48px; height: 44px; border-radius: 10px;
      display: grid; place-items: center; cursor: pointer; transition: all 0.15s;
    }
    .mob-nav-btn:disabled { opacity: 0.3; cursor: default; }
    .mob-nav-btn:not(:disabled):active { background: #333; color: #fff; }
    .mob-btn-next {
      flex: 1; background: #44cc44; color: #000; border: none;
      padding: 12px 16px; border-radius: 10px; font-weight: 800; font-size: 0.95rem;
      display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;
    }
    .mob-btn-retry {
      flex: 1; background: #ef4444; color: #fff; border: none;
      padding: 12px 16px; border-radius: 10px; font-weight: 800; font-size: 0.95rem;
      display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;
    }
  }

  /* NOT FOUND */
  .not-found-container {
    min-height: 100vh;
    background: #161512;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .not-found-inner {
    text-align: center;
    padding: 48px;
  }
  .not-found-icon { font-size: 4rem; margin-bottom: 24px; opacity: 0.4; }
  .not-found-title { font-size: 2rem; font-weight: 900; color: #fff; margin: 0 0 12px; }
  .not-found-desc { color: #666; font-size: 1rem; margin: 0 0 32px; }
  .not-found-desc code { background: #1e1d1b; border: 1px solid #333; border-radius: 4px; padding: 2px 8px; color: #aaa; font-size: 0.9rem; }
  .not-found-btn {
    display: inline-block;
    background: #44cc44;
    color: #000;
    font-weight: 800;
    font-size: 1rem;
    padding: 14px 28px;
    border-radius: 10px;
    text-decoration: none;
    transition: all 0.2s;
  }
  .not-found-btn:hover { background: #55dd55; transform: translateY(-2px); }
</style>