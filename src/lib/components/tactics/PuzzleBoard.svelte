<script lang="ts">
  import '$lib/styles/board-size.css';
  // The board half of a tactics puzzle: shows the position, takes the learner's
  // moves, checks them against the solution, and plays the opponent's replies.
  // What a right or wrong move MEANS (a hint, a strike, the next puzzle) is
  // left to whoever uses it, through the callbacks.
  import { onMount, onDestroy, untrack } from 'svelte';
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
    puzzle: TacticsPuzzle;
    /** 0 nothing, 1 the piece to move is circled, 2 the move is drawn. */
    hint?: 0 | 1 | 2;
    /** The learner played the last move of the line. */
    onsolved?: () => void;
    /** The learner played a move that is not the solution. */
    onwrong?: () => void;
    /** Whose turn it is, when a puzzle starts and after each move. */
    onturn?: (turn: 'w' | 'b') => void;
  }
  let { puzzle, hint = 0, onsolved, onwrong, onturn }: Props = $props();

  type Phase = 'playing' | 'replying' | 'promotion' | 'solved';

  const engine = createTrainerEngine();
  let game = new Chess();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let boardEl = $state<HTMLDivElement>();
  let mounted = $state(false);
  let phase = $state<Phase>('playing');
  let step = 1;
  let pending = $state<{ from: Square; to: Square } | null>(null);

  const expected = () => {
    const uci = puzzle.moves[step] ?? '';
    return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
  };

  function show(from?: string, to?: string) {
    onturn?.(game.turn());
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
    step = 1; pending = null; phase = 'playing';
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
      phase = 'playing';
      show();
      onwrong?.();
      return;
    }
    const move = game.move({ from, to, promotion: promotion || undefined });
    step++;
    if (step >= puzzle.moves.length) { finish(move.from, move.to); return; }
    phase = 'replying';
    show(move.from, move.to);
    timer = setTimeout(() => {
      const reply = puzzle.moves[step++];
      const answer = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      if (step >= puzzle.moves.length) { finish(answer.from, answer.to); return; }
      phase = 'playing';
      show(answer.from, answer.to);
    }, 450);
  }

  function finish(from: string, to: string) {
    phase = 'solved';
    show(from, to);
    onsolved?.();
  }

  onMount(() => {
    engine.setPremoveEnabled(false);
    engine.mount(boardEl!, onMove);
    engine.lockBoard();
    mounted = true;
  });
  onDestroy(() => { clearTimeout(timer); engine.destroy(); });

  // A new puzzle starts from the beginning.
  $effect(() => {
    if (!mounted) return;
    void puzzle;
    untrack(start);
  });
  // A hint changes the shapes, not the position.
  $effect(() => {
    void hint;
    if (mounted) untrack(() => { if (phase === 'playing') show(); });
  });
</script>

<div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
  <Board bind:el={boardEl} />
</div>
{#if phase === 'promotion' && pending}
  <div class="promotions">
    <span>Promote to</span>
    {#each [['q', 'Queen'], ['r', 'Rook'], ['b', 'Bishop'], ['n', 'Knight']] as [id, name]}
      <button onclick={() => pending && attempt(pending.from, pending.to, id)}>{name}</button>
    {/each}
  </div>
{/if}

<style>
  .board-wrap { width: min(100%, var(--board-d)); aspect-ratio: 1; }
  .promotions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 12px; }
  .promotions span { width: 100%; color: var(--muted); font-size: 12px; font-weight: 800; }
  .promotions button {
    padding: 10px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent;
    color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .promotions button:hover { background: var(--surface-2); }
</style>
