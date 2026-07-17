<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { syncXpAndCelebrateThrottled } from '$lib/utils/xpSync';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { supabase } from '$lib/supabase';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme, addRatingGain } from '$lib/stores/progress';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  interface PERow {
    id: number;
    fen: string;
    eval_cp: number;
    side: 'white' | 'black' | 'equal';
    magnitude: 'equal' | 'slight' | 'clear' | 'winning';
    reason: string;
    correct_option: string;
    wrong_option_1: string;
    wrong_option_2: string;
    wrong_option_3: string;
    difficulty: number;
    source_puzzle_id: string;
  }

  let drills: PERow[] = [];
  let currentIndex = 0;
  let loading = true;
  let loadError = '';

  type Phase = 'question' | 'reason' | 'result';
  let phase: Phase = 'question';
  let step1Correct = false;
  let step2Correct = false;
  let selectedSide: 'white' | 'black' | 'equal' | null = null;
  let selectedReason: string | null = null;
  let reasonOptions: string[] = [];
  let sideToMove: 'white' | 'black' = 'white';

  // Reason pools for step-2 distractors
  const REASON_POOL = [
    'material advantage', 'passed pawn', 'king safety',
    'pawn structure', 'piece activity', 'space advantage', 'development lead',
  ];
  const EQUAL_REASON_POOL = [
    'balanced material', 'drawn endgame', 'symmetric position', 'mutual chances',
  ];

  // Stats
  let streak = 0;
  let correctCount = 0; // fully correct drills (both steps)
  let totalCount = 0;
  $: accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  function awardRating(delta: number) {
    addRatingGain(delta);
  }

  function savePeStat(evalCorrect: boolean, fullyCorrect: boolean, side: 'white' | 'black' | 'equal', newStreak: number) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('pe-stats');
    const s = raw ? JSON.parse(raw) : {
      totalPlayed: 0, evalCorrect: 0, fullyCorrect: 0, bestStreak: 0,
      whiteCorrect: 0, whiteTotal: 0,
      blackCorrect: 0, blackTotal: 0,
      equalCorrect: 0, equalTotal: 0,
    };
    s.totalPlayed++;
    if (evalCorrect) s.evalCorrect++;
    if (fullyCorrect) {
      s.fullyCorrect++;
      if (newStreak > (s.bestStreak ?? 0)) s.bestStreak = newStreak;
    }
    if (side === 'white') { s.whiteTotal++; if (evalCorrect) s.whiteCorrect++; }
    else if (side === 'black') { s.blackTotal++; if (evalCorrect) s.blackCorrect++; }
    else { s.equalTotal++; if (evalCorrect) s.equalCorrect++; }
    localStorage.setItem('pe-stats', JSON.stringify(s));
    syncXpAndCelebrateThrottled();
  }

  // Eval bar
  let evalBarHeightPct = 50; // animated black portion from top

  function animateEvalBar(targetPct: number) {
    evalBarHeightPct = 50;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        evalBarHeightPct = targetPct;
      });
    });
  }

  // Board
  let boardEl: HTMLDivElement | null = null;
  let isSuccess = false;
  let isFailed = false;

  const engine = createTrainerEngine();

  $: drill = drills[currentIndex] ?? null;

  $: evalBarTargetPct = drill
    ? Math.max(5, Math.min(95, 50 - drill.eval_cp / 20))
    : 50;

  $: evalCpLabel = drill
    ? (drill.eval_cp > 0 ? `+${drill.eval_cp}` : `${drill.eval_cp}`) + ' cp'
    : '';

  async function loadDrills() {
    loading = true;
    loadError = '';

    const countRes = await supabase
      .from('position_eval_drills')
      .select('*', { count: 'exact', head: true });

    const total = countRes.count ?? 0;
    const offset = Math.floor(Math.random() * Math.max(1, total - 30));
    const res = await supabase
      .from('position_eval_drills')
      .select('*')
      .range(offset, offset + 29);

    if (res.error || !res.data?.length) {
      loadError = 'Failed to load drills.';
      loading = false;
      return;
    }

    drills = (res.data as PERow[]).sort(() => Math.random() - 0.5);
    currentIndex = 0;
    loading = false;
    showDrill(0);
  }

  function buildReasonOptions(d: PERow): string[] {
    // Pick 3 wrong reasons from the appropriate pool, then shuffle with the correct one.
    const pool = d.side === 'equal' ? EQUAL_REASON_POOL : REASON_POOL;
    const wrongs = pool.filter((r) => r !== d.reason);
    // Fisher–Yates and take 3.
    for (let i = wrongs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongs[i], wrongs[j]] = [wrongs[j], wrongs[i]];
    }
    const opts = [d.reason, ...wrongs.slice(0, 3)];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }

  function showDrill(index: number) {
    const d = drills[index];
    if (!d) return;

    phase = 'question';
    step1Correct = false;
    step2Correct = false;
    selectedSide = null;
    selectedReason = null;
    isSuccess = false;
    isFailed = false;
    evalBarHeightPct = 50;

    const fenParts = d.fen.split(' ');
    sideToMove = fenParts[1] === 'b' ? 'black' : 'white';

    reasonOptions = buildReasonOptions(d);

    engine.setOrientation('white');
    engine.loadFen(d.fen);
    engine.setAutoArrowsAndSquares([], []);
    engine.disableUserMoves();
    engine.syncBoard();
  }

  function onSideAnswer(side: 'white' | 'black' | 'equal') {
    if (!drill || phase !== 'question') return;
    selectedSide = side;
    totalCount++;

    if (side === drill.side) {
      step1Correct = true;
      unlockAudio();
      playSound('success');
      phase = 'reason';
    } else {
      step1Correct = false;
      streak = 0;
      awardRating(-1);
      unlockAudio();
      playSound('fail');
      isFailed = true;
      phase = 'result';
      animateEvalBar(evalBarTargetPct);
      savePeStat(false, false, drill.side, streak);
    }
  }

  function onReasonAnswer(reason: string) {
    if (!drill || phase !== 'reason') return;
    selectedReason = reason;

    if (reason === drill.reason) {
      step2Correct = true;
      streak++;
      correctCount++;
      awardRating(2);
      isSuccess = true;
      unlockAudio();
      playSound('success');
    } else {
      step2Correct = false;
      streak = 0;
      awardRating(1); // step 1 was right — still partial credit
      unlockAudio();
      playSound('fail');
    }

    phase = 'result';
    animateEvalBar(evalBarTargetPct);
    savePeStat(true, step2Correct, drill.side, streak);
  }

  function nextDrill() {
    if (currentIndex + 1 >= drills.length) {
      loadDrills();
    } else {
      currentIndex++;
      showDrill(currentIndex);
    }
  }

  onMount(async () => {
    window.addEventListener('pointerdown', () => unlockAudio(), { once: true, capture: true });
    engine.mount(boardEl!, () => {});
    await loadDrills();
  });

  onDestroy(() => {
    engine.destroy();
  });
