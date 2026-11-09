<script lang="ts">
  // Name the Tactic: a real position, "what is the idea here?", then play the winning line.
  // Naming it is the skill that makes you find it in your own games; solving it proves the name was right.
  import { onMount } from 'svelte';
  import { Chess } from 'chess.js';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import PuzzleBoard from '$lib/components/tactics/PuzzleBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { TACTICS_COURSES } from '$lib/tactics/catalog';
  import type { TacticsPuzzle } from '$lib/tactics/pick';

  const ROUNDS = 10;
  type Stage = 'loading' | 'ready' | 'name' | 'solve' | 'over' | 'error';
  interface Item { puzzle: TacticsPuzzle; theme: string }

  let stage = $state<Stage>('loading');
  let items: Item[] = [];
  let themes: string[] = [];
  let queue = $state<Item[]>([]);
  let index = $state(0);
  let named = $state(0);
  let solvedFirst = $state(0);
  let choice = $state<string | null>(null);
  let options = $state<string[]>([]);
  let misses = $state(0);
  let done = $state(false);

  const item = $derived(queue[index]);
  /** The position the learner is asked about: after the opponent's setup move. */
  const shown = $derived.by(() => {
    if (!item) return '';
    const g = new Chess(item.puzzle.fen);
    const m = item.puzzle.moves[0];
    if (m) g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    return g.fen();
  });
  const orientation = $derived((new Chess(shown || undefined).turn() === 'w' ? 'white' : 'black') as 'white' | 'black');

  const shuffle = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5);

  onMount(async () => {
    try {
      const courses = TACTICS_COURSES.filter((c) => c.lessons.some((l) => l.pool));
      themes = courses.map((c) => c.title);
      const loaded = await Promise.all(courses.map(async (course) => {
        const pools = [...new Set(course.lessons.flatMap((l) => (l.pool ? [l.pool] : [])))];
        const lists = await Promise.all(pools.map(async (id) => {
          const response = await fetch(`/pools/tactics/${id}.json`);
          if (!response.ok) throw new Error(id);
          return (await response.json()).puzzles as TacticsPuzzle[];
        }));
        // The easier part of each pool: the name should be learnable, not a trap.
        return lists.flat().sort((a, b) => a.rating - b.rating).slice(0, 80).map((puzzle) => ({ puzzle, theme: course.title }));
      }));
      items = loaded.flat();
      if (items.length < ROUNDS) throw new Error('empty');
      stage = 'ready';
    } catch { stage = 'error'; }
  });

  function start() {
    // Spread over the themes so a run is not all forks.
    const byTheme = themes.map((t) => shuffle(items.filter((i) => i.theme === t)));
    const picked: Item[] = [];
    for (let i = 0; picked.length < ROUNDS; i++) {
      const next = byTheme[i % byTheme.length].pop();
      if (next) picked.push(next);
      if (i > ROUNDS * 20) break;
    }
    queue = shuffle(picked);
    index = 0; named = 0; solvedFirst = 0;
    shellEvent('name_it_started', 'tactics');
    setUp();
  }

  function setUp() {
    choice = null; misses = 0; done = false;
    options = shuffle([item.theme, ...shuffle(themes.filter((t) => t !== item.theme)).slice(0, 3)]);
    stage = 'name';
  }

  function pick(option: string) {
    if (choice) return;
    choice = option;
    if (option === item.theme) named++;
  }

  function nextRound() {
    if (index + 1 >= queue.length) { stage = 'over'; shellEvent('name_it_finished', 'tactics'); return; }
    index++;
    setUp();
  }

  function solved() { done = true; if (misses === 0) solvedFirst++; }
  function missed() { misses++; }
</script>

<svelte:head><title>Name the Tactic | ConvertChess</title></svelte:head>

<div class="page s-tactics">
  <a class="back" href="/practice"><ShellIcon name="back" size={16} /> Practice</a>

  {#if stage === 'loading'}
    <p class="note">Loading puzzles…</p>
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>The puzzles couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'ready' || stage === 'over'}
    <section class="card ui-card">
      <span class="ui-eyebrow">Tactics · Name the Tactic</span>
      {#if stage === 'over'}
        <h1 class="ui-h1">{named} of {ROUNDS} named</h1>
        <p>You found the winning line first time in {solvedFirst} of them.</p>
      {:else}
        <h1 class="ui-h1">What is the idea here?</h1>
        <p>{ROUNDS} real positions. Name the tactic, then play the winning moves.</p>
      {/if}
      <button class="ui-btn" onclick={start}>{stage === 'over' ? 'Play again' : 'Start'} →</button>
      <a class="again" href="/learn?subject=tactics#courses">Learn the patterns first</a>
    </section>
  {:else}
    <div class="stage">
      <div class="board-col">
        {#if stage === 'solve'}
          <PuzzleBoard puzzle={item.puzzle} hint={misses >= 2 ? 2 : misses >= 1 ? 1 : 0} onsolved={solved} onwrong={missed} />
        {:else}
          <div class="still"><MiniBoard fen={shown} {orientation} size={560} /></div>
        {/if}
      </div>
      <aside class="panel ui-card">
        <span class="ui-eyebrow">Position {index + 1} of {ROUNDS}</span>
        {#if stage === 'name'}
          <strong>What is the tactic here?</strong>
          <p class="sub">{orientation === 'white' ? 'White' : 'Black'} to move and win material or mate.</p>
          <div class="options">
            {#each options as option}
              <button class="opt" class:right={choice && option === item.theme} class:wrong={choice === option && option !== item.theme} disabled={!!choice} onclick={() => pick(option)}>{option}</button>
            {/each}
          </div>
          {#if choice}
            <p class="sub">{choice === item.theme ? 'Right.' : `Not quite: it is ${item.theme.toLowerCase()}.`} Now play it.</p>
            <button class="ui-btn" onclick={() => (stage = 'solve')}>Play the line →</button>
          {/if}
        {:else}
          <strong>{item.theme}</strong>
          <p class="sub">{done ? item.puzzle.note : misses ? 'Not that move. Look again.' : 'Find the winning move.'}</p>
          {#if done}<button class="ui-btn" onclick={nextRound}>{index + 1 >= queue.length ? 'Finish' : 'Next position'} →</button>{/if}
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
  .again { justify-self: start; color: var(--muted); font-size: 13px; font-weight: 800; }
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .still { width: min(100%, 560px); }
  .still :global(.mini-board) { max-width: 100%; height: auto !important; aspect-ratio: 1; }
  .panel { display: grid; gap: 14px; padding: 22px; }
  .panel strong { font-size: 17px; font-weight: 900; letter-spacing: -.02em; }
  .sub { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  .options { display: grid; gap: 8px; }
  .opt { padding: 12px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--surface-2); color: var(--text); font: inherit; font-size: 14px; font-weight: 800; text-align: left; cursor: pointer; }
  .opt:hover:not(:disabled) { background: var(--surface-3); }
  .opt.right { background: color-mix(in srgb, var(--accent) 25%, var(--surface-2)); border-color: var(--accent); }
  .opt.wrong { border-color: #ff8a8a; background: #3a1d1d; }
  @media (max-width: 860px) {
    .stage { grid-template-columns: 1fr; gap: 14px; }
    .panel { order: -1; padding: 14px 16px; gap: 10px; }
  }
</style>
