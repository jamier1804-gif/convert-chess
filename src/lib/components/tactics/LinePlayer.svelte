<script lang="ts">
  // The practice of an opening lesson: its lines, played on the board, both sides' moves. Each line twice: first with
  // each move shown, then from memory. A wrong move is taken back with a nudge (the piece to move after one miss, the
  // move itself after two), so a line always ends played through. What counts is the second time round. An opening's
  // variation has one line; a trap has two (spring it, then don't fall for it), each shown from the side that plays it.
  import { onDestroy, onMount } from 'svelte';
  import { Chess, type Square } from 'chess.js';
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import type { LinePart } from '$lib/tactics/catalog';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  interface Props {
    parts: LinePart[];
    onfinish?: (result: { solved: number; firstTry: number }) => void;
    /** How far through, 0 to 1, for the header the lesson page draws on phones. */
    progress?: number;
  }
  let { parts, onfinish, progress = $bindable(0) }: Props = $props();

  const movesIn = (p: LinePart) => p.line.split(/\s+/).filter(Boolean).length;
  let partIndex = $state(0);
  const part = $derived(parts[partIndex]);
  const sans = $derived(part.line.split(/\s+/).filter(Boolean));
  /** Each move as squares, from replaying the line. */
  const steps = $derived.by(() => {
    const g = new Chess();
    return sans.map((san) => { const m = g.move(san); return { san: m.san, from: m.from, to: m.to, promotion: m.promotion }; });
  });
  const totalMoves = $derived(parts.reduce((n, p) => n + movesIn(p), 0));
  const movesBefore = $derived(parts.slice(0, partIndex).reduce((n, p) => n + movesIn(p), 0));

  let round = $state<1 | 2>(1);
  let ply = $state(0);
  let misses = $state(0);
  let firstTry = $state(0);
  let note = $state('');
  /** Between the rounds of a line ('memory'), or between lines ('next'). */
  let pause = $state<'memory' | 'next' | null>(null);

  $effect(() => { progress = (2 * movesBefore + (round - 1) * steps.length + ply) / (2 * totalMoves || 1); });

  const engine = createTrainerEngine();
  let boardEl = $state<HTMLDivElement>();
  let game = new Chess();
  let fx = $state<{ dest: string; kind: 'ok' | 'bad'; id: number } | null>(null);
  let fxTimer: ReturnType<typeof setTimeout> | undefined;
  function flash(dest: string, kind: 'ok' | 'bad') {
    clearTimeout(fxTimer);
    fx = { dest, kind, id: Date.now() };
    fxTimer = setTimeout(() => { fx = null; }, 600);
  }

  /** Redraw: the position, the last move, and the nudge for the move to find. */
  function show(last?: { from: string; to: string }) {
    engine.loadFen(game.fen());
    engine.syncBoard(last ? [last.from as never, last.to as never] : undefined);
    engine.clearShapes();
    if (pause || ply >= steps.length) { engine.lockBoard(); return; }
    engine.enableUserMoves();
    const want = steps[ply];
    if (round === 1 || misses >= 2) engine.drawArrow(want.from, want.to);
    else if (misses === 1) engine.circleSquare(want.from);
  }

  function start(r: 1 | 2) {
    round = r; ply = 0; misses = 0; note = ''; pause = null;
    game = new Chess();
    show();
  }

  /** The next line: the board turns to its side first, and is drawn once the turn has settled (a flip rebuilds it). */
  function nextPart() {
    partIndex++;
    pause = null;
    engine.setOrientation(parts[partIndex].orientation ?? 'white');
    requestAnimationFrame(() => requestAnimationFrame(() => start(1)));
  }

  function onMove(from: string, to: string) {
    if (pause || ply >= steps.length) return;
    const want = steps[ply];
    if (from !== want.from || to !== want.to) {
      flash(to, 'bad');
      misses++;
      note = misses >= 2 ? `It's ${want.san}: follow the arrow.` : 'Not this move in this line. The piece to move is circled.';
      show(ply ? steps[ply - 1] : undefined);
      return;
    }
    flash(to, 'ok');
    game.move({ from: from as Square, to: to as Square, promotion: want.promotion ?? 'q' });
    if (round === 2 && misses === 0) firstTry++;
    misses = 0; note = '';
    ply++;
    if (ply >= steps.length) {
      if (round === 1) pause = 'memory';
      else if (partIndex < parts.length - 1) pause = 'next';
      else onfinish?.({ solved: totalMoves, firstTry });
    }
    show(want);
  }

  /** The opening's name after the moves played so far. */
  const nameNow = $derived.by(() => {
    let name = '';
    for (const [at, n] of Object.entries(part.names ?? {})) if (Number(at) <= ply) name = n;
    return name;
  });

  const numbered = (upto: number) => sans.slice(0, upto).map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ');
  const orientation = $derived(part.orientation ?? 'white');
  const several = $derived(parts.length > 1);

  onMount(() => {
    engine.setPremoveEnabled(false);
    // Both sides' moves are the learner's; the side shown at the bottom is set before the board is built, so it is not
    // rebuilt (and its arrows lost) by a flip straight after.
    engine.setAnalysisMode(true);
    engine.setOrientation(parts[0].orientation ?? 'white');
    engine.mount(boardEl!, onMove);
    start(1);
  });
  onDestroy(() => { clearTimeout(fxTimer); engine.destroy(); });
</script>

<div class="stage">
  <div class="board-col">
    <div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} />
      {#if fx}{#key fx.id}<MoveEffect dest={fx.dest} correct={fx.kind === 'ok'} {orientation} />{/key}{/if}
    </div>
  </div>

  <aside class="panel ui-card">
    <div class="count">
      <span class="ui-eyebrow">{several ? part.title : 'Play the line'} · {round === 1 ? 'with the moves shown' : 'from memory'}</span>
      <span class="ui-bar"><i style="width:{progress * 100}%"></i></span>
    </div>
    {#if pause}
      <div class="result" aria-live="polite">
        <strong>{several ? part.title : `That's the ${part.title}`}</strong>
        <p>{numbered(steps.length)}</p>
        {#if nameNow}<p class="name">{nameNow}</p>{/if}
        <p>{pause === 'memory' ? 'Now play it again without the arrows.' : `Next: ${parts[partIndex + 1].title.toLowerCase()}.`}</p>
      </div>
      {#if pause === 'memory'}
        <button class="ui-btn" onclick={() => start(2)}>Play it from memory →</button>
      {:else}
        <button class="ui-btn" onclick={nextPart}>{parts[partIndex + 1].title} →</button>
      {/if}
    {:else}
      <div class="ask" aria-live="polite">
        <strong>{ply % 2 ? 'Black' : 'White'} to move</strong>
        <p>{note || (ply === 0 && round === 1 && part.goal ? part.goal : round === 1 ? `Play ${several ? 'the line' : `the ${part.title}`}, both sides' moves. Follow the arrow.` : `${several ? 'The line' : `The ${part.title}`} from memory, both sides' moves.`)}</p>
        {#if ply}<p class="moves">{numbered(ply)}</p>{/if}
        {#if nameNow}<p class="name">{nameNow}</p>{/if}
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
  .moves { font-variant-numeric: tabular-nums; }
  .name { color: var(--accent); font-size: 13px !important; font-weight: 800; }
  /* Phone layout is set by the lesson page, so every subject matches. */
</style>
