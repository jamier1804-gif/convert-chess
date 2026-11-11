<script lang="ts">
  import '$lib/styles/board-size.css';
  // "Spot it" questions: a real position and a question about its structure
  // ("Find the isolated pawn."). The learner clicks a square. Which squares are
  // right was decided by the checker that found the position, and the sentence
  // shown afterwards comes from the same place.
  import { onMount, onDestroy, untrack } from 'svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import type { SpotQuestion } from '$lib/strategy/detect';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  type Question = SpotQuestion & { id: string };

  interface Props {
    questions: Question[];
    onsolved?: (id: string, firstTry: boolean) => void;
    onfinish?: (result: { solved: number; firstTry: number }) => void;
    /** How far through, 0 to 1, for the header the lesson page draws on phones. */
    progress?: number;
  }
  let { questions, onsolved, onfinish, progress = $bindable(0) }: Props = $props();

  const engine = createTrainerEngine();
  let boardEl = $state<HTMLDivElement>();
  let mounted = $state(false);

  let index = $state(0);
  let misses = $state(0);
  let answered = $state(false);
  let solved = $state(0);
  let firstTry = $state(0);
  let note = $state('');

  $effect(() => { progress = solved / questions.length; });
  const question = $derived(questions[index]);
  const last = $derived(index === questions.length - 1);

  const reveal = () => engine.setAutoSquares(question.answers.map((square) => ({ square, brush: 'g' as const, fill: true })));

  function start() {
    misses = 0; answered = false; note = '';
    engine.loadFen(question.fen);
    engine.setOrientation(question.side === 'w' ? 'white' : 'black');
    engine.setAutoSquares(undefined);
    engine.clearShapes();
    engine.syncBoard(undefined);
    engine.lockBoard();
  }

  // The green or red sparkle on the square a move lands on.
  let fx = $state<{ dest: string; kind: 'ok' | 'bad'; id: number } | null>(null);
  let fxTimer: ReturnType<typeof setTimeout> | undefined;
  function flash(dest: string, kind: 'ok' | 'bad') {
    clearTimeout(fxTimer);
    fx = { dest, kind, id: Date.now() };
    fxTimer = setTimeout(() => { fx = null; }, 600);
  }

  function click(square: string) {
    if (answered) return;
    if (question.answers.includes(square as never)) {
      flash(square, 'ok');
      const unaided = misses === 0;
      answered = true;
      solved++;
      if (unaided) firstTry++;
      reveal();
      note = question.note;
      onsolved?.(question.id, unaided);
      return;
    }
    flash(square, 'bad');
    misses++;
    note = misses >= 2 ? 'Not that one. The right squares are marked: click one.' : 'Not that one. Look again.';
    if (misses >= 2) reveal();
  }

  function next() {
    if (last) { onfinish?.({ solved, firstTry }); return; }
    index++;
  }

  onMount(() => {
    engine.setPremoveEnabled(false);
    engine.mount(boardEl!, undefined, click);
    mounted = true;
  });
  onDestroy(() => { clearTimeout(fxTimer); engine.destroy(); });

  $effect(() => {
    if (!mounted) return;
    void question;
    untrack(start);
  });
</script>

<div class="stage">
  <div class="board-col">
    <div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} />
      {#if fx}{#key fx.id}<MoveEffect dest={fx.dest} correct={fx.kind === 'ok'} orientation={question.side === 'w' ? 'white' : 'black'} />{/key}{/if}
    </div>
  </div>

  <aside class="panel ui-card">
    <div class="count">
      <span class="ui-eyebrow">Question {index + 1} of {questions.length}</span>
      <span class="ui-bar"><i style="width:{(solved / questions.length) * 100}%"></i></span>
    </div>

    {#if answered}
      <div class="result" aria-live="polite">
        <strong>Right</strong>
        <p>{note}</p>
      </div>
      <button class="ui-btn" onclick={next}>{last ? 'Finish lesson' : 'Next question'} →</button>
    {:else}
      <div class="ask" aria-live="polite">
        <strong>{question.prompt}</strong>
        <p>{note || 'Click a square on the board.'}</p>
      </div>
    {/if}
  </aside>
</div>

<style>
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .board-wrap { position: relative; width: min(100%, var(--board-d)); aspect-ratio: 1; }
  .panel { display: grid; gap: 18px; padding: 22px; }
  .count { display: grid; gap: 8px; }
  .ask strong, .result strong { display: block; font-size: 17px; font-weight: 900; letter-spacing: -.02em; }
  .result strong { color: var(--accent); }
  .ask p, .result p { margin: 6px 0 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  /* Phone layout is set by the lesson page, so every subject matches. */
</style>
