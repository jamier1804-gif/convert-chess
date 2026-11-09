<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import TimeTrial from '$lib/components/TimeTrial.svelte';
  import type { Drill } from '$lib/types';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { TACTIC_POOL_FILES, combineRushPools, dealMixedRush, rushDrillsForLevel } from '$lib/arcade/puzzleRush';
  import type { LadderLevel } from '$lib/arcade/ladder';
  import { runLadderLevel } from '$lib/arcade/ladderAccess';
  import type { TacticsPuzzle } from '$lib/tactics/pick';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  // Endgame rush (static/endgame-rush-pool.json) plus every tactics lesson
  // pool, deduped and alternated inside the ladder's rating band.
  // Fetched at runtime so the pools never bloat the JS bundle.
  //
  // ?time=<secs> sets the clock; ?level= the ladder level.
  let drills: Drill[] = [];
  let ladderLevel: LadderLevel = 1000;
  let ready = false;
  let failed = false;

  const initialTime = Number(get(page).url.searchParams.get('time')) || 120;

  onMount(async () => {
    try {
      const [res, tacticFiles, level] = await Promise.all([
        fetch('/endgame-rush-pool.json'),
        Promise.all(TACTIC_POOL_FILES.map(async (file) => {
          const response = await fetch(`/pools/tactics/${file}`);
          if (!response.ok) throw new Error(file);
          return response.json() as Promise<{ puzzles: TacticsPuzzle[] }>;
        })),
        runLadderLevel('countdown', new URLSearchParams(location.search)),
      ]);
      ladderLevel = level;
      if (res.ok) {
        const pool = await res.json();
        if (Array.isArray(pool) && pool.length > 0) {
          const combined = combineRushPools(pool as (Drill & { rating?: number; themes?: string[] })[], tacticFiles.flatMap((file) => file.puzzles));
          drills = dealMixedRush(rushDrillsForLevel(combined, level));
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
      {ladderLevel}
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
