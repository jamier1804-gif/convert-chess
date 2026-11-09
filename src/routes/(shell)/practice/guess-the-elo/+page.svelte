<script lang="ts">
  // Guess the Elo: watch a real game, then guess how strong the players were. The skill is judging
  // the quality of moves, which is what you do against a real opponent. Games are in static/guess-elo-pool.json
  // (scripts/build-guess-elo.mjs).
  import { onDestroy, onMount } from 'svelte';
  import { Chess } from 'chess.js';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { saveMaiaGame, watchedGameRecord } from '$lib/review/maiaGames';
  import { goto } from '$app/navigation';

  interface Game { id: string; whiteElo: number; blackElo: number; avg: number; winner: 'white' | 'black' | null; speed: string; opening: string; moves: string; plies: number }
  const ROUNDS = 5, LOW = 600, HIGH = 2600;
  type Stage = 'loading' | 'ready' | 'guess' | 'reveal' | 'over' | 'error';

  let stage = $state<Stage>('loading');
  let pool: Game[] = [];
  let run = $state<Game[]>([]);
  let index = $state(0);
  let guess = $state(1400);
  let scores = $state<number[]>([]);
  let ply = $state(0);
  let playing = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  const game = $derived(run[index]);
  const sans = $derived(game ? game.moves.split(' ') : []);
  const fens = $derived.by(() => {
    if (!game) return [] as string[];
    const c = new Chess();
    const out = [c.fen()];
    for (const san of sans) { c.move(san); out.push(c.fen()); }
    return out;
  });
  const total = $derived(scores.reduce((a, b) => a + b, 0));
  const distance = $derived(game ? Math.abs(guess - game.avg) : 0);
  const points = (g: Game, value: number) => Math.max(0, Math.round(100 - Math.abs(value - g.avg) / 10));

  onMount(async () => {
    try {
      const response = await fetch('/guess-elo-pool.json');
      if (!response.ok) throw new Error('pool');
      pool = (await response.json()).games as Game[];
      if (pool.length < ROUNDS) throw new Error('empty');
      stage = 'ready';
    } catch { stage = 'error'; }
  });
  onDestroy(() => clearInterval(timer));

  function start() {
    // One game from each of five spread-out bands, shuffled, so a run is not all the same level.
    const sorted = [...pool].sort((a, b) => a.avg - b.avg);
    const picks = Array.from({ length: ROUNDS }, (_, i) => {
      const lo = Math.floor((i * sorted.length) / ROUNDS), hi = Math.floor(((i + 1) * sorted.length) / ROUNDS);
      return sorted[lo + Math.floor(Math.random() * Math.max(1, hi - lo))];
    });
    run = picks.sort(() => Math.random() - 0.5);
    index = 0; scores = [];
    shellEvent('guess_elo_started', 'all');
    round();
  }

  function round() {
    clearInterval(timer);
    guess = 1400; ply = 0; stage = 'guess';
    play();
  }

  function play() {
    clearInterval(timer);
    if (ply >= sans.length) ply = 0;
    playing = true;
    timer = setInterval(() => {
      if (ply >= sans.length) { pause(); return; }
      ply++;
    }, 900);
  }
  function pause() { clearInterval(timer); playing = false; }
  function step(by: number) { pause(); ply = Math.max(0, Math.min(sans.length, ply + by)); }

  function lock() {
    pause();
    scores = [...scores, points(game, guess)];
    stage = 'reveal';
    ply = sans.length;
  }
  function next() {
    if (index + 1 >= run.length) { stage = 'over'; shellEvent('guess_elo_finished', 'all'); return; }
    index++;
    round();
  }
  const verdict = $derived(distance <= 100 ? 'Spot on.' : distance <= 250 ? 'Close.' : distance <= 500 ? 'A fair way off.' : 'Well off.');
  /** Open the game in Game Review from one side's point of view. */
  function review(side: 'white' | 'black') {
    const record = watchedGameRecord(game, side);
    saveMaiaGame(record, false);
    shellEvent('guess_elo_review', side);
    void goto(`/review?maia=${record.id}`);
  }
  const result = (g: Game) => (g.winner ? `${g.winner === 'white' ? 'White' : 'Black'} won` : 'Drawn');
</script>

<svelte:head><title>Guess the Elo | ConvertChess</title></svelte:head>

