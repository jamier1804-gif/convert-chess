<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Chess } from 'chess.js';
  import { syncXpAndCelebrateThrottled } from '$lib/utils/xpSync';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { supabase } from '$lib/supabase';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme, playerRating, addRatingGain } from '$lib/stores/progress';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  interface SobRow {
    id: number;
    fen: string;
    proposed_move_uci: string;
    proposed_move_san: string;
    is_safe: boolean;
    refutation_move_uci: string | null;
    refutation_move_san: string | null;
    pattern_tag: string;
    explanation: string;
    difficulty: number;
    continuation_moves_uci: string | null;
  }

  let drills: SobRow[] = [];
  let currentIndex = 0;
  let loading = true;
  let loadError = '';

  // phase: 'question' | 'refutation' | 'result'
  type Phase = 'question' | 'refutation' | 'result';
  let phase: Phase = 'question';
  let wasCorrect = false;
  let refutationAttempts = 0;
  let autoFailedRefutation = false;

  // Stats
  let streak = 0;
  let correctCount = 0;
  let totalCount = 0;
  $: accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  // Rating delta animation
  let ratingDelta: number | null = null;
  let ratingDeltaKey = 0;
  let ratingAnimDir: 'up' | 'down' = 'up';

  // Sequence navigation
  interface SequenceMove { san: string; uci: string; }
  let sequenceMoves: SequenceMove[] = [];
  let sequenceFens: string[] = [];
  let sequenceStep = 0; // 0 = at original position, k = after k moves
  let playingThrough = false;

  function awardRating(delta: number) {
    addRatingGain(delta);
    ratingDelta = delta;
    ratingAnimDir = delta > 0 ? 'up' : 'down';
    ratingDeltaKey++;
  }

  function saveSobStat(correct: boolean, isSafe: boolean, patternTag: string, newStreak: number) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('sob-stats');
    const s = raw ? JSON.parse(raw) : {
      totalPlayed: 0, totalCorrect: 0, bestStreak: 0,
      safeCorrect: 0, safeTotal: 0,
      blunderCorrect: 0, blunderTotal: 0,
      patternStats: {} as Record<string, { correct: number; total: number }>
    };
    s.totalPlayed++;
    if (correct) {
      s.totalCorrect++;
      if (newStreak > (s.bestStreak ?? 0)) s.bestStreak = newStreak;
    }
    if (isSafe) { s.safeTotal++; if (correct) s.safeCorrect++; }
    else { s.blunderTotal++; if (correct) s.blunderCorrect++; }
    if (!s.patternStats[patternTag]) s.patternStats[patternTag] = { correct: 0, total: 0 };
    s.patternStats[patternTag].total++;
    if (correct) s.patternStats[patternTag].correct++;
    localStorage.setItem('sob-stats', JSON.stringify(s));
    syncXpAndCelebrateThrottled();
  }

  // Board state
  let boardEl: HTMLDivElement | null = null;
  let isSuccess = false;
  let isFailed = false;
  let currentOrientation: 'white' | 'black' = 'white';
  let moveEffect: { dest: string; type: 'success' | 'error'; id: number } | null = null;
  let blunderSide: 'white' | 'black' = 'white';

  const engine = createTrainerEngine();

  $: drill = drills[currentIndex] ?? null;

  async function loadDrills() {
    loading = true;
    loadError = '';

    const [blunderCountRes, safeCountRes] = await Promise.all([
      supabase.from('safe_or_blunder_drills').select('*', { count: 'exact', head: true }).eq('is_safe', false),
      supabase.from('safe_or_blunder_drills').select('*', { count: 'exact', head: true }).eq('is_safe', true),
    ]);

    const blunderTotal = blunderCountRes.count ?? 0;
    const safeTotal = safeCountRes.count ?? 0;
    const blunderOffset = Math.floor(Math.random() * Math.max(1, blunderTotal - 40));
    const safeOffset = Math.floor(Math.random() * Math.max(1, safeTotal - 20));

    const [blunderRes, safeRes] = await Promise.all([
      supabase.from('safe_or_blunder_drills').select('*').eq('is_safe', false).range(blunderOffset, blunderOffset + 39),
      supabase.from('safe_or_blunder_drills').select('*').eq('is_safe', true).range(safeOffset, safeOffset + 19),
    ]);

    if (blunderRes.error || safeRes.error) {
      loadError = 'Failed to load drills.';
      loading = false;
      return;
    }

    const combined = [...(blunderRes.data ?? []), ...(safeRes.data ?? [])];
    if (!combined.length) { loadError = 'Failed to load drills.'; loading = false; return; }

    drills = combined.sort(() => Math.random() - 0.5);
    currentIndex = 0;
    loading = false;
    showDrill(0);
  }

  function showDrill(index: number) {
    const d = drills[index];
    if (!d) return;

    phase = 'question';
    wasCorrect = false;
    refutationAttempts = 0;
    autoFailedRefutation = false;
    isSuccess = false;
    isFailed = false;
    sequenceMoves = [];
    sequenceFens = [];
    sequenceStep = 0;

    const chess = new Chess(d.fen);
    blunderSide = chess.turn() === 'w' ? 'white' : 'black';
    currentOrientation = blunderSide;

    engine.setOrientation(blunderSide);
    engine.loadFen(d.fen);
    engine.setAutoArrowsAndSquares(
      [{ orig: d.proposed_move_uci.slice(0, 2), dest: d.proposed_move_uci.slice(2, 4), brush: 'y' }],
      []
    );
    engine.disableUserMoves();
    engine.syncBoard();
  }

  // Build the move sequence for manual step-through in the result phase.
  // Resets board to original FEN and kicks off the eval bar animation.
  function buildSequence() {
    if (!drill) return;
    const chess = new Chess(drill.fen);
    const moves: SequenceMove[] = [];
    const fens: string[] = [drill.fen];

    const blunderArgs: any = { from: drill.proposed_move_uci.slice(0, 2), to: drill.proposed_move_uci.slice(2, 4) };
    if (drill.proposed_move_uci.length > 4) blunderArgs.promotion = drill.proposed_move_uci[4];
    chess.move(blunderArgs);
    moves.push({ san: drill.proposed_move_san, uci: drill.proposed_move_uci });
    fens.push(chess.fen());

    const cont: string[] = drill.continuation_moves_uci ? JSON.parse(drill.continuation_moves_uci) : [];
    for (const uci of cont) {
      const moveArgs: any = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
      if (uci.length > 4) moveArgs.promotion = uci[4];
      const result = chess.move(moveArgs);
      if (!result) break;
      moves.push({ san: result.san, uci });
      fens.push(chess.fen());
    }

    // Assign at end so Svelte picks up the reactivity in one shot
    sequenceMoves = moves;
    sequenceFens = fens;
    sequenceStep = 0;

    engine.loadFen(drill.fen);
    engine.setOrientation(blunderSide);
    engine.setAutoArrowsAndSquares(
      [{ orig: drill.proposed_move_uci.slice(0, 2), dest: drill.proposed_move_uci.slice(2, 4), brush: 'y' }],
      []
    );
    engine.disableUserMoves();
    engine.syncBoard();

  }

  async function playThrough() {
    if (playingThrough || sequenceMoves.length === 0) return;
    playingThrough = true;
    // Reset to start
    sequenceStep = 0;
    engine.loadFen(sequenceFens[0]);
    engine.setAutoArrowsAndSquares(
      [{ orig: drill!.proposed_move_uci.slice(0, 2), dest: drill!.proposed_move_uci.slice(2, 4), brush: 'y' }],
      []
    );
    engine.syncBoard();
    await new Promise<void>(r => setTimeout(r, 600));
    // Step through all moves
    for (let i = 0; i < sequenceMoves.length; i++) {
      engine.loadFen(sequenceFens[i]);
      engine.setAutoArrowsAndSquares([], []);
      engine.syncBoard();
      engine.playStep({ move: sequenceMoves[i].san, uci: sequenceMoves[i].uci });
      sequenceStep = i + 1;
      await new Promise<void>(r => setTimeout(r, 800));
    }
    playingThrough = false;
  }

  function stepForward() {
    if (sequenceStep >= sequenceMoves.length) return;
    engine.loadFen(sequenceFens[sequenceStep]);
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
    const m = sequenceMoves[sequenceStep];
    engine.playStep({ move: m.san, uci: m.uci });
    sequenceStep++;
  }

  function stepBackward() {
    if (sequenceStep <= 0) return;
    sequenceStep--;
    engine.loadFen(sequenceFens[sequenceStep]);
    engine.setAutoArrowsAndSquares(
      sequenceStep === 0
        ? [{ orig: drill!.proposed_move_uci.slice(0, 2), dest: drill!.proposed_move_uci.slice(2, 4), brush: 'y' }]
        : [],
      []
    );
    engine.syncBoard();
  }

  function onAnswer(guessedSafe: boolean) {
    if (!drill || phase !== 'question') return;
    totalCount++;

    if (guessedSafe === drill.is_safe) {
      correctCount++;
      streak++;
      wasCorrect = true;
      awardRating(2);
      saveSobStat(true, drill.is_safe, drill.pattern_tag, streak);

      if (!drill.is_safe) {
        enterRefutationPhase();
      } else {
        phase = 'result';
        isSuccess = true;
        unlockAudio();
        playSound('success');
      }
    } else {
      streak = 0;
      wasCorrect = false;
      awardRating(-1);
      saveSobStat(false, drill.is_safe, drill.pattern_tag, 0);
      phase = 'result';
      isFailed = true;
      unlockAudio();
      playSound('fail');

      if (!drill.is_safe) {
        buildSequence();
      }
    }
  }

  function enterRefutationPhase() {
    if (!drill) return;

    const { ok } = engine.playStep({ move: drill.proposed_move_san, uci: drill.proposed_move_uci });
    if (!ok) {
      phase = 'result';
      isSuccess = true;
      return;
    }

    const refutingSide = blunderSide === 'white' ? 'black' : 'white';
    currentOrientation = refutingSide;
    engine.setOrientation(refutingSide);
    engine.setAutoArrowsAndSquares([], []);
    engine.enableUserMoves();
    phase = 'refutation';
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'refutation' || !drill?.refutation_move_uci) return;

    const step = { move: drill.refutation_move_san ?? '', uci: drill.refutation_move_uci };
    const { ok } = engine.tryUserMove(orig, dest, step);

    if (!ok) {
      refutationAttempts++;
      await unlockAudio();
      playSound('fail');
      moveEffect = { dest, type: 'error', id: Date.now() };
      setTimeout(() => { moveEffect = null; }, 600);

      // Auto-fail on 3rd wrong attempt
      if (refutationAttempts >= 3) {
        autoFailedRefutation = true;
        engine.lockBoard();
        engine.setAutoArrowsAndSquares(
          [{ orig: drill.refutation_move_uci.slice(0, 2), dest: drill.refutation_move_uci.slice(2, 4), brush: 'r' }],
          []
        );
        phase = 'result';
        isFailed = true;
        buildSequence();
      }
      return;
    }

    // Correct refutation
    await unlockAudio();
    playSound('success');
    engine.lockBoard();
    engine.setAutoArrowsAndSquares([], []);
    moveEffect = { dest, type: 'success', id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);
    phase = 'result';
    isSuccess = true;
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
    engine.mount(boardEl!, (orig, dest) => onUserMove(orig, dest));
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
            {@const x = currentOrientation === 'white' ? file : 7 - file}
            {@const y = currentOrientation === 'white' ? rank : 7 - rank}
            <div class="effect-container" style="left: {x * 12.5}%; top: {y * 12.5}%;">
              <div class="ring-pulse {moveEffect.type}"></div>
            </div>
          {/if}
        </div>
      </div>
    </div>

    <!-- Panel column -->
    <div class="arena-panel">
      <div class="panel-top">
        <span class="header-label">Safe or Blunder?</span>
      </div>

      <div class="board-stats">
        <span class="board-stat-streak" class:streak-cold={streak === 0}>
          <svg class="neon-fire" width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="neonFireBody" cx="50%" cy="65%" r="60%">
                <stop offset="0%" stop-color="#fff7c2"/>
                <stop offset="35%" stop-color="#ffe14a"/>
                <stop offset="70%" stop-color="#ff6b1a"/>
                <stop offset="100%" stop-color="#ff1a6b"/>
              </radialGradient>
              <radialGradient id="neonFireCore" cx="50%" cy="70%" r="50%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="60%" stop-color="#9ef6ff" stop-opacity="0.9"/>
                <stop offset="100%" stop-color="#9ef6ff" stop-opacity="0"/>
              </radialGradient>
              <filter id="neonFireGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.4" result="blur"/>
                <feMerge>
                  <feMergeNode in="blur"/>
                  <feMergeNode in="blur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <g filter="url(#neonFireGlow)">
              <path d="M12 2C12 2 7 8 7 13a5 5 0 0010 0c0-5-5-11-5-11z" fill="url(#neonFireBody)"/>
              <path d="M12 8C12 8 9.5 11.5 9.5 13.8a2.5 2.5 0 005 0C14.5 11.5 12 8 12 8z" fill="url(#neonFireCore)"/>
            </g>
          </svg>
          <span class="streak-num">{streak}</span>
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
        <!-- Phase: question -->
        {#if phase === 'question'}
          <div class="question-section">
            <p class="question-side">{blunderSide === 'white' ? 'White' : 'Black'} plays <strong>{drill.proposed_move_san}</strong></p>
            <p class="question-heading">Is this move safe?</p>
            <div class="answer-buttons">
              <button class="btn-safe" on:click={() => onAnswer(true)}>
                <span class="btn-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></svg>
                </span>
                Safe
              </button>
              <button class="btn-blunder" on:click={() => onAnswer(false)}>
                <span class="btn-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </span>
                Blunder
              </button>
            </div>
          </div>

        <!-- Phase: refutation -->
        {:else if phase === 'refutation'}
          <div class="refutation-section">
            <div class="refutation-correct-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="16" height="16"><polyline points="20 6 9 17 4 12"/></svg>
              Correct — it's a blunder!
            </div>
            <p class="refutation-heading">Find the refutation</p>
            <p class="refutation-sub">Play the move that punishes {blunderSide === 'white' ? 'White' : 'Black'}.</p>
            {#if refutationAttempts > 0}
              <p class="refutation-wrong">Wrong — try again ({refutationAttempts}/3)</p>
            {/if}
          </div>

        <!-- Phase: result -->
        {:else if phase === 'result'}
          {#if wasCorrect && !autoFailedRefutation}
            <div class="result-card correct">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                Correct!
              </div>
              {#if !drill.is_safe && drill.refutation_move_san}
                <p class="result-refutation">The refutation is <strong>{drill.refutation_move_san}</strong></p>
              {:else if drill.is_safe}
                <p class="result-refutation">Correct — this move is safe.</p>
              {/if}
            </div>
          {:else}
            <div class="result-card wrong">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                {#if autoFailedRefutation}
                  Refutation missed
                {:else if drill.is_safe}
                  This move is safe!
                {:else}
                  It's a blunder!
                {/if}
              </div>
              {#if autoFailedRefutation && drill.refutation_move_san}
                <p class="result-refutation">The refutation was <strong>{drill.refutation_move_san}</strong></p>
              {:else if !drill.is_safe && drill.refutation_move_san}
                <p class="result-refutation">The refutation is <strong>{drill.refutation_move_san}</strong></p>
              {:else if drill.is_safe}
                <p class="result-explanation">This move is safe.</p>
              {/if}
              {#if !drill.is_safe}
                {@const patternMessage = {
                  fork: "You missed a fork.",
                  hangingPiece: "That piece was hanging.",
                  pin: "You missed a pin.",
                  skewer: "You missed a skewer.",
                  discoveredAttack: "You missed a discovered attack.",
                  trappedPiece: "That piece was trapped.",
                  deflection: "You missed a deflection.",
                  attraction: "You missed an attraction sacrifice.",
                  sacrifice: "You missed a winning sacrifice.",
                  intermezzo: "You missed an in-between move.",
                  overloading: "The defender was overloaded.",
                  removeTheDefender: "You missed removing the defender.",
                  defensiveMove: "There was a defensive resource.",
                  quietMove: "You missed a quiet move."
                }[drill.pattern_tag] ?? ''}
                {#if patternMessage}
                  <p class="result-pattern-header">{patternMessage}</p>
                {/if}
              {/if}
            </div>
          {/if}
          <!-- Sequence navigation + play-through (blunder drills only) -->
          {#if drill && !drill.is_safe && sequenceMoves.length > 0}
            <div class="seq-controls">
              <div class="seq-nav">
                <button class="seq-btn" aria-label="Previous move" on:click={stepBackward} disabled={sequenceStep <= 0 || playingThrough}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <span class="seq-label">
                  {#if sequenceStep === 0}
                    Starting position
                  {:else}
                    Move {sequenceStep}/{sequenceMoves.length}: <strong>{sequenceMoves[sequenceStep - 1].san}</strong>
                  {/if}
                </span>
                <button class="seq-btn" aria-label="Next move" on:click={stepForward} disabled={sequenceStep >= sequenceMoves.length || playingThrough}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
              <button class="btn-play-through" on:click={playThrough} disabled={playingThrough}>
                {playingThrough ? '▶ Playing…' : '▶ Watch it play out'}
              </button>
            </div>
          {/if}
          <a
            class="btn-lichess"
            href="https://lichess.org/analysis/{encodeURIComponent(drill.fen)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg width="14" height="14" viewBox="0 0 50 50" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M25 2C12.3 2 2 12.3 2 25s10.3 23 23 23 23-10.3 23-23S37.7 2 25 2zm0 4c10.5 0 19 8.5 19 19S35.5 44 25 44 6 35.5 6 25 14.5 6 25 6zm-1 6v14H12l13 16 13-16H26V12h-2z"/></svg>
            Analyse on Lichess
          </a>
          <button class="btn-next" on:click={nextDrill}>
            Next drill
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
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
  /* Center the arena in the space left below the top navbar. */
  .arena-grid { margin: auto; }

  .header-label {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #44cc44;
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

  /* ── Stats row (streak) ───────────────────────────────────────── */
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
    gap: 8px;
    font-size: 1.3rem;
    font-weight: 900;
    letter-spacing: -0.3px;
  }

  .board-stat-streak .neon-fire {
    filter: drop-shadow(0 0 6px rgba(255, 107, 26, 0.85))
            drop-shadow(0 0 14px rgba(255, 26, 107, 0.55));
    animation: neon-flicker 2.4s ease-in-out infinite;
  }

  .board-stat-streak .streak-num {
    background: linear-gradient(180deg, #fff7c2 0%, #ffe14a 45%, #ff6b1a 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    text-shadow: 0 0 18px rgba(255, 107, 26, 0.55);
  }

  .board-stat-streak.streak-cold .neon-fire {
    filter: drop-shadow(0 0 4px rgba(120, 120, 130, 0.4)) grayscale(0.7);
    animation: none;
    opacity: 0.55;
  }
  .board-stat-streak.streak-cold .streak-num {
    background: none;
    -webkit-text-fill-color: #777;
    color: #777;
    text-shadow: none;
  }

  @keyframes neon-flicker {
    0%, 100% {
      filter: drop-shadow(0 0 6px rgba(255, 107, 26, 0.85))
              drop-shadow(0 0 14px rgba(255, 26, 107, 0.55));
    }
    50% {
      filter: drop-shadow(0 0 10px rgba(255, 180, 60, 0.95))
              drop-shadow(0 0 20px rgba(255, 26, 107, 0.7));
    }
  }

  /* ── Loading / Error (inside panel) ─────────────────────────────── */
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
    border-top-color: #44cc44;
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

  /* ── Layout (matches curriculum's centred card) ────────────────── */
  .arena-grid {
    display: grid;
    grid-template-columns: auto 380px;
    background: #262421;
    border-radius: 4px;
    overflow: hidden;
  }

  /* ── Board column ───────────────────────────────────────────────── */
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

  /* ── Sequence navigation ────────────────────────────────────────── */
  .seq-controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .seq-nav {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #161614;
    border: 1px solid #2a2a28;
    border-radius: 8px;
    padding: 8px 12px;
  }

  .btn-play-through {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px 16px;
    background: rgba(245, 197, 66, 0.08);
    border: 1px solid rgba(245, 197, 66, 0.25);
    border-radius: 8px;
    color: #f5c542;
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .btn-play-through:hover:not(:disabled) {
    background: rgba(245, 197, 66, 0.15);
    border-color: rgba(245, 197, 66, 0.45);
  }
  .btn-play-through:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .seq-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: #222;
    border: 1px solid #333;
    color: #aaa;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
    flex-shrink: 0;
  }
  .seq-btn:hover:not(:disabled) { background: #333; color: #fff; }
  .seq-btn:disabled { opacity: 0.3; cursor: default; }

  .seq-label {
    font-size: 0.8rem;
    color: #888;
    min-width: 160px;
    text-align: center;
    white-space: nowrap;
  }
  .seq-label strong { color: #ddd; }

  /* ── Panel column ───────────────────────────────────────────────── */
  .arena-panel {
    background: #161512;
    display: flex;
    flex-direction: column;
    padding: 20px;
    gap: 14px;
    overflow-y: auto;
    height: 85vh;
  }

  /* Drill meta (shown in result panel) */
  .result-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }

  .pattern-tag {
    font-size: 0.7rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #888;
    background: #1e1e1e;
    border: 1px solid #2a2a2a;
    padding: 3px 9px;
    border-radius: 6px;
  }

  .difficulty-num {
    font-size: 0.7rem;
    color: #555;
  }

  /* ── Question phase ─────────────────────────────────────────────── */
  .question-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .question-side {
    font-size: 0.8rem;
    color: #666;
    margin: 0;
  }

  .question-heading {
    font-size: 1.3rem;
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.5px;
  }

  .answer-buttons {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 4px;
  }

  .btn-safe,
  .btn-blunder {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 18px;
    border-radius: 10px;
    font-size: 1rem;
    font-weight: 800;
    cursor: pointer;
    border: 2px solid transparent;
    transition: all 0.15s;
    text-align: left;
  }

  .btn-icon {
    font-size: 1.2rem;
    line-height: 1;
  }

  .btn-safe {
    background: rgba(68, 204, 68, 0.1);
    border-color: rgba(68, 204, 68, 0.25);
    color: #44cc44;
  }
  .btn-safe:hover {
    background: rgba(68, 204, 68, 0.18);
    border-color: rgba(68, 204, 68, 0.5);
    transform: translateY(-1px);
  }

  .btn-blunder {
    background: rgba(239, 68, 68, 0.1);
    border-color: rgba(239, 68, 68, 0.25);
    color: #ef4444;
  }
  .btn-blunder:hover {
    background: rgba(239, 68, 68, 0.18);
    border-color: rgba(239, 68, 68, 0.5);
    transform: translateY(-1px);
  }

  /* ── Refutation phase ───────────────────────────────────────────── */
  .refutation-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .refutation-correct-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    font-weight: 700;
    color: #44cc44;
    background: rgba(68, 204, 68, 0.08);
    border: 1px solid rgba(68, 204, 68, 0.2);
    padding: 6px 12px;
    border-radius: 8px;
    align-self: flex-start;
  }

  .refutation-heading {
    font-size: 1.3rem;
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.5px;
  }

  .refutation-sub {
    font-size: 0.85rem;
    color: #666;
    margin: 0;
  }

  .refutation-wrong {
    font-size: 0.8rem;
    color: #ef4444;
    margin: 0;
    font-weight: 600;
  }

  /* ── Result phase ───────────────────────────────────────────────── */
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
  .result-card.wrong .result-title   { color: #ef4444; }

  .result-refutation {
    font-size: 0.82rem;
    color: #ccc;
    margin: 0;
  }

  .result-pattern-header {
    font-size: 0.85rem;
    font-weight: 700;
    color: #ddd;
    margin: 0 0 4px;
  }

  .result-explanation {
    font-size: 0.78rem;
    color: #aaa;
    margin: 0;
    font-style: italic;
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
  .btn-next:hover {
    background: #55dd55;
    transform: translateY(-1px);
  }

  .btn-lichess {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 9px 18px;
    background: transparent;
    color: #aaa;
    border: 1px solid #333;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    transition: color 0.15s, border-color 0.15s;
  }
  .btn-lichess:hover {
    color: #fff;
    border-color: #666;
  }

  /* ── Stats footer ───────────────────────────────────────────────── */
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
    .seq-nav { justify-content: center; }
  }
</style>
