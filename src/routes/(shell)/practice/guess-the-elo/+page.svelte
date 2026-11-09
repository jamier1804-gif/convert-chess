<script lang="ts">
  import '$lib/styles/board-size.css';
  // Guess the Elo: watch one real game, guess how strong the players were, then see the answer and the game graded
  // in place (eval bar and a mark on every move). Games are in static/guess-elo-pool.json (scripts/build-guess-elo.mjs).
  import { onDestroy, onMount } from 'svelte';
  import { Chess } from 'chess.js';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import MoveIcon from '$lib/components/review/MoveIcon.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { analyzeGame, type ReviewResult } from '$lib/review/analyze';
  import { CLASS_META } from '$lib/review/classMeta';
  import type { MoveClass } from '$lib/review/types';

  interface Game { id: string; whiteElo: number; blackElo: number; avg: number; winner: 'white' | 'black' | null; speed: string; opening: string; moves: string; plies: number }
  const LOW = 600, HIGH = 2600;
  type Stage = 'loading' | 'ready' | 'guess' | 'reveal' | 'error';

  let stage = $state<Stage>('loading');
  let pool: Game[] = [];
  let game = $state<Game | null>(null);
  let guess = $state(1400);
  let score = $state(0);
  let ply = $state(0);
  let playing = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  let analysis = $state<ReviewResult | null>(null);
  let grading = $state<{ done: number; total: number } | null>(null);
  let failed = $state(false);
  let abort: AbortController | undefined;

  const sans = $derived(game ? game.moves.split(' ') : []);
  /** A position and the squares just moved for each ply. */
  const steps = $derived.by(() => {
    if (!game) return [] as { fen: string; from?: string; to?: string }[];
    const c = new Chess();
    const out: { fen: string; from?: string; to?: string }[] = [{ fen: c.fen() }];
    for (const san of sans) { const m = c.move(san); out.push({ fen: c.fen(), from: m.from, to: m.to }); }
    return out;
  });
  const step = $derived(steps[ply] ?? steps[0]);
  const highlights = $derived(step?.from && step.to ? [step.from, step.to] : []);
  const move = $derived(analysis && ply > 0 ? analysis.moves[ply - 1] : null);
  /** Share of the bar that is White's: a smooth curve of the engine score. */
  const whiteShare = $derived.by(() => {
    if (!analysis) return 50;
    const cp = ply === 0 ? analysis.startCp : analysis.moves[ply - 1].cp;
    return Math.round(50 + 50 * (2 / (1 + Math.exp(-cp / 400)) - 1));
  });
  const evalLabel = $derived.by(() => {
    if (!analysis) return '';
    const m = ply === 0 ? null : analysis.moves[ply - 1];
    if (m?.mate != null && m.mate !== 0) return `M${Math.abs(m.mate)}`;
    const cp = ply === 0 ? analysis.startCp : m!.cp;
    return `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)}`;
  });
  const counts = $derived.by(() => {
    const out = { w: {} as Record<string, number>, b: {} as Record<string, number> };
    for (const m of analysis?.moves ?? []) out[m.color][m.cls] = (out[m.color][m.cls] ?? 0) + 1;
    return out;
  });
  const FLAGGED: MoveClass[] = ['blunder', 'mistake', 'inaccuracy'];
  const distance = $derived(game ? Math.abs(guess - game.avg) : 0);
  const verdict = $derived(distance <= 100 ? 'Spot on.' : distance <= 250 ? 'Close.' : distance <= 500 ? 'A fair way off.' : 'Well off.');

  onMount(async () => {
    try {
      const response = await fetch('/guess-elo-pool.json');
      if (!response.ok) throw new Error('pool');
      pool = (await response.json()).games as Game[];
      if (!pool.length) throw new Error('empty');
      stage = 'ready';
    } catch { stage = 'error'; }
  });
  onDestroy(() => { clearInterval(timer); abort?.abort(); });

  function start() {
    abort?.abort();
    game = pool[Math.floor(Math.random() * pool.length)];
    guess = 1400; score = 0; ply = 0; analysis = null; grading = null; failed = false;
    stage = 'guess';
    shellEvent('guess_elo_started', 'all');
    play();
  }

  function play() {
    clearInterval(timer);
    if (ply >= sans.length) ply = 0;
    playing = true;
    timer = setInterval(() => { if (ply >= sans.length) { pause(); return; } ply++; }, 900);
  }
  function pause() { clearInterval(timer); playing = false; }
  function stepBy(by: number) { pause(); ply = Math.max(0, Math.min(sans.length, ply + by)); }

  /** Lock in the guess, show the answer, and grade the game while the player reads it. */
  async function lock() {
    if (!game) return;
    pause();
    score = Math.max(0, Math.round(100 - Math.abs(guess - game.avg) / 10));
    stage = 'reveal';
    ply = sans.length;
    shellEvent('guess_elo_finished', 'all');
    abort = new AbortController();
    grading = { done: 0, total: sans.length + 1 };
    try {
      const chess = new Chess();
      for (const san of sans) chess.move(san);
      analysis = await analyzeGame(chess.pgn(), { movetimeMs: 120, signal: abort.signal, onProgress: (done, total) => { grading = { done, total }; } });
      grading = null;
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.warn('guess-the-elo: grading failed', e);
      grading = null; failed = true;
    }
  }
  const resultOf = (g: Game) => (g.winner ? `${g.winner === 'white' ? 'White' : 'Black'} won` : 'Drawn');
