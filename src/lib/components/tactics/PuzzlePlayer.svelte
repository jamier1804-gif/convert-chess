<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Chess, type Square } from 'chess.js';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import Board from '$lib/components/Board.svelte';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import type { TacticsPuzzle } from '$lib/tactics/pick';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  interface Props {
    puzzles: TacticsPuzzle[];
    /** The line asked of the learner, shown while a puzzle is open. */
    ask: string;
    /** How many of the first puzzles start with the piece to move circled. */
    guided?: number;
    onsolved?: (id: string, firstTry: boolean) => void;
    onfinish?: (result: { solved: number; firstTry: number }) => void;
  }
  let { puzzles, ask, guided = 0, onsolved, onfinish }: Props = $props();

  type Phase = 'playing' | 'replying' | 'promotion' | 'solved';

  const engine = createTrainerEngine();
  let game = new Chess();
  let boardEl = $state<HTMLDivElement>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  let index = $state(0);
  let step = $state(1);
  let phase = $state<Phase>('playing');
  let note = $state('');
  let misses = $state(0);
  /** 0 none, 1 the piece to move is circled, 2 the move is drawn. */
  let hint = $state(0);
  /** Whose turn it is, kept as state because chess.js is not reactive. */
  let turn = $state<'w' | 'b'>('w');
  let pending = $state<{ from: Square; to: Square } | null>(null);
  let firstTry = $state(0);
  let solved = $state(0);

  const puzzle = $derived(puzzles[index]);
  const last = $derived(index === puzzles.length - 1);

  const expected = () => {
    const uci = puzzle?.moves[step] ?? '';
    return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
  };

  function show(from?: string, to?: string) {
    turn = game.turn();
    engine.loadFen(game.fen());
    engine.syncBoard(from && to ? [from as never, to as never] : undefined);
    if (phase === 'playing') engine.enableUserMoves(); else engine.lockBoard();
    engine.clearShapes();
    if (phase === 'playing' && hint > 0) {
      const move = expected();
      if (hint === 1) engine.circleSquare(move.from); else engine.drawArrow(move.from, move.to);
    }
  }

  function start() {
    clearTimeout(timer);
    game = new Chess(puzzle.fen);
    const setup = puzzle.moves[0];
    const move = game.move({ from: setup.slice(0, 2), to: setup.slice(2, 4), promotion: setup[4] });
    engine.setOrientation(game.turn() === 'w' ? 'white' : 'black');
    step = 1; misses = 0; pending = null; phase = 'playing';
    hint = index < guided ? 1 : 0;
    note = '';
    show(move.from, move.to);
  }

  function onMove(from: string, to: string) {
    if (phase !== 'playing') return;
    if (game.get(from as Square)?.type === 'p' && (to[1] === '1' || to[1] === '8')) {
      pending = { from: from as Square, to: to as Square };
      phase = 'promotion';
      show();
      return;
    }
    attempt(from, to);
  }

  function attempt(from: string, to: string, promotion = '') {
    pending = null;
    const want = expected();
    if (from !== want.from || to !== want.to || (promotion || '') !== (want.promotion ?? '')) {
      misses++;
      note = misses >= 2 ? 'Not that one. Here is where to look.' : 'Not quite. Try another move.';
      if (misses >= 2 && hint < 1) hint = 1;
      phase = 'playing';
      show();
      return;
    }
    const move = game.move({ from, to, promotion: promotion || undefined });
    step++;
    if (step >= puzzle.moves.length) { finishPuzzle(move.from, move.to); return; }
    phase = 'replying';
    hint = 0;
    note = '';
    show(move.from, move.to);
    timer = setTimeout(() => {
      const reply = puzzle.moves[step++];
      const answer = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      if (step >= puzzle.moves.length) { finishPuzzle(answer.from, answer.to); return; }
      phase = 'playing';
      hint = 0;
      note = 'Good. Find the next move.';
      show(answer.from, answer.to);
    }, 450);
  }

  function finishPuzzle(from: string, to: string) {
    const unaided = misses === 0 && hint === 0 && index >= guided;
    phase = 'solved';
    hint = 0;
    solved++;
    if (unaided) firstTry++;
    note = puzzle.note;
    show(from, to);
    onsolved?.(puzzle.id, unaided);
  }

  function showHint() {
    if (phase !== 'playing') return;
    hint = Math.min(2, hint + 1);
    show();
  }

  function next() {
    if (last) { onfinish?.({ solved, firstTry }); return; }
    index++;
    start();
  }

  onMount(() => {
    engine.setPremoveEnabled(false);
    engine.mount(boardEl!, onMove);
    engine.lockBoard();
    start();
  });
  onDestroy(() => { clearTimeout(timer); engine.destroy(); });
</script>

<div class="stage">
  <div class="board-col">
    <div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} />
    </div>
  </div>

  <aside class="panel ui-card">
    <div class="count">
      <span class="ui-eyebrow">Puzzle {index + 1} of {puzzles.length}</span>
      <span class="ui-bar"><i style="width:{(solved / puzzles.length) * 100}%"></i></span>
    </div>

    {#if phase === 'solved'}
      <div class="result" aria-live="polite">
        <strong>Solved</strong>
        <p>{puzzle.note}</p>
      </div>
      <button class="ui-btn" onclick={next}>{last ? 'Finish lesson' : 'Next puzzle'} →</button>
    {:else}
      <div class="ask" aria-live="polite">
        <strong>{turn === 'w' ? 'White' : 'Black'} to move</strong>
        <p>{note || ask}</p>
      </div>
      {#if phase === 'promotion' && pending}
        <div class="promotions">
          <span>Promote to</span>
          {#each [['q', 'Queen'], ['r', 'Rook'], ['b', 'Bishop'], ['n', 'Knight']] as [id, name]}
            <button onclick={() => pending && attempt(pending.from, pending.to, id)}>{name}</button>
          {/each}
        </div>
      {:else}
        <button class="hint" onclick={showHint} disabled={phase !== 'playing' || hint >= 2}>
          {hint === 0 ? 'Show a hint' : hint === 1 ? 'Show the move' : 'Move shown'}
        </button>
      {/if}
    {/if}
  </aside>
</div>

<style>
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .board-wrap { width: min(100%, 560px); aspect-ratio: 1; }
  .panel { display: grid; gap: 18px; padding: 22px; }
  .count { display: grid; gap: 8px; }
  .ask strong, .result strong { display: block; font-size: 17px; font-weight: 900; letter-spacing: -.02em; }
  .result strong { color: var(--accent); }
  .ask p, .result p { margin: 6px 0 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  .hint, .promotions button {
    padding: 11px 16px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent;
    color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .hint:hover:not(:disabled), .promotions button:hover { background: var(--surface-2); }
  .hint:disabled { opacity: .5; cursor: default; }
  .promotions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .promotions span { width: 100%; color: var(--muted); font-size: 12px; font-weight: 800; }
  @media (max-width: 860px) {
    .stage { grid-template-columns: 1fr; }
    /* Phones: the instructions on top, the board below, as on every other mode. */
    .panel { order: -1; }
  }
</style>
