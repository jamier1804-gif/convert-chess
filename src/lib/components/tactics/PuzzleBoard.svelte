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
  import MoveEffect from '$lib/components/MoveEffect.svelte';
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
    /** The learner played a move that is not the solution; with `accept`'s reply, the move and the answer that beats it. */
    onwrong?: (refuted?: { san: string; reply: string }) => void;
    /** Whose turn it is, when a puzzle starts and after each move. */
    onturn?: (turn: 'w' | 'b') => void;
    /**
     * For a one-move puzzle from a real game, where more than one move can be right: asked about a move that is not
     * the stored answer, it says whether that move is just as good (an engine check). The board waits for it. With a
     * `reply` (UCI) for a move that is not good enough, the board plays the move and that reply, then takes both back.
     */
    accept?: (uci: string, fen: string) => Promise<boolean | { ok: boolean; reply?: string | null }>;
    /** The move the learner played that solved it, for the panel to name. */
    onplayed?: (san: string) => void;
    /** Show the position before the opponent's move and play it in, as it happened in the game. */
    animateSetup?: boolean;
    /**
     * Play a position out instead of stopping at the end of the stored line: after each of the learner's moves it is
     * asked for the opponent's reply and the best answer to it (for the hints), or null to end there. Every move after
     * the first is then judged by `accept`.
     */
    extend?: (fen: string) => Promise<{ reply: string; best: string | null } | null>;
    /** The opponent's reply while a position is played out. */
    onreply?: (san: string) => void;
  }
  let { puzzle, hint = 0, onsolved, onwrong, onturn, accept, onplayed, animateSetup = false, extend, onreply }: Props = $props();

  type Phase = 'playing' | 'replying' | 'promotion' | 'solved';

  const engine = createTrainerEngine();
  let game = new Chess();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let boardEl = $state<HTMLDivElement>();
  let mounted = $state(false);
  let phase = $state<Phase>('playing');
  let step = 1;
  /** The line so far: the stored moves, then whatever `extend` adds. */
  let line: string[] = [];
  /** Bumped on every new puzzle, so an engine answer for the last one is dropped. */
  let token = 0;
  let pending = $state<{ from: Square; to: Square } | null>(null);

  const expected = () => {
    const uci = line[step] ?? '';
    return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
  };

  function show(from?: string, to?: string) {
    onturn?.(game.turn());
    engine.loadFen(game.fen());
    engine.syncBoard(from && to ? [from as never, to as never] : undefined);
    if (phase === 'playing') engine.enableUserMoves(); else engine.lockBoard();
    engine.clearShapes();
    if (phase === 'playing' && hint > 0 && expected().from) {
      const move = expected();
      if (hint === 1) engine.circleSquare(move.from); else engine.drawArrow(move.from, move.to);
    }
  }

  function start() {
    clearTimeout(timer);
    game = new Chess(puzzle.fen);
    token++;
    line = [...puzzle.moves];
    const setup = line[0];
    // The learner plays the side not making the setup move.
    orientation = game.turn() === 'w' ? 'black' : 'white';
    engine.setOrientation(orientation);
    step = 1; pending = null;
    const play = () => {
      const move = game.move({ from: setup.slice(0, 2), to: setup.slice(2, 4), promotion: setup[4] });
      phase = 'playing';
      show(move.from, move.to);
    };
    if (!animateSetup) { play(); return; }
    phase = 'replying';
    show();
    timer = setTimeout(play, 700);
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

  // The green or red sparkle on the square a move lands on.
  let fx = $state<{ dest: string; kind: 'ok' | 'bad'; id: number } | null>(null);
  let fxTimer: ReturnType<typeof setTimeout> | undefined;
  function flash(dest: string, kind: 'ok' | 'bad') {
    clearTimeout(fxTimer);
    fx = { dest, kind, id: Date.now() };
    fxTimer = setTimeout(() => { fx = null; }, 600);
  }
  let orientation = $state<'white' | 'black'>('white');

  function wrong(to: string) {
    flash(to, 'bad');
    phase = 'playing';
    show();
    onwrong?.();
  }

  /** Play the wrong move and the answer that beats it, then take both back for another try. */
  function refute(from: string, to: string, promotion: string, reply: string) {
    flash(to, 'bad');
    let mine, theirs;
    try {
      mine = game.move({ from, to, promotion: promotion || undefined });
      theirs = new Chess(game.fen()).move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
    } catch {
      if (mine) game.undo();
      wrong(to);
      return;
    }
    phase = 'replying';
    show(mine.from, mine.to);
    onwrong?.({ san: mine.san, reply: theirs.san });
    timer = setTimeout(() => {
      game.move(theirs.san);
      show(theirs.from, theirs.to);
      engine.drawArrow(theirs.from, theirs.to, 'red');
      timer = setTimeout(() => {
        game.undo(); game.undo();
        phase = 'playing';
        show();
      }, 2200);
    }, 600);
  }

  function attempt(from: string, to: string, promotion = '') {
    pending = null;
    const want = expected();
    if (from !== want.from || to !== want.to || (promotion || '') !== (want.promotion ?? '')) {
      // A real game's position can have more than one good move: let the engine judge it before calling it wrong.
      if (accept && (extend || (line.length === 2 && step === 1))) {
        const fen = game.fen();
        const legal = new Chess(fen).moves({ verbose: true }).some((m) => m.from === from && m.to === to);
        if (!legal) { wrong(to); return; }
        phase = 'replying';
        show();
        const uci = from + to + (promotion || '');
        const id = token;
        void accept(uci, fen).then((verdict) => {
          if (id !== token) return;
          const ok = typeof verdict === 'boolean' ? verdict : verdict.ok;
          const reply = typeof verdict === 'boolean' ? null : verdict.reply;
          if (!ok && reply) { refute(from, to, promotion, reply); return; }
          if (!ok) { wrong(to); return; }
          flash(to, 'ok');
          const move = game.move({ from, to, promotion: promotion || undefined });
          onplayed?.(move.san);
          step = line.length;
          if (extend) { carryOn(move.from, move.to); return; }
          finish(move.from, move.to);
        });
        return;
      }
      wrong(to);
      return;
    }
    flash(to, 'ok');
    const move = game.move({ from, to, promotion: promotion || undefined });
    onplayed?.(move.san);
    step++;
    if (step >= line.length) {
      if (extend) carryOn(move.from, move.to); else finish(move.from, move.to);
      return;
    }
    phase = 'replying';
    show(move.from, move.to);
    timer = setTimeout(() => {
      const reply = line[step++];
      const answer = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      if (step >= line.length) { finish(answer.from, answer.to); return; }
      phase = 'playing';
      show(answer.from, answer.to);
    }, 450);
  }

  /** Playing a position out: ask for the opponent's reply, play it, and hand the board back, or end the line there. */
  function carryOn(from: string, to: string) {
    phase = 'replying';
    show(from, to);
    if (game.isGameOver()) { finish(from, to); return; }
    const id = token;
    const asked = Date.now();
    void extend!(game.fen()).then((next) => {
      if (id !== token) return;
      if (!next) { finish(from, to); return; }
      // A beat before the reply, as if the opponent thought about it.
      timer = setTimeout(() => {
        let answer;
        try { answer = game.move({ from: next.reply.slice(0, 2), to: next.reply.slice(2, 4), promotion: next.reply[4] }); } catch { finish(from, to); return; }
        line.push(next.reply, next.best ?? '');
        step = line.length - 1;
        onreply?.(answer.san);
        if (!next.best || game.isGameOver()) { finish(answer.from, answer.to); return; }
        phase = 'playing';
        show(answer.from, answer.to);
      }, Math.max(0, 450 - (Date.now() - asked)));
    }).catch(() => { if (id === token) finish(from, to); });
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
  onDestroy(() => { clearTimeout(fxTimer); clearTimeout(timer); engine.destroy(); });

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
  {#if fx}{#key fx.id}<MoveEffect dest={fx.dest} correct={fx.kind === 'ok'} orientation={orientation} />{/key}{/if}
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
  .board-wrap { position: relative; width: min(100%, var(--board-d)); aspect-ratio: 1; }
  .promotions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 12px; }
  .promotions span { width: 100%; color: var(--muted); font-size: 12px; font-weight: 800; }
  .promotions button {
    padding: 10px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent;
    color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .promotions button:hover { background: var(--surface-2); }
</style>