<div class="page">
  <a class="back" href="/practice"><ShellIcon name="back" size={16} /> Practice</a>

  {#if stage === 'loading'}
    <p class="note">Loading games…</p>
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>The games couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'ready' || stage === 'over'}
    <section class="card ui-card">
      <span class="ui-eyebrow">Guess the Elo</span>
      {#if stage === 'over'}
        <h1 class="ui-h1">{total} out of {ROUNDS * 100}</h1>
        <p>{total >= 400 ? 'You read the strength of a game very well.' : total >= 250 ? 'A good feel for how strong players are.' : 'Strength is hard to judge. Watch for hung pieces and missed tactics.'}</p>
      {:else}
        <h1 class="ui-h1">How strong were they?</h1>
        <p>Watch {ROUNDS} real games and guess the players' rating. The closer you are, the more points you get.</p>
      {/if}
      <button class="ui-btn" onclick={start}>{stage === 'over' ? 'Play again' : 'Start'} →</button>
    </section>
  {:else}
    <div class="stage">
      <div class="board-col">
        <div class="still"><MiniBoard fen={fens[ply] ?? fens[0]} size={560} /></div>
        <div class="controls">
          <button onclick={() => step(-1)} aria-label="Back one move" disabled={ply === 0}>‹</button>
          <button class="go" onclick={() => (playing ? pause() : play())}>{playing ? 'Pause' : ply >= sans.length ? 'Replay' : 'Play'}</button>
          <button onclick={() => step(1)} aria-label="Forward one move" disabled={ply >= sans.length}>›</button>
          <input type="range" min="0" max={sans.length} bind:value={ply} oninput={pause} aria-label="Move" />
          <small>{ply}/{sans.length}</small>
        </div>
      </div>
      <aside class="panel ui-card">
        <span class="ui-eyebrow">Game {index + 1} of {ROUNDS}</span>
        {#if stage === 'guess'}
          <strong>What is the average rating?</strong>
          <p class="sub">Watch the moves, then lock in a guess.</p>
          <div class="value">{guess}</div>
          <input type="range" min={LOW} max={HIGH} step="50" bind:value={guess} aria-label="Rating guess" />
          <button class="ui-btn" onclick={lock}>Lock in →</button>
        {:else}
          <strong>{verdict}</strong>
          <div class="reveal">
            <div><small>White</small><b>{game.whiteElo}</b></div>
            <div><small>Black</small><b>{game.blackElo}</b></div>
            <div><small>You said</small><b>{guess}</b></div>
          </div>
          <p class="sub">+{scores[scores.length - 1]} points · {result(game)}{game.opening ? ` · ${game.opening}` : ''}</p>
          <button class="ui-btn" onclick={next}>{index + 1 >= run.length ? 'See score' : 'Next game'} →</button>
          <div class="review">
            <small>Review this game</small>
            <div><button onclick={() => review('white')}>As White</button><button onclick={() => review('black')}>As Black</button></div>
          </div>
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
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  .board-col { display: grid; gap: 12px; justify-items: center; }
  .still { width: min(100%, 560px); }
  .still :global(.mini-board) { max-width: 100%; height: auto !important; aspect-ratio: 1; }
  .controls { display: flex; align-items: center; gap: 8px; width: min(100%, 560px); }
  .controls button { min-width: 38px; padding: 8px 12px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--surface-2); color: var(--text); font: inherit; font-weight: 850; cursor: pointer; }
  .controls button:disabled { opacity: .4; cursor: default; }
  .controls input { flex: 1; min-width: 0; }
  .controls small { color: var(--faint); font-size: 12px; font-variant-numeric: tabular-nums; }
  .panel { display: grid; gap: 14px; padding: 22px; }
  .panel strong { font-size: 17px; font-weight: 900; letter-spacing: -.02em; }
  .sub { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  .value { font-size: 44px; font-weight: 900; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  .panel input[type='range'] { width: 100%; accent-color: var(--accent); }
  .review { display: grid; gap: 8px; padding-top: 12px; border-top: 1px solid var(--line); }
  .review small { color: var(--muted); font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; }
  .review div { display: flex; gap: 8px; }
  .review button { flex: 1; padding: 10px 12px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--surface-2); color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
  .review button:hover { background: var(--surface-3); }
  .reveal { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .reveal small { display: block; color: var(--muted); font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; }
  .reveal b { font-size: 22px; font-weight: 900; }
  @media (max-width: 860px) {
    .stage { grid-template-columns: 1fr; gap: 14px; }
    .panel { order: -1; padding: 14px 16px; gap: 10px; }
    .value { font-size: 34px; }
  }
</style>
