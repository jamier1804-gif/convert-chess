<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { useBack } from '$lib/utils/backNav';
  import Navbar from '$lib/components/Navbar.svelte';

  import Board from '$lib/components/Board.svelte';

  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  import { getTodaysDrill, todayUTC } from '$lib/data/dailyPuzzles';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { triggerWinConfetti } from '$lib/confetti';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import { recordDailyPuzzleSolve } from '$lib/utils/dailyPuzzleStats';
  import { loginDates, pieceSet, boardTheme, puzzleStreak as puzzleStreakStore } from '$lib/stores/progress';
  import { currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { get } from 'svelte/store';

  // ── Drill & date state ────────────────────────────────────────────────────
  const drill = getTodaysDrill();
  const dateKey = todayUTC();
  const lsKey = `dailyPuzzle-${dateKey}`;

  const goBack = useBack();

  // ── Trainer state ─────────────────────────────────────────────────────────
  let boardEl: HTMLDivElement | null = null;
  let isShaking = false;
  let isSuccess = false;
  let isFailed = false;
  let failedAtLeastOnce = false;
  let hintUsed = false;    // took ANY hint this puzzle → disqualifies "first try"
  let hintLevel = 0;       // 0 none · 1 piece highlighted · 2 full move shown
  let drillMoveIndex = 0;
  let opponentTimer: ReturnType<typeof setTimeout> | undefined;
  let moveEffect: { dest: string; type: 'success' | 'error'; orientation: 'white' | 'black'; id: number } | null = null;

  // ── Post-solve UI ─────────────────────────────────────────────────────────
  let pct: number | null = null;
  let puzzleStreak = 0;
  let alreadySolved = false;
  let resultRecorded = false;

  const engine = createTrainerEngine();

  // ── Helpers ───────────────────────────────────────────────────────────────
  function clearTimer() {
    if (opponentTimer) clearTimeout(opponentTimer);
    opponentTimer = undefined;
  }

  function onHint() {
    const step = drill.steps[drillMoveIndex];
    if (!step) return;
    const resolved = engine.resolveStepMove(step);
    if (!resolved) return;
    hintUsed = true;
    // Escalating help: first click just shows WHICH piece to move (a nudge);
    // click again (or keep struggling) and it draws the full move.
    hintLevel = Math.min(hintLevel + 1, 2);
    if (hintLevel === 1) {
      engine.setAutoArrowsAndSquares([], [{ square: resolved.from, brush: 'y' }]);
    } else {
      engine.setAutoArrowsAndSquares([], []);
      engine.drawArrow(resolved.from, resolved.to);
      setTimeout(() => engine.clearShapes(), 3000);
    }
  }

  function loadDrill() {
    clearTimer();
    isSuccess = false;
    isFailed = false;
    isShaking = false;
    failedAtLeastOnce = false;
    hintUsed = false;
    hintLevel = 0;
    drillMoveIndex = 0;

    engine.setOrientation(drill.orientation || 'white');
    engine.loadFen(drill.fen);
    engine.syncBoard();
    // No arrows or shapes — pure puzzle
    engine.setAutoArrowsAndSquares([], []);

    if (drill.steps[0]?.auto) playOpponent();
  }

  function resetDrill() {
    loadDrill();
  }

  function retryStep() {
    isFailed = false;
    engine.revertToCurrent();
    engine.setAutoArrowsAndSquares([], []);
  }

  async function rejectMove(dest: string) {
    await unlockAudio();
    playSound('fail');
    isFailed = true;
    isShaking = true;
    if (!failedAtLeastOnce && !alreadySolved && !resultRecorded) {
      resultRecorded = true;
      fetch('/api/daily-puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateKey, correct: false }),
      }).catch(() => {});
    }
    failedAtLeastOnce = true;
    setTimeout(() => { isShaking = false; }, 500);

    const orientation = drill.orientation || 'white';
    moveEffect = { dest, type: 'error', orientation: orientation as 'white' | 'black', id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);
    setTimeout(() => { retryStep(); }, 650);
  }

  function checkWin(): boolean {
    if (drillMoveIndex >= drill.steps.length) {
      unlockAudio();
      playSound('success');
      triggerWinConfetti();
      isSuccess = true;

      clearTimer();
      engine.setAutoArrowsAndSquares([], []);
      engine.lockBoard();

      // Celebrate level-ups / achievements once the solve is recorded server-side
      // (the puzzle count XP is computed from the DB, so wait for the write).
      void markSolved().then(() => syncXpAndCelebrate());
      return true;
    }
    return false;
  }

  function playOpponent() {
    clearTimer();
    opponentTimer = setTimeout(async () => {
      const step = drill.steps[drillMoveIndex];
      if (!step) return;

      const { ok, capture } = engine.playStep(step);
      if (!ok) return;

      await unlockAudio();
      playSound(capture ? 'capture' : 'move');
      drillMoveIndex++;

      if (drill.steps[drillMoveIndex]?.auto) {
        playOpponent();
      } else {
        checkWin();
      }
    }, 400);
  }

  async function onUserMove(detail: { orig: string; dest: string }) {
    if (isFailed || isSuccess) return;

    const step = drill.steps[drillMoveIndex];
    if (!step) return;

    const { ok, capture } = engine.tryUserMove(detail.orig, detail.dest, step);
    if (!ok) {
      await rejectMove(detail.dest);
      return;
    }

    await unlockAudio();
    playSound(capture ? 'capture' : 'move');

    const orientation = drill.orientation || 'white';
    moveEffect = { dest: detail.dest, type: 'success', orientation: orientation as 'white' | 'black', id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);

    drillMoveIndex++;
    engine.setAutoArrowsAndSquares([], []);
    engine.disableUserMoves();

    if (!checkWin()) playOpponent();
  }

  // ── Solve tracking ────────────────────────────────────────────────────────
  function loadPuzzleStreak(): number {
    const last = localStorage.getItem('lastPuzzleDate');
    const stored = parseInt(localStorage.getItem('puzzleStreak') || '0');
    if (!last) return 0;
    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yKey = `${yesterday.getUTCFullYear()}-${String(yesterday.getUTCMonth() + 1).padStart(2, '0')}-${String(yesterday.getUTCDate()).padStart(2, '0')}`;
    if (last === dateKey || last === yKey) return stored;
    const diff = (new Date(dateKey).getTime() - new Date(last).getTime()) / 86_400_000;
    return diff <= 2 ? stored : 0;
  }

  async function markSolved() {
    if (!browser) return;
    const wasAlreadySolved = localStorage.getItem(lsKey) === 'solved';
    // First-try = solved with no wrong move and no hint. Recorded once per day,
    // both locally (guest/offline fallback) and server-side (cross-device).
    const firstTry = !failedAtLeastOnce && !hintUsed;
    if (!wasAlreadySolved) {
      recordDailyPuzzleSolve(dateKey, firstTry);
    }
    const current = loadPuzzleStreak();

    // Optimistic local update so the UI shows the new streak before the
    // server round-trip lands. The DB response will overwrite this if the
    // user is signed in.
    if (!wasAlreadySolved) {
      const optimistic = current + 1;
      localStorage.setItem('lastPuzzleDate', dateKey);
      puzzleStreak = optimistic;
      puzzleStreakStore.set(optimistic);
    } else {
      puzzleStreak = current;
      puzzleStreakStore.set(current);
    }

    localStorage.setItem(lsKey, 'solved');

    loginDates.update(dates => {
      const today = new Date().toDateString();
      if (!dates.includes(today)) return [...dates, today];
      return dates;
    });

    if (!wasAlreadySolved && !resultRecorded) {
      resultRecorded = true;
      // Fire-and-await the two writes in parallel: the global aggregate
      // (anonymous) and, if signed in, the per-user solve which returns
      // the authoritative streak.
      const signedIn = !!get(currentUser)?.id;
      const aggregate = fetch('/api/daily-puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateKey, correct: true }),
      }).then(r => r.ok ? r.json() : null).catch(() => null);

      const userSolve = signedIn
        ? authedFetch('/api/daily-puzzle/streak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date: dateKey, firstTry }),
          }).then(r => r.ok ? r.json() : null).catch(() => null)
        : Promise.resolve(null);

      const [aggData, streakData] = await Promise.all([aggregate, userSolve]);
      if (aggData?.pct != null) pct = aggData.pct;
      if (typeof streakData?.streak === 'number') {
        puzzleStreak = streakData.streak;
        puzzleStreakStore.set(streakData.streak);
      }
    }
  }

  // ── Hotkeys ───────────────────────────────────────────────────────────────
  function attachHotkeys() {
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); resetDrill(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }

  let detachHotkeys: () => void;

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  onMount(async () => {
    alreadySolved = localStorage.getItem(lsKey) === 'solved';
    // Show the localStorage streak immediately. If the user is signed in
    // the server's value will overwrite it once the streak fetch lands.
    puzzleStreak = loadPuzzleStreak();

    const signedIn = !!get(currentUser)?.id;

    try {
      const [pctRes, streakRes] = await Promise.all([
        fetch(`/api/daily-puzzle?date=${dateKey}`),
        signedIn ? authedFetch('/api/daily-puzzle/streak') : Promise.resolve(null),
      ]);
      if (pctRes.ok) {
        const data = await pctRes.json();
        pct = data.pct;
      }
      if (streakRes && streakRes.ok) {
        const data = await streakRes.json();
        if (typeof data.streak === 'number') {
          puzzleStreak = data.streak;
          puzzleStreakStore.set(data.streak);
          if (data.lastSolvedDate) localStorage.setItem('lastPuzzleDate', data.lastSolvedDate);
        }
      }
    } catch { /* non-critical */ }

    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, capture: true });

    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove({ orig, dest }));
    detachHotkeys = attachHotkeys();
    loadDrill();
  });

  onDestroy(() => {
    clearTimer();
    detachHotkeys?.();
    engine.destroy();
  });
