<script lang="ts">
  import { onDestroy } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { playSound, unlockAudio } from '$lib/sound';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';

  // ── Board geometry helpers ───────────────────────────────────────────
  const FILES = 'abcdefgh';
  const BOARD_SQUARES: string[] = [];
  for (let r = 8; r >= 1; r--) {
    for (let f = 0; f < 8; f++) BOARD_SQUARES.push(`${FILES[f]}${r}`);
  }
  const ALL_SQUARES: string[] = FILES.split('').flatMap((f) => [1,2,3,4,5,6,7,8].map((r) => `${f}${r}`));

  function fileIndex(square: string): number { return square.charCodeAt(0) - 97; }
  function rankFromTop(square: string): number { return 8 - parseInt(square[1], 10); }
  function isLightSquare(square: string): boolean {
    return (fileIndex(square) + parseInt(square[1], 10)) % 2 === 0;
  }

  function shuffle<T>(arr: T[]): T[] {
    return [...arr].sort(() => Math.random() - 0.5);
  }

  // ── Piece model ──────────────────────────────────────────────────────
  type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  type PieceColor = 'w' | 'b';
  const PIECE_TYPES: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];
  const PIECE_CSS_NAME: Record<PieceType, string> = {
    p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king'
  };
  const COLOR_CSS_NAME: Record<PieceColor, string> = { w: 'white', b: 'black' };

  interface PatternPiece {
    id: string;
    type: PieceType;
    color: PieceColor;
    square: string; // the TRUE / correct square for this piece
  }

  function generatePattern(count: number): PatternPiece[] {
    const squares = shuffle(ALL_SQUARES).slice(0, count);
    const usedKing: Record<PieceColor, boolean> = { w: false, b: false };
    return squares.map((square, i) => {
      const color: PieceColor = Math.random() < 0.5 ? 'w' : 'b';
      let type = PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
      if (type === 'k') {
        if (usedKing[color]) type = 'p'; // avoid a second king of the same colour
        else usedKing[color] = true;
      }
      return { id: `piece-${i}-${square}`, type, color, square };
    });
  }

  // ── Level / game state ───────────────────────────────────────────────
  const START_COUNT = 2;
  const COUNT_STEP = 1;
  const MAX_COUNT = 24;
  // Base memorise time plus a per-piece bonus, so later (bigger) levels get
  // more time too, not just a flat window regardless of how much is on the board.
  const BASE_REVEAL_MS = 4500;
  const REVEAL_MS_PER_EXTRA_PIECE = 150;

  const MEMORY_TIPS = [
    "Group pieces by colour first, then lock in their squares.",
    "Scan file by file (a→h) instead of jumping around at random.",
    "Corners and edges are the easiest to forget — check them last.",
    "Say each square out loud as you look at it — voicing it helps it stick.",
    "Anchor pieces to each other: \"the knight is two squares from the king.\"",
    "Split the board into quadrants and memorise one at a time.",
    "Picture the whole board as one snapshot instead of piece-by-piece.",
    "Replay the position in your head once more before the board clears."
  ];
  function randomTip(): string {
    return MEMORY_TIPS[Math.floor(Math.random() * MEMORY_TIPS.length)];
  }

  type Phase = 'intro' | 'reveal' | 'reconstruct' | 'feedback';
  type ResultStage = 'marked' | 'solution';

  let pieceCount = START_COUNT;
  let level = 1;
  let phase: Phase = 'intro';
  let resultStage: ResultStage = 'marked';
  let pattern: PatternPiece[] = [];
  let pieceLocation: Record<string, string | null> = {};
  let outcomes: Record<string, 'correct' | 'incorrect'> = {};
  let wasLevelCorrect = false;
  let correctPieceCount = 0;
  let currentTip = '';
  let selectedTrayId: string | null = null;
  let revealKey = 0;

  $: revealMs = BASE_REVEAL_MS + (pieceCount - START_COUNT) * REVEAL_MS_PER_EXTRA_PIECE;

  let streak = 0;
  let correctCount = 0;
  let totalCount = 0;
  $: accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  let isSuccess = false;
  let isFailed = false;

  let revealTimer: ReturnType<typeof setTimeout> | null = null;

  $: trayItems = phase === 'reconstruct' ? pattern.filter((p) => pieceLocation[p.id] === null) : [];
  // 'reveal' always shows the true pattern; 'solution' (after a wrong answer)
  // shows it again as the answer key; 'reconstruct'/'marked' show wherever
  // the player actually put each piece.
  $: boardItems = (phase === 'reveal' || (phase === 'feedback' && resultStage === 'solution'))
    ? pattern.map((p) => ({ piece: p, square: p.square, outcome: null as null }))
    : pattern
        .filter((p) => pieceLocation[p.id] !== null)
        .map((p) => ({ piece: p, square: pieceLocation[p.id]!, outcome: outcomes[p.id] ?? null }));
  $: occupiedSquares = new Set(boardItems.map((b) => b.square));

  function clearTimers() {
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
  }

  function saveStat(correct: boolean, newStreak: number, count: number) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('pattern-hunter-stats');
    const s = raw ? JSON.parse(raw) : { totalPlayed: 0, totalCorrect: 0, bestStreak: 0, bestPieceCount: 0 };
    s.totalPlayed++;
    if (correct) {
      s.totalCorrect++;
      if (newStreak > (s.bestStreak ?? 0)) s.bestStreak = newStreak;
      if (count > (s.bestPieceCount ?? 0)) s.bestPieceCount = count;
    }
    localStorage.setItem('pattern-hunter-stats', JSON.stringify(s));
  }

  function startLevel(count: number) {
    clearTimers();
    phase = 'reveal';
    resultStage = 'marked';
    isSuccess = false;
    isFailed = false;
    selectedTrayId = null;
    revealKey++;
    pattern = generatePattern(count);
    pieceLocation = Object.fromEntries(pattern.map((p) => [p.id, null]));
    outcomes = {};

    revealTimer = setTimeout(() => {
      phase = 'reconstruct';
      revealTimer = null;
    }, revealMs);
  }

  function beginGame() {
    startLevel(pieceCount);
  }

  function placePiece(pieceId: string, square: string) {
    if (phase !== 'reconstruct') return;
    if (occupiedSquares.has(square)) return; // square taken — no-op
    pieceLocation = { ...pieceLocation, [pieceId]: square };
    selectedTrayId = null;

    // Validate synchronously once every piece has a square, in the same
    // event-handler pass — triggering this from a `$:` block instead would
    // run one flush behind, since Svelte computes `boardItems` (which reads
    // `outcomes`) before a reactive statement's side effects land.
    if (pattern.every((p) => pieceLocation[p.id] !== null)) {
      validate();
    }
  }

  function returnToTray(pieceId: string) {
    if (phase !== 'reconstruct') return;
    pieceLocation = { ...pieceLocation, [pieceId]: null };
  }

  function onTrayClick(pieceId: string) {
    if (phase !== 'reconstruct') return;
    selectedTrayId = selectedTrayId === pieceId ? null : pieceId;
  }

  function onSquareClick(square: string) {
    if (phase !== 'reconstruct') return;
    if (selectedTrayId) {
      placePiece(selectedTrayId, square);
      return;
    }
    // clicking an occupied square sends that piece back to the tray
    const occupant = boardItems.find((b) => b.square === square);
    if (occupant) returnToTray(occupant.piece.id);
  }

  function onTrayDragStart(e: DragEvent, pieceId: string) {
    e.dataTransfer?.setData('text/plain', pieceId);
  }

  function onSquareDrop(e: DragEvent, square: string) {
    e.preventDefault();
    const pieceId = e.dataTransfer?.getData('text/plain');
    if (pieceId) placePiece(pieceId, square);
  }

  function onTrayDrop(e: DragEvent) {
    e.preventDefault();
    const pieceId = e.dataTransfer?.getData('text/plain');
    if (pieceId) returnToTray(pieceId);
  }

  // Grading is per TRUE SQUARE, not per drag instance — two identical pieces
  // (e.g. both black knights) swapped between their own true squares must
  // grade as correct, since visually the board matches the pattern either way.
  function validate() {
    phase = 'feedback';
    resultStage = 'marked';

    const trueBySquare: Record<string, PatternPiece> = {};
    for (const p of pattern) trueBySquare[p.square] = p;

    const nextOutcomes: Record<string, 'correct' | 'incorrect'> = {};
    let allCorrect = true;
    let numCorrect = 0;
    for (const p of pattern) {
      const placedSquare = pieceLocation[p.id]!;
      const truePiece = trueBySquare[placedSquare];
      const correct = !!truePiece && truePiece.type === p.type && truePiece.color === p.color;
      nextOutcomes[p.id] = correct ? 'correct' : 'incorrect';
      if (correct) numCorrect++;
      else allCorrect = false;
    }
    outcomes = nextOutcomes;
    wasLevelCorrect = allCorrect;
    correctPieceCount = numCorrect;
    totalCount++;

    unlockAudio();
    if (allCorrect) {
      correctCount++;
      streak++;
      isSuccess = true;
      playSound('success');
    } else {
      streak = 0;
      isFailed = true;
      currentTip = randomTip();
      playSound('fail');
    }
    saveStat(allCorrect, streak, pieceCount);
  }

  // Both feedback steps are user-paced — nothing times out or auto-advances,
  // so there's no rush to read the board before it moves on.
  function showSolution() {
    resultStage = 'solution';
  }

  function retryLevel() {
    startLevel(pieceCount); // same piece count, fresh pattern
  }

  function nextLevel() {
    level++;
    pieceCount = Math.min(MAX_COUNT, pieceCount + COUNT_STEP);
    startLevel(pieceCount);
  }

  onDestroy(() => {
    clearTimers();
  });
