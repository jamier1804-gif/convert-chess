<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import TimeTrial from '$lib/components/TimeTrial.svelte';
  import type { Drill } from '$lib/types';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { rushRatingBand, type LadderLevel } from '$lib/arcade/ladder';
  import { runLadderLevel } from '$lib/arcade/ladderAccess';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  // A large, mixed-difficulty, endgame-only set of puzzles generated from the
  // Lichess DB into static/endgame-rush-pool.json (see
  // scripts/generate-endgame-rush-pool.mjs — `npm run generate-endgame-rush-pool`).
  // Fetched at runtime so it never bloats the JS bundle.
  //
  // ?time=<secs> sets the clock; ?level= the Arcade ladder level, whose
  // band of puzzle ratings the run is dealt from.
  let drills: Drill[] = [];
  let ladderLevel: LadderLevel = 1000;
  let ready = false;
  let failed = false;

  const initialTime = Number(get(page).url.searchParams.get('time')) || 120;

  onMount(async () => {
    try {
      const [res, level] = await Promise.all([
        fetch('/endgame-rush-pool.json'),
        runLadderLevel('countdown', new URLSearchParams(location.search)),
      ]);
      ladderLevel = level;
      if (res.ok) {
        const pool = await res.json();
        if (Array.isArray(pool) && pool.length > 0) {
          const band = rushRatingBand(level);
          // Each pool puzzle carries its Lichess rating.
          const rated = pool as (Drill & { rating?: number })[];
          const atLevel = rated.filter((drill) => (drill.rating ?? 0) >= band.min && (drill.rating ?? 0) < band.max);
          drills = atLevel.length >= 40 ? atLevel : rated;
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
  <title>Endgame Rush — ConvertChess</title>
  <meta name="description" content="Solve as many endgame puzzles as you can before the clock runs out." />
  <meta property="og:title" content="Endgame Rush — ConvertChess" />
  <meta property="og:description" content="Solve as many endgame puzzles as you can before the clock runs out." />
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
