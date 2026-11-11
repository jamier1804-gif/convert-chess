<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import TimeTrial from '$lib/components/TimeTrial.svelte';
  import type { Drill } from '$lib/types';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { TACTIC_POOL_FILES, combineRushPools, dealMixedRush, rushFromRating, rushKey } from '$lib/arcade/puzzleRush';
  import { readPlayerRating, seedRating } from '$lib/arcade/modeRating';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import type { TacticsPuzzle } from '$lib/tactics/pick';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  // Endgame rush (static/endgame-rush-pool.json) plus every tactics lesson pool, deduped and alternated. Like Puzzle Rush
  // on Chess.com: a score, not a rating, and the run goes on until the clock runs out, starting a little under the
  // player's level and getting harder. Fetched at runtime so the pools never bloat the JS bundle.
  //
  // ?time=<secs> sets the clock.
  let drills: Drill[] = [];
  let ready = false;
  let failed = false;

  const RECENT_KEY = 'puzzle-rush-recent-v1';
  const RECENT_LIMIT = 200;
  /** The opening stretch of a run is what gets played, so that is what counts as seen. */
  const RECENT_DEALT = 30;
  function readRecent(): Set<string> {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return new Set(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []);
    } catch { return new Set(); }
  }
  function rememberRecent(dealt: { id: string }[]) {
    try {
      const fresh = dealt.map((drill) => rushKey(drill.id));
      const kept = [...readRecent()].filter((id) => !fresh.includes(id));
      localStorage.setItem(RECENT_KEY, JSON.stringify([...fresh, ...kept].slice(0, RECENT_LIMIT)));
    } catch { /* private mode / storage unavailable: the next run just starts fresh */ }
  }

  const initialTime = Number(get(page).url.searchParams.get('time')) || 120;

  onMount(async () => {
    try {
      const [res, tacticFiles] = await Promise.all([
        fetch('/endgame-rush-pool.json'),
        Promise.all(TACTIC_POOL_FILES.map(async (file) => {
          const response = await fetch(`/pools/tactics/${file}`);
          if (!response.ok) throw new Error(file);
          return response.json() as Promise<{ puzzles: TacticsPuzzle[] }>;
        })),
      ]);
      if (res.ok) {
        const pool = await res.json();
        if (Array.isArray(pool) && pool.length > 0) {
          const combined = combineRushPools(pool as (Drill & { rating?: number; themes?: string[] })[], tacticFiles.flatMap((file) => file.puzzles));
          // Different puzzles each run: nudged order, and the ones you just played go to the back of the queue.
          drills = dealMixedRush(rushFromRating(combined, seedRating(readPlayerRating() ?? latestEstimate())), { random: Math.random, recent: readRecent() });
          rememberRecent(drills.slice(0, RECENT_DEALT));
        }
      }
    } catch {
      /* offline / missing file */
    }
    failed = drills.length === 0;
    ready = true;
  });

</script>

<svelte:head>
  <title>Puzzle Rush — ConvertChess</title>
  <meta name="description" content="Solve as many endgame and tactics puzzles as you can before the clock runs out." />
  <meta property="og:title" content="Puzzle Rush — ConvertChess" />
  <meta property="og:description" content="Solve as many endgame and tactics puzzles as you can before the clock runs out." />
  <link rel="preload" href="/endgame-rush-pool.json" as="fetch" type="application/json" crossorigin="anonymous" />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} inGame={true} />

  {#if ready && !failed}
    <TimeTrial
      {drills}
      {initialTime}
      game={GAME_BY_KEY['countdown']}
      courseId="mixed"
      levelId="mixed"
      ordered={true}
      backHref="/practice"
    />
  {:else if failed}
    <div class="cd-loading">Couldn't load the puzzle pool. Please refresh.</div>
  {:else}
    <div class="cd-loading">Loading puzzles…</div>
  {/if}
</div>

<style>
  .page { min-height: 100vh; min-height: 100dvh; background: #16241c; }
  .cd-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 60vh;
    color: #888;
    font-family: 'Nunito Variable', sans-serif;
    font-weight: 700;
  }
</style>
