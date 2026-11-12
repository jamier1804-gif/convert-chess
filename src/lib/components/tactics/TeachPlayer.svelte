<script lang="ts">
  import '$lib/styles/board-size.css';
  // The taught part of a lesson, in the endgame lessons' shape: the coach says
  // the idea and names the move, the learner plays it, wrong tries are played
  // out and explained, and a test scene leaves the learner to find the move.
  import { onMount, onDestroy, untrack } from 'svelte';
  import { Chess } from 'chess.js';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import type { TeachScene, TeachStep } from '$lib/tactics/teach';
  import type { Arrow, ArrowBrush, Square } from '$lib/types';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  interface Props {
    scenes: TeachScene[];
    /** What the lesson is about, said at the very start, before the first move. */
    intro?: string[];
    onfinish?: () => void;
    /** How far through the lesson, 0 to 1, for the header the lesson page draws on phones. */
    progress?: number;
  }
  let { scenes, intro = [], onfinish, progress = $bindable(0) }: Props = $props();

  // waiting: the learner moves. replying: the board plays the answer.
  // explained: the step is over and the panel says why. sceneDone: the scene's closing lines.
  type Phase = 'waiting' | 'replying' | 'explained' | 'sceneDone';

  const engine = createTrainerEngine();
  let game = new Chess();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let boardEl = $state<HTMLDivElement>();
  let mounted = $state(false);
  let sceneIndex = $state(0);
  let stepIndex = $state(0);
  let phase = $state<Phase>('waiting');
  let note = $state('');
  let misses = $state(0);
  let showHint = $state(false);
  /** What the panel says after a played-out wrong move. */
  let lesson = $state<string[]>([]);
  let retry = $state(false);

  const scene = $derived(scenes[sceneIndex]);
  const step = $derived<TeachStep>(scene.steps[stepIndex]);
  const isTest = $derived(scene.role === 'test');
  const lastStep = $derived(stepIndex === scene.steps.length - 1);
  const lastScene = $derived(sceneIndex === scenes.length - 1);
  $effect(() => { progress = (sceneIndex + (phase === 'sceneDone' ? 1 : stepIndex / scene.steps.length)) / scenes.length; });
  const brush = { green: 'g', red: 'r', blue: 'b', yellow: 'y' } as const;

  /**
   * A step's arrows. Its highlighted squares are not drawn: they distracted more than they showed (the endgame lessons
   * keep squares for the Rule of the Square alone, where the box is the lesson; see lessonVisuals.ts).
   */
  function overlay(): [Arrow[], Square[]] {
    const arrows: Arrow[] = step.visuals.arrows.map((a) => ({ orig: a.from, dest: a.to, brush: brush[a.color] as ArrowBrush }));
    return [arrows, []];
  }

  let orientation = $state<'white' | 'black'>('white');

  function show(fen: string, last?: [string, string], withOverlay = false) {
    game = new Chess(fen);
    engine.loadFen(fen);
    engine.setOrientation(orientation);
    engine.syncBoard(last as never);
    if (phase === 'waiting') engine.enableUserMoves(); else engine.lockBoard();
    engine.clearShapes();
    if (withOverlay && !isTest) engine.setAutoArrowsAndSquares(...overlay());
    else engine.setAutoArrowsAndSquares([], []);
  }

  function begin() {
    clearTimeout(timer);
    phase = 'waiting';
    note = '';
    misses = 0;
    showHint = false;
    lesson = [];
    retry = false;
    orientation = new Chess(step.fen).turn() === 'w' ? 'white' : 'black';
    show(step.fen, undefined, true);
  }

  // The green or red sparkle on the square a move lands on: green is the move, red a mistake, amber a sound move that is not the one taught.
  let fx = $state<{ dest: string; kind: 'ok' | 'bad' | 'neutral'; id: number } | null>(null);
  let fxTimer: ReturnType<typeof setTimeout> | undefined;
  function flash(dest: string, kind: 'ok' | 'bad' | 'neutral') {
    clearTimeout(fxTimer);
    fx = { dest, kind, id: Date.now() };
    fxTimer = setTimeout(() => { fx = null; }, 600);
  }

  function played(from: string, to: string) {
    if (phase !== 'waiting') return;
    const move = new Chess(step.fen).moves({ verbose: true }).find((m) => m.from === from && m.to === to);
    if (!move) { show(step.fen, undefined, true); return; }
    const full = move.from + move.to + (move.promotion ?? '');
    const after = new Chess(step.fen);
    after.move({ from, to, promotion: move.promotion });
    const wrong = step.refutations?.[full];

    if (full === step.uci) {
      flash(to, 'ok');
      phase = 'replying';
      show(after.fen(), [from, to]);
      // A lesson step explains itself before the move, so it moves straight on; a mistake and a test explain after.
      const explains = step.flawed || isTest;
      answer(step.reply, () => {
        lesson = step.after;
        if (explains) phase = 'explained'; else forward();
      });
    } else if (wrong) {
      flash(to, 'bad');
      phase = 'replying';
      show(after.fen(), [from, to]);
      retry = true;
      answer(wrong.reply, () => { lesson = wrong.text; phase = 'explained'; });
    } else if (!step.flawed && step.accepted?.includes(full)) {
      // As good as the lesson's move: say so, then go back to follow the lesson's line.
      flash(to, 'neutral');
      note = `${move.san} works too. The lesson follows ${step.san}, so try that one.`;
      show(step.fen, undefined, true);
    } else {
      misses++;
      flash(to, 'bad');
      note = misses >= 2 ? 'Not that one. Here is where to look.' : 'Not quite. Try another move.';
      if (misses >= 2) showHint = true;
      show(step.fen, undefined, true);
    }
  }

  /** The board plays the opponent's scripted answer, then `done` runs. */
  function answer(reply: { uci: string; san: string } | undefined, done: () => void) {
    timer = setTimeout(() => {
      if (reply) {
        const g = new Chess(game.fen());
        const m = g.move({ from: reply.uci.slice(0, 2), to: reply.uci.slice(2, 4), promotion: reply.uci[4] });
        show(g.fen(), [m.from, m.to]);
      }
      done();
    }, reply ? 700 : 300);
  }

  /** On from a finished step: the next step, the scene's closing lines, or the next scene. */
  function forward() {
    if (!lastStep) { stepIndex++; return; }
    if (scene.done.length && phase !== 'sceneDone') { phase = 'sceneDone'; return; }
    if (!lastScene) { sceneIndex++; stepIndex = 0; return; }
    onfinish?.();
  }

  function advance() {
    if (retry) { attempt++; return; }
    forward();
  }
  let attempt = $state(0);

  onMount(() => {
    engine.setPremoveEnabled(false);
    engine.mount(boardEl!, played);
    engine.lockBoard();
    mounted = true;
  });
  onDestroy(() => { clearTimeout(timer); clearTimeout(fxTimer); engine.destroy(); });

  // A new scene or step starts from its position.
  $effect(() => {
    if (!mounted) return;
    void sceneIndex; void stepIndex; void attempt;
    untrack(begin);
  });