</script>

<div class="page-container">
  <Navbar />
  <div class="arena-grid">
    <!-- Board column -->
    <div class="arena-board-container">
      <div class="board-wrapper">
        <div class="board-square">
          <div class="cg-wrap ph-board">
            {#each BOARD_SQUARES as sq (sq)}
              <div
                class="ph-square"
                data-square={sq}
                class:light={isLightSquare(sq)}
                class:dark={!isLightSquare(sq)}
                class:droppable={phase === 'reconstruct' && !occupiedSquares.has(sq)}
                style="transform: translate({fileIndex(sq) * 100}%, {rankFromTop(sq) * 100}%)"
                on:dragover|preventDefault
                on:drop={(e) => onSquareDrop(e, sq)}
                on:click={() => onSquareClick(sq)}
                on:keydown={(e: KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') onSquareClick(sq);
                }}
                role="button"
                tabindex="0"
              >
                {#if fileIndex(sq) === 0}
                  <span class="coord-rank">{sq[1]}</span>
                {/if}
                {#if sq[1] === '1'}
                  <span class="coord-file">{sq[0]}</span>
                {/if}
              </div>
            {/each}

            {#each boardItems as item (item.piece.id)}
              <piece
                data-square={item.square}
                data-piece-id={item.piece.id}
                class="{PIECE_CSS_NAME[item.piece.type]} {COLOR_CSS_NAME[item.piece.color]}"
                class:correct={item.outcome === 'correct'}
                class:incorrect={item.outcome === 'incorrect'}
                class:placeable={phase === 'reconstruct'}
                style="transform: translate({fileIndex(item.square) * 100}%, {rankFromTop(item.square) * 100}%)"
                draggable={phase === 'reconstruct'}
                on:dragstart={(e: DragEvent) => onTrayDragStart(e, item.piece.id)}
                on:click={() => phase === 'reconstruct' && returnToTray(item.piece.id)}
                role="button"
                tabindex="0"
                on:keydown={(e: KeyboardEvent) => {
                  if (phase === 'reconstruct' && (e.key === 'Enter' || e.key === ' ')) returnToTray(item.piece.id);
                }}
              ></piece>
            {/each}
          </div>

          {#if phase === 'reveal'}
            <div class="reveal-banner">
              <span class="reveal-label">Memorise…</span>
              <div class="reveal-bar-track">
                {#key revealKey}
                  <div class="reveal-bar-fill" style="animation-duration: {revealMs}ms;"></div>
                {/key}
              </div>
            </div>
          {/if}
        </div>
      </div>

      <!-- Piece tray -->
      <div
        class="piece-tray"
        class:hidden-tray={phase !== 'reconstruct'}
        on:dragover|preventDefault
        on:drop={onTrayDrop}
        role="region"
        aria-label="Piece tray"
      >
        {#if phase === 'reconstruct'}
          {#if trayItems.length === 0}
            <span class="tray-empty-label">All pieces placed…</span>
          {:else}
            {#each trayItems as p (p.id)}
              <div
                class="tray-slot"
                data-piece-id={p.id}
                data-piece-type={p.type}
                data-piece-color={p.color}
                class:selected={selectedTrayId === p.id}
                draggable="true"
                on:dragstart={(e) => onTrayDragStart(e, p.id)}
                on:click={() => onTrayClick(p.id)}
                on:keydown={(e: KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') onTrayClick(p.id);
                }}
                role="button"
                tabindex="0"
              >
                <div class="cg-wrap tray-cg-wrap">
                  <piece class="{PIECE_CSS_NAME[p.type]} {COLOR_CSS_NAME[p.color]}"></piece>
                </div>
              </div>
            {/each}
          {/if}
        {/if}
      </div>
    </div>

    <!-- Panel column -->
    <div class="arena-panel">
      <div class="panel-top">
        <span class="header-label">Pattern Hunter</span>
      </div>

      <div class="board-stats">
        <span class="board-stat-streak" class:streak-cold={streak === 0}>
          <svg class="neon-fire" width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="neonFireBodyPh" cx="50%" cy="65%" r="60%">
                <stop offset="0%" stop-color="#fff7c2"/>
                <stop offset="35%" stop-color="#ffe14a"/>
                <stop offset="70%" stop-color="#ff6b1a"/>
                <stop offset="100%" stop-color="#ff1a6b"/>
              </radialGradient>
              <filter id="neonFireGlowPh" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="1.4" result="blur"/>
                <feMerge>
                  <feMergeNode in="blur"/>
                  <feMergeNode in="blur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            <g filter="url(#neonFireGlowPh)">
              <path d="M12 2C12 2 7 8 7 13a5 5 0 0010 0c0-5-5-11-5-11z" fill="url(#neonFireBodyPh)"/>
            </g>
          </svg>
          <span class="streak-num">{streak}</span>
        </span>
        <span class="piece-count-badge">{pieceCount} pieces</span>
      </div>

      {#if phase === 'intro'}
        <div class="question-section">
          <p class="question-heading">How Pattern Hunter works</p>
          <ol class="intro-steps">
            <li><strong>Memorise.</strong> A handful of pieces flash on the board for a few seconds.</li>
            <li><strong>Wiped clean.</strong> The board clears completely — nothing left to read off it.</li>
            <li><strong>Rebuild it.</strong> Drag each piece from the tray back onto its square (or tap to place).</li>
            <li><strong>See how you did.</strong> Right squares glow green, wrong ones glow red, then the real pattern is shown.</li>
          </ol>
          <p class="question-side">Start at {START_COUNT} pieces — every clean level adds {COUNT_STEP} more.</p>
        </div>
        <button class="btn-next" on:click={beginGame}>
          Start
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      {:else if phase === 'reveal'}
        <div class="question-section">
          <p class="question-heading">Memorise the pattern</p>
          <p class="question-side">The board will clear in a moment. Take in every piece and its square.</p>
        </div>
      {:else if phase === 'reconstruct'}
        <div class="question-section">
          <p class="question-heading">Rebuild the pattern</p>
          <p class="question-side">
            Drag pieces from the tray onto the board — or tap a piece, then tap its square.
            {trayItems.length} of {pattern.length} left to place.
          </p>
        </div>
      {:else if phase === 'feedback'}
        {#if resultStage === 'marked'}
          {#if wasLevelCorrect}
            <div class="result-card correct">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                Perfect!
              </div>
              <p class="result-score">{correctPieceCount} / {pattern.length} correct</p>
              <p class="result-explanation">Every piece is back in its square.</p>
            </div>
            <button class="btn-next" on:click={nextLevel}>
              Next level ({pieceCount + COUNT_STEP} pieces)
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          {:else}
            <div class="result-card wrong">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                Not quite
              </div>
              <p class="result-score">{correctPieceCount} / {pattern.length} correct</p>
              <p class="result-explanation">Green pieces are right where they belong, red ones aren't. Take your time, then see the real pattern.</p>
              <p class="result-tip"><strong>Tip:</strong> {currentTip}</p>
            </div>
            <button class="btn-next" on:click={showSolution}>
              Show me the correct pattern
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          {/if}
        {:else}
          <div class="question-section">
            <p class="question-heading">Here's the pattern</p>
            <p class="question-side">Study it, then try the level again whenever you're ready.</p>
          </div>
          <button class="btn-next" on:click={retryLevel}>
            Try again ({pieceCount} pieces)
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        {/if}
      {/if}

      <!-- Stats footer -->
      <div class="stats-footer">
        <span class="stats-score">{correctCount}/{totalCount}</span>
        {#if totalCount > 0}
          <span class="stats-pct">({accuracy}%)</span>
        {/if}
        <span class="stats-progress">Level {level}</span>
      </div>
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
  .arena-grid { margin: auto; }

  .header-label {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #44cc44;
  }

  .panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid #1e1e1c;
  }

  .board-stats {
    display: flex;
    align-items: center;
    justify-content: space-between;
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
    opacity: 0.55;
  }
  .board-stat-streak.streak-cold .streak-num {
    background: none;
    -webkit-text-fill-color: #777;
    color: #777;
    text-shadow: none;
  }

  .piece-count-badge {
    font-size: 0.72rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #a78bfa;
    background: rgba(167, 139, 250, 0.08);
    border: 1px solid rgba(167, 139, 250, 0.25);
    padding: 4px 10px;
    border-radius: 8px;
  }

  /* ── Layout ───────────────────────────────────────────────────── */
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
    padding: 20px 24px 8px;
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

  /* ── Custom board (reuses chessground's piece glyphs) ───────────── */
  .ph-board {
    width: 100%;
    height: 100%;
    border-radius: 4px;
    overflow: hidden;
  }

  .ph-square {
    position: absolute;
    top: 0;
    left: 0;
    width: 12.5%;
    height: 12.5%;
    box-sizing: border-box;
  }
  .ph-square.light { background: #eeeed2; }
  .ph-square.dark { background: #769656; }
  .ph-square.droppable { cursor: pointer; }

  /* Board coordinates — same alternating-contrast convention as the other
     boards (dark text on light squares, light text on dark squares). */
  .coord-rank, .coord-file {
    position: absolute;
    font-size: 0.65rem;
    font-weight: 800;
    line-height: 1;
    pointer-events: none;
    text-transform: uppercase;
  }
  .coord-rank { top: 3px; left: 4px; }
  .coord-file { bottom: 3px; right: 4px; }
  .ph-square.light .coord-rank,
  .ph-square.light .coord-file { color: #769656; }
  .ph-square.dark .coord-rank,
  .ph-square.dark .coord-file { color: #eeeed2; }

  /* chessground's base CSS sets pointer-events:none on all <piece> elements
     (they're normally moved via chessground's own drag layer, not native
     DnD/click) — re-enable it here so our placed pieces can be dragged back
     off the board or clicked to return to the tray. */
  :global(.cg-wrap piece.placeable) {
    cursor: grab;
    pointer-events: auto;
  }
  :global(.cg-wrap piece.correct) {
    box-shadow: inset 0 0 0 4px rgba(68, 204, 68, 0.85);
  }
  :global(.cg-wrap piece.incorrect) {
    box-shadow: inset 0 0 0 4px rgba(239, 68, 68, 0.85);
  }

  /* ── Reveal countdown banner ─────────────────────────────────── */
  .reveal-banner {
    position: absolute;
    top: 10px;
    left: 10px;
    right: 10px;
    z-index: 15;
    display: flex;
    flex-direction: column;
    gap: 6px;
    pointer-events: none;
  }
  .reveal-label {
    align-self: center;
    font-size: 0.8rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #fff;
    background: rgba(0, 0, 0, 0.55);
    padding: 4px 12px;
    border-radius: 20px;
  }
  .reveal-bar-track {
    height: 6px;
    background: rgba(0, 0, 0, 0.4);
    border-radius: 3px;
    overflow: hidden;
  }
  .reveal-bar-fill {
    height: 100%;
    width: 100%;
    background: #44cc44;
    animation-name: shrink-bar;
    animation-timing-function: linear;
    animation-fill-mode: forwards;
  }
  @keyframes shrink-bar {
    from { width: 100%; }
    to { width: 0%; }
  }

  /* ── Piece tray ───────────────────────────────────────────────── */
  .piece-tray {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px 24px 20px;
    border-top: 1px solid #1e1e1c;
    min-height: 74px;
    align-content: flex-start;
  }
  .piece-tray.hidden-tray { opacity: 0; pointer-events: none; }

  .tray-empty-label {
    font-size: 0.82rem;
    color: #555;
    align-self: center;
  }

  .tray-slot {
    width: 52px;
    height: 52px;
    border-radius: 8px;
    background: #1e1e1c;
    border: 2px solid #2a2a28;
    cursor: grab;
    position: relative;
    transition: border-color 0.15s, transform 0.15s;
  }
  .tray-slot:hover {
    border-color: rgba(167, 139, 250, 0.5);
    transform: translateY(-2px);
  }
  .tray-slot.selected {
    border-color: #a78bfa;
    box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.25);
  }

  .tray-cg-wrap {
    width: 100%;
    height: 100%;
    position: relative;
  }
  /* Override chessground's 12.5%-of-board piece sizing for the tray, where
     each slot IS the whole "board" (a single piece, not eight per row). This
     selector is more specific than `.cg-wrap piece` so it always wins,
     regardless of CSS import order. */
  :global(.cg-wrap.tray-cg-wrap piece) {
    width: 100%;
    height: 100%;
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
  }

  /* ── Panel column ─────────────────────────────────────────────── */
  .arena-panel {
    background: #161512;
    display: flex;
    flex-direction: column;
    padding: 20px;
    gap: 14px;
    overflow-y: auto;
    height: 85vh;
  }

  .question-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .question-heading {
    font-size: 1.2rem;
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.4px;
    line-height: 1.35;
  }

  .question-side {
    font-size: 0.83rem;
    color: #888;
    margin: 0;
    line-height: 1.5;
  }

  /* ── Result phase ─────────────────────────────────────────────── */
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

  .result-score {
    font-size: 1.4rem;
    font-weight: 900;
    letter-spacing: -0.4px;
    margin: 0;
  }
  .result-card.correct .result-score { color: #44cc44; }
  .result-card.wrong .result-score   { color: #ef4444; }

  .result-explanation {
    font-size: 0.85rem;
    color: #ccc;
    margin: 0;
    line-height: 1.5;
  }

  .result-tip {
    font-size: 0.82rem;
    color: #c4b5fd;
    background: rgba(167, 139, 250, 0.08);
    border: 1px solid rgba(167, 139, 250, 0.2);
    border-radius: 8px;
    padding: 8px 10px;
    margin: 4px 0 0;
    line-height: 1.5;
  }
  .result-tip strong { color: #fff; }

  /* ── Intro / tutorial ─────────────────────────────────────────── */
  .intro-steps {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .intro-steps li {
    font-size: 0.85rem;
    color: #aaa;
    line-height: 1.5;
  }
  .intro-steps strong { color: #fff; }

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

  /* ── Stats footer ─────────────────────────────────────────────── */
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

  /* ── Responsive: stack panel under board ────────────────────── */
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
      aspect-ratio: unset;
    }
    .board-square { aspect-ratio: 1 / 1; height: auto; }
    .arena-panel {
      height: auto;
      max-height: none;
    }
  }
</style>
