<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import PuzzleBoard from '$lib/components/tactics/PuzzleBoard.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { progressPersistenceEnabled } from '$lib/progressPersistence';
  import { TACTICS_COURSES } from '$lib/tactics/catalog';
  import type { TacticsPuzzle } from '$lib/tactics/pick';
  import { RUSH_SECONDS, RUSH_STRIKES, buildRushQueue, secondsLeft } from '$lib/tactics/rush';

  const BEST_KEY = 'cc-tactics-rush-best';
  const BEST_STREAK_KEY = 'cc-tactics-rush-best-streak';
  type Stage = 'loading' | 'ready' | 'playing' | 'over' | 'error';

  let stage = $state<Stage>('loading');
  let queue: TacticsPuzzle[] = [];
  let index = $state(0);
  let score = $state(0);
  let strikes = $state(0);
  let left = $state(RUSH_SECONDS);
  let best = $state(0);
  /** Solved in a row without a miss, and the longest such run on this device. */
  let streak = $state(0);
  let bestStreak = $state(0);
  let turn = $state<'w' | 'b'>('w');
  let note = $state('');
  let endsAt = 0;
  let tick: ReturnType<typeof setInterval> | undefined;
  let advance: ReturnType<typeof setTimeout> | undefined;
  // A puzzle that has been answered waits, with the clock stopped, then moves on: long enough to see the solved
  // position, or, after a miss, the move that was right.
  let locked = $state(false);
  let hint = $state<0 | 2>(0);
  const SOLVED_PAUSE_MS = 1000;
  const MISSED_PAUSE_MS = 2200;
  function pauseThen(ms: number) {
    endsAt += ms;
    advance = setTimeout(nextPuzzle, ms);
  }

  const puzzle = $derived(queue[index]);

  onMount(async () => {
    try {
      const pools = [...new Set(TACTICS_COURSES.flatMap((c) => c.lessons.flatMap((l) => (l.pool ? [l.pool] : []))))];
      const loaded = await Promise.all(pools.map(async (id) => {
        const response = await fetch(`/pools/tactics/${id}.json`);
        if (!response.ok) throw new Error(id);
        return (await response.json()).puzzles as TacticsPuzzle[];
      }));
      queue = buildRushQueue(loaded);
      if (!queue.length) throw new Error('empty');
      try { if (progressPersistenceEnabled()) best = Number(localStorage.getItem(BEST_KEY)) || 0; bestStreak = Number(localStorage.getItem(BEST_STREAK_KEY)) || 0; } catch { /* storage unavailable */ }
      stage = 'ready';
      shellEvent('rush_viewed', 'tactics');
    } catch {
      stage = 'error';
    }
  });
  onDestroy(() => { clearInterval(tick); clearTimeout(advance); });

  function start() {
    queue = buildRushQueue([queue]);
    index = 0; score = 0; strikes = 0; streak = 0; note = ''; locked = false; hint = 0;
    endsAt = Date.now() + RUSH_SECONDS * 1000;
    left = RUSH_SECONDS;
    stage = 'playing';
    shellEvent('rush_started', 'tactics');
    clearInterval(tick);
    tick = setInterval(() => {
      left = secondsLeft(endsAt, Date.now());
      if (left <= 0) end();
    }, 250);
  }

  function end() {
    clearInterval(tick);
    clearTimeout(advance);
    stage = 'over';
    if (score > best) {
      best = score;
      try { if (progressPersistenceEnabled()) localStorage.setItem(BEST_KEY, String(score)); } catch { /* storage unavailable */ }
    }
    shellEvent('rush_finished', 'tactics');
  }

  function nextPuzzle() {
    locked = false;
    hint = 0;
    note = '';
    if (index + 1 >= queue.length) { end(); return; }
    index++;
  }

  function solved() {
    if (locked || stage !== 'playing') return;
    locked = true;
    score++;
    streak++;
    if (streak > bestStreak) {
      bestStreak = streak;
      try { if (progressPersistenceEnabled()) localStorage.setItem(BEST_STREAK_KEY, String(streak)); } catch { /* storage unavailable */ }
    }
    note = 'Solved';
    pauseThen(SOLVED_PAUSE_MS);
  }

  function missed() {
    if (locked || stage !== 'playing') return;
    locked = true;
    streak = 0;
    strikes++;
    if (strikes >= RUSH_STRIKES) { end(); return; }
    note = 'Missed. The arrow shows the move.';
    hint = 2;
    pauseThen(MISSED_PAUSE_MS);
  }

  const clock = $derived(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
</script>

<svelte:head><title>Tactics Puzzle Rush | ConvertChess</title></svelte:head>

<div class="page s-tactics">
  <a class="back" href="/practice"><ShellIcon name="back" size={16} /> Practice</a>

  {#if stage === 'loading'}
    <p class="note">Loading puzzles…</p>
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>The puzzles couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'ready' || stage === 'over'}
    <section class="card ui-card">
      <span class="ui-eyebrow">Tactics · Puzzle Rush</span>
      {#if stage === 'over'}
        <h1 class="ui-h1">{score} solved</h1>
        <p>{score >= best && score > 0 ? 'A new best score.' : `Best score: ${best}.`} Longest streak: {bestStreak}.</p>
      {:else}
        <h1 class="ui-h1">How many can you solve?</h1>
        <p>You have {RUSH_SECONDS / 60} minutes. A wrong move is a strike, and {RUSH_STRIKES} strikes ends the run. The puzzles start easy and get harder.</p>
      {/if}
      <button class="ui-btn" onclick={start}>{stage === 'over' ? 'Play again' : 'Start'} →</button>
      <a class="again" href="/learn/tactics">Learn the patterns first</a>
    </section>
  {:else}
    <div class="stage">
      <div class="board-col">
        <PuzzleBoard {puzzle} {hint} onsolved={solved} onwrong={missed} onturn={(t) => (turn = t)} />
      </div>
      <aside class="panel ui-card">
        <div class="clock" class:low={left <= 20}>{clock}</div>
        <div class="row">
          <div><strong>{score}</strong><small>solved</small></div>
          <div class="strikes" aria-label="{strikes} of {RUSH_STRIKES} strikes">
            {#each Array(RUSH_STRIKES) as _, i}<span class:hit={i < strikes}>×</span>{/each}
          </div>
        </div>
        <div class="row stats">
          <div><strong>{streak}</strong><small>current streak</small></div>
          <div><strong>{bestStreak}</strong><small>best streak</small></div>
        </div>
        <div class="row stats">
          <div><strong>{best}</strong><small>best score</small></div>
        </div>
        <p class="turn">{turn === 'w' ? 'White' : 'Black'} to move{note ? ` · ${note}` : ''}</p>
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
  .again:hover { color: var(--text); }
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .panel { display: grid; gap: 18px; padding: 22px; }
  .clock { font-size: 44px; font-weight: 900; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  .clock.low { color: #ff8a8a; }
  .row { display: flex; align-items: center; justify-content: space-between; }
  .row strong { display: block; font-size: 30px; font-weight: 900; letter-spacing: -.03em; }
  .row small { color: var(--muted); font-size: 12px; font-weight: 700; }
  .strikes { display: flex; gap: 6px; }
  .strikes span { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 8px; background: var(--surface-3); color: var(--faint); font-weight: 900; }
  .strikes span.hit { background: #ff8a8a; color: #2a0d0d; }
  .stats { padding-top: 14px; border-top: 1px solid var(--line); }
  .stats strong { font-size: 24px; }
  /* One line always, so the panel does not move when a note appears. */
  .turn { margin: 0; min-height: 1.5em; color: var(--muted); font-size: 14px; }
  @media (max-width: 860px) {
    .stage { grid-template-columns: 1fr; }
    .panel { order: -1; }
  }
  /* Phones: break out of the page's 16px padding so the board is the same width as in every other mode. */
  @media (max-width: 760px) { .board-col { margin-inline: -9px; } }
</style>
