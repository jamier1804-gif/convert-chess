<script lang="ts">
  // Practice mode: no hints, defender plays its tablebase-best (randomised
  // among equally good replies), and any move that changes the objective
  // result fails the attempt. A move that keeps the win but skips a
  // still-unmet plan checkpoint gets a soft note, not a failure. Locked
  // until Learn has been completed once for this line.
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/stores';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { isPracticeUnlocked, markPracticePerfected } from '$lib/courses/progress';
  import { lookupPosition, type TablebaseLookup } from '$lib/courses/tablebase';
  import { CHECKPOINTS, evaluateCheckpoints, nextUnmetCheckpoint } from '$lib/courses/checkpoints';
  import type { Course, Line } from '$lib/courses/types';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const courseId = $page.params.courseId as string;
  const lineId = $page.params.lineId as string;

  type Phase = 'loading' | 'not-found' | 'locked' | 'thinking' | 'playing' | 'failed' | 'complete' | 'error';
  let phase: Phase = 'loading';

  let course: Course | null = null;
  let line: Line | null = null;

  let boardEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();
  let rootLookup: TablebaseLookup | null = null;
  let pawnFileIdx: number | null = null;
  let achieved = new Set<string>();
  let hadFailure = false;
  let moveCount = 0;

  let softNote: string | null = null;
  let failInfo: { correctSan: string | null } | null = null;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  function detectPawnFile(fen: string): number | null {
    const chess = new Chess(fen);
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = board[r][f];
        if (sq && sq.color === 'w' && (sq.type === 'p' || sq.type === 'q')) return f;
      }
    }
    return null;
  }

  function pickStartFen(l: Line): string {
    const pool = [l.startFen, ...l.variants.map((v) => v.fen)];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  async function startAttempt() {
    if (!line) return;
    const startFen = pickStartFen(line);
    pawnFileIdx = line.planCheckpoints.length ? detectPawnFile(startFen) : null;
    achieved = new Set();
    hadFailure = false;
    moveCount = 0;
    softNote = null;
    failInfo = null;
    engine.loadFen(startFen);
    engine.setOrientation('white');
    engine.syncBoard();
    await beginPlayerTurn();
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
    unlockAudio();
    const fenBefore = engine.getFen();
    const found = findUciVerdict(rootLookup, orig, dest);
    if (!found) { engine.revertToCurrent(); return; } // not a legal move per the lookup — shouldn't happen, chessground already restricts dests

    // A move preserves the line's target result iff the position it leads
    // to shows the corresponding value for the side to move afterward:
    // 'loss' for Black when White is trying to WIN, or 'draw' either way
    // when the line's target is holding a draw. Same convention the
    // generation pipeline uses (mainline.mjs's buildGenericLine).
    const preserved = line.expectedResult === 'draw' ? found.verdict === 'draw' : found.verdict === 'loss';

    engine.applyMoveToGame(orig, dest, found.uci.length > 4 ? found.uci[4] : undefined);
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
      track('course_practice_failed', { courseId, lineId });
      return;
    }

    // Soft note: did this move skip a still-unmet checkpoint that another
    // preserving move would have achieved? Only meaningful for lines that
    // actually define checkpoints (Lucena's technique) — every other
    // course's lines ship an empty planCheckpoints, so this is skipped.
    softNote = null;
    if (line.planCheckpoints.length && pawnFileIdx != null) {
      const target = nextUnmetCheckpoint(achieved);
      const fenAfter = engine.getFen();
      const cpsAfter = evaluateCheckpoints(fenAfter, pawnFileIdx);
      if (target && !cpsAfter[target]) {
        const otherAchieves = rootLookup.moves.some((m) => {
          if (m.verdict !== 'loss' || m.uci === found.uci) return false;
          try {
            const c = new Chess(fenBefore);
            const mv = c.move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci.length > 4 ? m.uci[4] : 'q' });
            if (!mv) return false;
            return evaluateCheckpoints(c.fen(), pawnFileIdx)[target];
          } catch { return false; }
        });
        if (otherAchieves) {
          const label = CHECKPOINTS.find((c) => c.id === target)?.label ?? target;
          softNote = `Still winning — but there was a cleaner move there for "${label}".`;
        }
      } else if (target && cpsAfter[target]) {
        achieved.add(target);
      }
    }

    // Win lines finish at checkmate. Draw lines have no such natural end —
    // holding long enough (or reaching a tablebase/chess.js-recognized
    // draw) is the win condition instead.
    const drawHeldLongEnough = line.expectedResult === 'draw' && (engine.isDraw() || moveCount >= 30);
    if (engine.isCheckmate() || drawHeldLongEnough) {
      phase = 'complete';
      if (!hadFailure) {
        markPracticePerfected(courseId, lineId);
        track('course_practice_perfected', { courseId, lineId, moves: moveCount });
      } else {
        track('course_practice_completed_with_slip', { courseId, lineId });
      }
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
      engine.syncBoard([choice.uci.slice(0, 2) as any, choice.uci.slice(2, 4) as any]);
      playSound('move');
    } catch { phase = 'error'; return; }

    if (engine.isCheckmate() || engine.isStalemate() || engine.isDraw()) {
      // For a draw line, the opponent's move ending in a recognized draw
      // (repetition, insufficient material) is the expected, successful
      // ending. For a win line this shouldn't happen from a genuinely
      // losing position, but handle it rather than getting stuck.
      phase = 'complete';
      if (line.expectedResult === 'draw' && !hadFailure) {
        markPracticePerfected(courseId, lineId);
        track('course_practice_perfected', { courseId, lineId, moves: moveCount });
      }
      return;
    }

    await beginPlayerTurn();
  }

  onMount(async () => {
    track('course_practice_opened', { courseId, lineId });
    if (!isPracticeUnlocked(courseId, lineId)) { phase = 'locked'; return; }
    try {
      const res = await fetch(`/courses/${courseId}.json`);
      if (!res.ok) { phase = 'not-found'; return; }
      course = await res.json();
      line = course?.lines.find((l) => l.id === lineId) ?? null;
      if (!line) { phase = 'not-found'; return; }

      // Board only exists in the DOM once phase leaves 'loading' — flip
      // first, then tick, so boardEl is actually bound before we mount.
      phase = 'thinking';
      await tick();
      if (boardEl) engine.mount(boardEl, (o, d) => void onUserMove(o, d));
      await startAttempt();
    } catch {
      phase = 'not-found';
    }
  });

  onDestroy(() => engine.destroy());