</script>

<div class="page-container">
  <Navbar />
  <div class="arena-grid">
    <!-- Board column -->
    <div class="arena-board-container">
      <div class="board-with-eval">
        <!-- Vertical eval bar — visible in result phase only -->
        <div class="eval-bar-wrap" class:visible={phase === 'result'}>
          <div class="eval-bar-track">
            <div class="eval-bar-fill-black" style="height: {evalBarHeightPct}%"></div>
          </div>
          <div class="eval-bar-cp">{evalCpLabel}</div>
        </div>

        <div class="board-wrapper">
          <div
            class="board-square"
            class:pieces-custom={$pieceSet === 'custom'}
            class:board-brown={$boardTheme === 'brown'}
            class:board-blue={$boardTheme === 'blue'}
            class:board-pink={$boardTheme === 'pink'}
          >
            <Board bind:el={boardEl} success={isSuccess} failed={isFailed} />
          </div>
        </div>
      </div>
    </div>

    <!-- Panel column -->
    <div class="arena-panel">
      <div class="panel-top">
        <span class="header-label">Position Evaluation</span>
      </div>

      {#if !loading && drill}
        <span class="turn-indicator">
          <span class="turn-dot" class:turn-white={sideToMove === 'white'} class:turn-black={sideToMove === 'black'}></span>
          {sideToMove === 'white' ? 'White to move' : 'Black to move'}
        </span>
      {/if}

      <div class="board-stats">
        <span class="board-stat-streak" class:streak-cold={streak === 0}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C12 2 7 8 7 13a5 5 0 0010 0c0-5-5-11-5-11z" fill="#ff6b1a" opacity="0.9"/>
            <path d="M12 7C12 7 9 11 9 13.5a3 3 0 006 0C15 11 12 7 12 7z" fill="#f5c542" opacity="0.85"/>
            <path d="M12 11c0 0-1 1.5-1 2.5a1 1 0 002 0C13 12.5 12 11 12 11z" fill="#fff" opacity="0.7"/>
          </svg>
          {streak}
        </span>
      </div>

      {#if loading}
        <div class="panel-loading">
          <div class="loading-spinner"></div>
          <span>Loading drills…</span>
        </div>
      {:else if loadError}
        <div class="panel-error">
          <p>{loadError}</p>
          <button class="btn-retry" on:click={loadDrills}>Try again</button>
        </div>
      {:else if drill}

        <!-- ── STEP 1: Who's better? ───────────────────────────── -->
        {#if phase === 'question'}
          <div class="question-section">
            <p class="question-heading">Who stands better?</p>
            <div class="option-buttons">
              <button class="option-btn" on:click={() => onSideAnswer('white')}>White is better</button>
              <button class="option-btn" on:click={() => onSideAnswer('equal')}>Equal</button>
              <button class="option-btn" on:click={() => onSideAnswer('black')}>Black is better</button>
            </div>
          </div>

        <!-- ── STEP 2: Why? ────────────────────────────────────── -->
        {:else if phase === 'reason'}
          <div class="question-section">
            <div class="step1-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>
              Correct eval
            </div>
            <p class="question-heading">
              {drill.side === 'equal' ? 'What best describes this position?' :
               drill.side === 'white' ? 'Why does White stand better?' :
               'Why does Black stand better?'}
            </p>
            <div class="option-buttons">
              {#each reasonOptions as reason}
                <button class="option-btn" on:click={() => onReasonAnswer(reason)}>{reason}</button>
              {/each}
            </div>
          </div>

        <!-- ── RESULT ──────────────────────────────────────────── -->
        {:else if phase === 'result'}
          <div class="result-section">
            {#if step1Correct && step2Correct}
              <div class="result-card correct">
                <div class="result-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                  Correct! +2
                </div>
                <p class="result-detail">{drill.correct_option}</p>
              </div>
            {:else if step1Correct}
              <div class="result-card partial">
                <div class="result-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                  Eval right, reason missed. +1
                </div>
                <p class="result-detail">Correct: <strong>{drill.correct_option}</strong></p>
                {#if selectedReason}
                  <p class="result-wrong-reason">You picked: {selectedReason}</p>
                {/if}
              </div>
            {:else}
              <div class="result-card wrong">
                <div class="result-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  Wrong evaluation
                </div>
                <p class="result-detail">Correct: <strong>{drill.correct_option}</strong></p>
              </div>
            {/if}

            <!-- Eval bar reveal -->
            <div class="result-eval-row">
              <div class="result-eval-bar-wrap">
                <div class="result-eval-bar-label result-eval-label-white">White</div>
                <div class="result-eval-bar-track">
                  <div class="result-eval-bar-black" style="width: {100 - evalBarHeightPct}%"></div>
                  <div class="result-eval-bar-white" style="width: {evalBarHeightPct}%"></div>
                </div>
                <div class="result-eval-bar-label result-eval-label-black">Black</div>
              </div>
              <div class="result-eval-cp">{evalCpLabel}</div>
            </div>

            <button class="btn-next" on:click={nextDrill}>
              Next drill
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        {/if}

        <!-- Stats footer -->
        <div class="stats-footer">
          <span class="stats-score">{correctCount}/{totalCount}</span>
          {#if totalCount > 0}
            <span class="stats-pct">({accuracy}%)</span>
          {/if}
          <span class="stats-progress">Drill {currentIndex + 1} of {drills.length}</span>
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

  .header-label {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #60a5fa;
  }

  /* ── Layout (matches curriculum's centred card) ────────────────── */
  .arena-grid {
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

  /* Board + eval bar side by side, scaled to fit the 85vh container */
  .board-with-eval {
    display: flex;
    align-items: stretch;
    gap: 10px;
    height: 100%;
  }

  /* ── Panel top (mode label) ────────────────────────────────────── */
  .panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid #1e1e1c;
  }

  .eval-bar-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 18px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s;
  }
  .eval-bar-wrap.visible {
    opacity: 1;
    pointer-events: auto;
  }

  .eval-bar-track {
    flex: 1;
    background: #f0ede8;
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 200px;
    border: 1px solid #2a2a28;
  }

  .eval-bar-fill-black {
    background: #1a1a18;
    width: 100%;
    transition: height 0.7s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .eval-bar-cp {
    font-size: 0.6rem;
    font-weight: 700;
    color: #555;
    white-space: nowrap;
    writing-mode: vertical-rl;
    text-orientation: mixed;
    transform: rotate(180deg);
  }

  .board-wrapper {
    flex: 1;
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

  /* ── Stats row (streak + rating) ──────────────────────────────── */
  .board-stats {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 16px;
    padding: 4px 0;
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

  /* ── Loading / Error ─────────────────────────────────────────────── */
  .panel-loading {
    display: flex;
    align-items: center;
    gap: 12px;
    color: #555;
    font-size: 0.85rem;
    padding: 8px 0;
  }

  .loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #222;
    border-top-color: #60a5fa;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .panel-error {
    display: flex;
    flex-direction: column;
    gap: 12px;
    color: #888;
    font-size: 0.85rem;
  }

  .btn-retry {
    padding: 8px 18px;
    background: #1a1a1a;
    border: 1px solid #2a2a2a;
    border-radius: 8px;
    color: #ccc;
    font-weight: 600;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
    align-self: flex-start;
  }
  .btn-retry:hover { background: #222; color: #fff; }

  /* ── Question phase ──────────────────────────────────────────────── */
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

  /* ── Single-step option buttons (4 combined eval+reason picks) ───── */
  .option-buttons {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .option-btn {
    width: 100%;
    padding: 12px 16px;
    background: #181816;
    border: 1.5px solid #2a2a28;
    border-radius: 10px;
    color: #ddd;
    font-size: 0.88rem;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    line-height: 1.3;
  }
  .option-btn:hover {
    background: #202020;
    border-color: #60a5fa;
    color: #fff;
  }

  /* Step-1-passed badge shown above the reason question */
  .step1-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    align-self: flex-start;
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(68, 204, 68, 0.1);
    border: 1px solid rgba(68, 204, 68, 0.3);
    color: #44cc44;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* Partial-credit result card */
  .result-card.partial {
    background: rgba(245, 197, 66, 0.06);
    border: 1px solid rgba(245, 197, 66, 0.25);
  }
  .result-card.partial .result-title { color: #f5c542; }

  .result-wrong-reason {
    font-size: 0.78rem;
    color: #666;
    margin: 0;
    font-style: italic;
  }

  .result-section {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: 1;
  }

  /* ── Result phase ────────────────────────────────────────────────── */
  .result-card {
    padding: 16px;
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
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
    font-size: 0.95rem;
    font-weight: 700;
  }
  .result-card.correct .result-title { color: #44cc44; }
  .result-card.wrong   .result-title { color: #ef4444; }

  .result-detail {
    font-size: 0.82rem;
    color: #ccc;
    margin: 0;
  }
  .result-detail strong { color: #fff; }

  /* ── Horizontal eval bar in result panel ────────────────────────── */
  .result-eval-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .result-eval-bar-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .result-eval-bar-track {
    flex: 1;
    height: 10px;
    border-radius: 5px;
    overflow: hidden;
    display: flex;
    background: #1a1a18;
    border: 1px solid #2a2a28;
  }

  .result-eval-bar-white {
    background: #f0ede8;
    height: 100%;
    transition: width 0.7s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .result-eval-bar-black {
    background: #1a1a18;
    height: 100%;
    transition: width 0.7s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .result-eval-bar-label {
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    flex-shrink: 0;
  }
  .result-eval-label-white { color: #e8e5e0; }
  .result-eval-label-black { color: #666; }

  .result-eval-cp {
    font-size: 0.75rem;
    font-weight: 700;
    color: #555;
    text-align: center;
  }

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

  /* ── Responsive: stack panel under board ──────────────────────── */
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