</script>

<div class="page-container">
  <Navbar />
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
    </div>

    <!-- Right panel -->
    <div class="arena-panel">
      <div class="panel-top">
        <div class="panel-top-right">
          <span class="header-label">Daily Puzzle</span>
          <span class="header-date">{dateKey}</span>
        </div>
      </div>

      {#if pct !== null}
        <span class="solve-pct-pill">{pct}% solved this puzzle</span>
      {/if}

      {#if isSuccess}
        <div class="solved-panel">
          <div class="solved-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="20" height="20"><polyline points="20 6 9 17 4 12"/></svg>
            Puzzle Solved!
          </div>
          {#if pct !== null}
            <p class="solved-pct"><strong>{pct}%</strong> of players solved it first try.</p>
          {/if}
          {#if puzzleStreak > 0}
            <div class="solved-streak">
              <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.2-2.2.6-3.3.7.3 1.2.9 1.9 1.8z" fill="#f5c542" stroke="#f5c542"/></svg>
              <span>Puzzle streak: <strong>{puzzleStreak}</strong></span>
            </div>
          {/if}
          <p class="solved-return">Come back tomorrow for the next puzzle.</p>
          <a href="/" class="solved-home-btn" on:click={goBack}>← Back to Home</a>
        </div>
      {:else}
        <div class="puzzle-prompt">
          <p class="prompt-color">{drill.orientation === 'black' ? 'Black' : 'White'} to move</p>
          <p class="prompt-heading">Find the best move</p>

          <div class="prompt-actions">
            <button class="btn-reset" on:click={resetDrill}>Reset</button>
          </div>
          {#if failedAtLeastOnce}
            <button class="btn-hint" on:click={onHint}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              {hintLevel >= 1 ? 'Show me the move' : 'Stuck? Get a hint'}
            </button>
          {/if}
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
  .arena-grid { margin: auto; } /* center below the top navbar */

  /* Panel top */
  .panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid #1e1e1c;
  }
  .panel-top-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
  }

  .header-label {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #44cc44;
  }
  .header-date {
    font-size: 0.7rem;
    color: #555;
  }

  .solve-pct-pill {
    font-size: 0.75rem;
    color: #888;
    background: rgba(255,255,255,0.05);
    padding: 5px 10px;
    border-radius: 12px;
    align-self: flex-start;
  }

  /* Card-framed layout (matches the other minigames) */
  .arena-grid {
    display: grid;
    grid-template-columns: auto 380px;
    background: #262421;
    border-radius: 4px;
    overflow: hidden;
  }

  .arena-board-container {
    background: #161512;
    width: 85vh;
    height: 85vh;
    display: flex;
    flex-direction: column;
  }

  .board-wrapper {
    flex: 1;
    padding: 20px 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  .board-square {
    height: 100%;
    aspect-ratio: 1 / 1;
    position: relative;
  }

  /* Move effect rings */
  .effect-container {
    position: absolute;
    width: 12.5%;
    height: 12.5%;
    pointer-events: none;
    z-index: 10;
  }

  .ring-pulse {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    animation: ring-out 0.55s ease-out forwards;
  }

  .ring-pulse.success { border: 3px solid #44cc44; }
  .ring-pulse.error   { border: 3px solid #ef4444; }

  @keyframes ring-out {
    0%   { transform: scale(0.4); opacity: 1; }
    100% { transform: scale(1.4); opacity: 0; }
  }

  /* Right panel */
  .arena-panel {
    background: #161512;
    display: flex;
    flex-direction: column;
    padding: 20px;
    gap: 14px;
    overflow-y: auto;
    height: 85vh;
  }

  /* Prompt */
  .puzzle-prompt {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .prompt-color {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #555;
    margin: 0;
  }

  .prompt-heading {
    font-size: 1.25rem;
    font-weight: 700;
    color: #fff;
    margin: 0 0 16px;
  }

  .prompt-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

.btn-reset {
    padding: 8px 16px;
    border-radius: 8px;
    border: 1px solid #2a2a2a;
    background: #1a1a1a;
    color: #aaa;
    font-weight: 600;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  .btn-reset:hover { background: #222; color: #fff; }

  .btn-hint {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    padding: 8px 16px;
    border-radius: 8px;
    border: 1px solid rgba(245, 197, 66, 0.3);
    background: rgba(245, 197, 66, 0.08);
    color: #f5c542;
    font-weight: 600;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .btn-hint:hover { background: rgba(245, 197, 66, 0.15); border-color: rgba(245, 197, 66, 0.5); }

  /* Solved card */
  .solved-panel {
    padding: 20px;
    background: rgba(68,204,68,0.06);
    border: 1px solid rgba(68,204,68,0.2);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .solved-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1rem;
    font-weight: 700;
    color: #44cc44;
  }

  .solved-pct {
    font-size: 0.82rem;
    color: #aaa;
    margin: 0;
  }

  .solved-streak {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.82rem;
    color: #ccc;
  }

  .solved-return {
    font-size: 0.78rem;
    color: #666;
    margin: 0;
  }

  .solved-home-btn {
    display: inline-flex;
    align-items: center;
    background: #44cc44;
    color: #000;
    font-weight: 700;
    font-size: 0.82rem;
    padding: 8px 16px;
    border-radius: 8px;
    text-decoration: none;
    align-self: flex-start;
    transition: background 0.2s;
  }
  .solved-home-btn:hover { background: #5ddd5d; }

  /* Responsive: stack panel under board */
  @media (max-width: 900px) {
    .page-container { align-items: flex-start; padding: 12px 0; }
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
    }
    .arena-panel {
      height: auto;
      max-height: none;
    }
  }
</style>