</script>

<svelte:head>
  <title>{line ? `Practice: ${line.name}` : 'Practice'} — ConvertChess</title>
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} />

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
        <p>Finish Learn mode for this line first — Practice plays with no hints and a real defender.</p>
        <a class="empty-cta" href="/courses/{courseId}/{lineId}/learn">Go to Learn →</a>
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

      <div class="arena-panel">
        <div class="lesson-head">
          <span class="lesson-name">Practice — {line?.name}</span>
        </div>

        {#if phase === 'failed'}
          <div class="bubble bubble-wrong">
            <div class="bubble-text">
              <strong>{line?.expectedResult === 'draw' ? 'That move let the draw slip.' : 'That move let the win slip.'}</strong>
              {#if failInfo?.correctSan}<p>The move that kept it was <strong>{failInfo.correctSan}</strong>.</p>{/if}
            </div>
          </div>
          <button class="btn btn-primary" on:click={() => startAttempt()}>Try again →</button>
          <a class="btn btn-ghost" href="/">Back to home</a>
        {:else if phase === 'complete'}
          <div class="bubble" class:bubble-complete={!hadFailure} class:bubble-wrong={hadFailure}>
            <div class="bubble-text">
              {#if hadFailure}
                <strong>{line?.expectedResult === 'draw' ? 'Held it — with a slip along the way.' : 'Converted — with a slip along the way.'}</strong>
                <p>{line?.expectedResult === 'draw' ? "You still held the draw, but it wasn't clean this time." : "You still found the mate, but the win wasn't clean this time."} Try again for a perfect run.</p>
              {:else}
                <strong>{line?.expectedResult === 'draw' ? 'Clean hold.' : 'Clean conversion.'}</strong>
                <p>{line?.expectedResult === 'draw' ? 'Every move held the draw.' : 'Every move kept the win.'} This line is perfected.</p>
              {/if}
            </div>
          </div>
          <button class="btn btn-primary" on:click={() => startAttempt()}>Practice again →</button>
          <a class="btn btn-ghost" href="/">Back to home</a>
        {:else}
          {#if softNote}
            <div class="bubble bubble-soft">
              <div class="bubble-text"><p>{softNote}</p></div>
            </div>
          {/if}
          <div class="status-line">
            {#if phase === 'thinking'}
              <span>Thinking…</span>
            {:else}
              <span>Your move.</span>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .page { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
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

  .lesson-head { display: flex; align-items: baseline; justify-content: space-between; }
  .lesson-name { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #a78bfa; }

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

  @media (max-width: 1000px) {
    .arena-grid { grid-template-columns: 1fr; }
    .arena-board-container { width: min(92vw, 70vh); height: min(92vw, 70vh); padding: 16px; }
  }
</style>