</script>

<div class="stage">
  <div class="board-col">
    <div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} />
      {#if fx}{#key fx.id}<MoveEffect dest={fx.dest} correct={fx.kind === 'ok'} neutral={fx.kind === 'neutral'} orientation={orientation} />{/key}{/if}
    </div>
  </div>

  <aside class="panel ui-card">
    <div class="count">
      <span class="ui-eyebrow">{scene.title ?? 'Lesson'}</span>
      <span class="ui-bar"><i style="width:{((sceneIndex + (phase === 'sceneDone' ? 1 : stepIndex / scene.steps.length)) / scenes.length) * 100}%"></i></span>
    </div>

    {#if phase === 'sceneDone'}
      <div class="say" aria-live="polite">
        {#each scene.done as line}<p>{line}</p>{/each}
      </div>
      <button class="ui-btn" onclick={advance}>{lastScene ? 'Finish' : 'Next'} →</button>
    {:else if phase === 'explained'}
      <div class="say" aria-live="polite">
        {#each (isTest ? step.text : lesson) as line}<p>{line}</p>{/each}
      </div>
      <button class="ui-btn" onclick={advance}>{retry ? 'Try again' : lastStep && !scene.done.length && lastScene ? 'Finish' : 'Continue'} →</button>
    {:else}
      <div class="say" aria-live="polite">
        {#if isTest}
          {#each scene.ask as line}<p>{line}</p>{/each}
        {:else}
          {#if sceneIndex === 0 && stepIndex === 0 && intro.length}
            <div class="intro">{#each intro as line}<p>{line}</p>{/each}</div>
          {/if}
          {#each step.text as line}<p>{line}</p>{/each}
          <p class="play">Play {step.san}.</p>
        {/if}
        {#if note}<p class="note">{note}</p>{/if}
        {#if !isTest && step.visuals.note}<p class="legend">{step.visuals.note}</p>{/if}
      </div>
      {#if isTest && step.hint}
        {#if showHint}<p class="hintline">{step.hint}</p>
        {:else}<button class="hint" onclick={() => (showHint = true)}>Show a hint</button>{/if}
      {/if}
    {/if}
  </aside>
</div>

<style>
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .board-wrap { position: relative; width: min(100%, var(--board-d)); aspect-ratio: 1; }
  .panel { display: grid; gap: 18px; padding: 22px; }
  .count { display: grid; gap: 8px; }
  /* The coach's words, in the endgame lessons' bubble and type size so every subject reads the same. */
  .say { display: grid; gap: 10px; padding: 14px 15px; border: 1px solid #2b4234; border-radius: 13px; background: #22382a; }
  .say p { margin: 0; color: #eeeae3; font-size: 1.0625rem; line-height: 1.55; }
  .say .intro { display: grid; gap: 10px; padding-bottom: 12px; margin-bottom: 2px; border-bottom: 1px solid #2b4234; }
  .say .intro p { font-size: 1.0625rem; }
  .say .play { font-weight: 900; color: #b6eb88; }
  .say .note { color: #c8c5bd; }
  .say .legend { color: #9a978f; font-size: .875rem; }
  .hint {
    padding: 11px 16px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent;
    color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .hint:hover { background: var(--surface-2); }
  .hintline { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.5; }
  /* Phone layout (header, bubble, full-width board) is set by the lesson page, so every subject matches. */
</style>