</script>

<svelte:head><title>Guess the Elo | ConvertChess</title></svelte:head>

<div class="page">
  <a class="back" href="/practice"><ShellIcon name="back" size={16} /> Practice</a>

  {#if stage === 'loading'}
    <p class="note">Loading games…</p>
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>The games couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'ready'}
    <section class="card ui-card">
      <span class="ui-eyebrow">Guess the Elo</span>
      <h1 class="ui-h1">How strong were they?</h1>
      <p>Watch a real game and guess the players' rating. The closer you are, the more points you get. Then the game is graded move by move.</p>
      <button class="ui-btn" onclick={start}>Start →</button>
    </section>
  {:else if game}
    <div class="stage" class:reveal-stage={stage === 'reveal'}>
      <div class="board-col">
        <div class="boardrow">
          {#if stage === 'reveal'}
            <div class="evalbar" title={analysis ? `${evalLabel}` : 'Grading…'} aria-label="Engine evaluation">
              <i style="height:{100 - whiteShare}%"></i>
              <b>{analysis ? evalLabel : ''}</b>
            </div>
          {/if}
          <div class="still"><MiniBoard fen={step.fen} size={560} {highlights} /></div>
        </div>
        <div class="controls">
          <button onclick={() => stepBy(-1)} aria-label="Back one move" disabled={ply === 0}>‹</button>
          <button class="go" onclick={() => (playing ? pause() : play())}>{playing ? 'Pause' : ply >= sans.length ? 'Replay' : 'Play'}</button>
          <button onclick={() => stepBy(1)} aria-label="Forward one move" disabled={ply >= sans.length}>›</button>
          <input type="range" min="0" max={sans.length} bind:value={ply} oninput={pause} aria-label="Move" />
          <small>{ply}/{sans.length}</small>
        </div>
      </div>
      <aside class="panel ui-card">
        {#if stage === 'guess'}
          <span class="ui-eyebrow">Guess the Elo</span>
          <strong>What is the average rating?</strong>
          <p class="sub">Watch the moves, then lock in a guess.</p>
          <div class="value">{guess}</div>
          <input type="range" min={LOW} max={HIGH} step="50" bind:value={guess} aria-label="Rating guess" />
          <button class="ui-btn" onclick={lock}>Lock in →</button>
        {:else}
          <span class="ui-eyebrow">+{score} points</span>
          <strong>{verdict}</strong>
          <div class="reveal">
            <div><small>White</small><b>{game.whiteElo}</b></div>
            <div><small>Black</small><b>{game.blackElo}</b></div>
            <div><small>You said</small><b>{guess}</b></div>
          </div>
          <p class="sub">{resultOf(game)}{game.opening ? ` · ${game.opening}` : ''}</p>

          <div class="notes" aria-live="polite">
            {#if failed}
              <p class="sub">The game couldn't be graded on this device.</p>
            {:else if grading}
              <p class="sub">Grading the game… {grading.done} of {grading.total}</p>
              <span class="ui-bar"><i style="width:{(grading.done / grading.total) * 100}%"></i></span>
            {:else if analysis}
              {#if move}
                <div class="mv" style:border-color={CLASS_META[move.cls].color}>
                  <MoveIcon cls={move.cls} size={28} />
                  <div>
                    <strong>{Math.ceil(ply / 2)}{move.color === 'w' ? '.' : '...'} {move.san} · {CLASS_META[move.cls].label}</strong>
                    <p>{FLAGGED.includes(move.cls) && move.bestSan ? `${CLASS_META[move.cls].blurb}. ${move.bestSan} was better.` : CLASS_META[move.cls].blurb}</p>
                  </div>
                </div>
              {:else}
                <p class="sub">Step through the game: every move is marked.</p>
              {/if}
              <ul class="tally">
                {#each FLAGGED as c}
                  <li><span style:color={CLASS_META[c].color}>{c === 'inaccuracy' ? 'Inaccuracies' : `${CLASS_META[c].label}s`}</span><b>{counts.w[c] ?? 0}</b><b>{counts.b[c] ?? 0}</b></li>
                {/each}
                <li class="head"><span></span><small>White</small><small>Black</small></li>
              </ul>
            {/if}
          </div>

          <button class="ui-btn" onclick={start}>Play again →</button>
        {/if}
      </aside>
    </div>
  {/if}
</div>

<style>
  .page { max-width: 980px; }
  .back { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 20px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .note { color: var(--muted); }
  .card { display: grid; gap: 14px; max-width: 560px; padding: 28px; }
  .card p { margin: 0; color: var(--muted); font-size: 16px; line-height: 1.55; }
  .card .ui-btn { justify-self: start; margin-top: 8px; }
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 288px; gap: 24px; align-items: start; }
  .board-col { display: grid; gap: 12px; justify-items: center; }
  .boardrow { display: flex; gap: 8px; width: min(100%, calc(var(--board-d) + 30px)); }
  .still { flex: 1; min-width: 0; }
  .still :global(.mini-board) { width: 100% !important; max-width: 100%; height: auto !important; aspect-ratio: 1; }
  .evalbar { position: relative; flex: none; width: 22px; border-radius: 6px; overflow: hidden; background: #f2f0e9; }
  .evalbar i { position: absolute; top: 0; left: 0; right: 0; background: #2b2b2b; transition: height .25s; }
  .evalbar b { position: absolute; bottom: 4px; left: 0; right: 0; text-align: center; color: #2b2b2b; font-size: 9px; font-weight: 900; }
  .controls { display: flex; align-items: center; gap: 8px; width: min(100%, calc(var(--board-d) + 30px)); }
  .controls button { min-width: 38px; padding: 8px 12px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--surface-2); color: var(--text); font: inherit; font-weight: 850; cursor: pointer; }
  .controls button:disabled { opacity: .4; cursor: default; }
  .controls input { flex: 1; min-width: 0; }
  .controls small { color: var(--faint); font-size: 12px; font-variant-numeric: tabular-nums; }
  .panel { display: grid; gap: 12px; padding: 22px; }
  .panel strong { font-size: 17px; font-weight: 900; letter-spacing: -.02em; }
  .sub { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  .value { font-size: 44px; font-weight: 900; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  .panel input[type='range'] { width: 100%; accent-color: var(--accent); }
  .reveal { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .reveal small { display: block; color: var(--muted); font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; }
  .reveal b { font-size: 22px; font-weight: 900; }
  .notes { display: grid; gap: 10px; padding-top: 12px; border-top: 1px solid var(--line); }
  .mv { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border: 1px solid; border-radius: 12px; background: #22382a; }
  .mv strong { font-size: 15px; }
  .mv p { margin: 3px 0 0; color: #c8c5bd; font-size: 13px; line-height: 1.45; }
  .tally { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; font-size: 13px; font-weight: 800; }
  .tally li { display: grid; grid-template-columns: 1fr 52px 52px; align-items: center; text-align: center; }
  .tally li span { text-align: left; }
  .tally li.head { order: -1; }
  .tally small { color: var(--faint); font-size: 10px; text-transform: uppercase; letter-spacing: .06em; }
  @media (max-width: 860px) {
    .stage { grid-template-columns: minmax(0, 1fr); gap: 14px; }
    .board-col, .panel, .stage { min-width: 0; }
    .board-col { width: 100%; }
    /* Guessing: the question on top. After the reveal the board comes first, so nothing needs scrolling to see it. */
    .panel { order: -1; padding: 14px 16px; gap: 10px; }
    .reveal-stage .panel { order: 1; }
    .value { font-size: 34px; }
  }
  /* Phones: break out of the page's 16px padding so the board is the same width as in every other mode. */
  @media (max-width: 760px) {
    .board-col { margin-inline: -9px; width: calc(100% + 18px); }
    /* The evaluation bar is a thin strip on the board's edge, so the board itself is as wide as in every other mode. */
    .boardrow { position: relative; width: 100%; gap: 0; }
    .evalbar { position: absolute; left: 0; top: 0; bottom: 0; z-index: 2; width: 7px; border-radius: 0; }
    .evalbar b { display: none; }
    .controls { width: 100%; }
  }
</style>
