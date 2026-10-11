<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import TimeTrial from '$lib/components/TimeTrial.svelte';
  import type { Drill } from '$lib/types';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { classifyEndgame } from '$lib/endgame/categories';
  import { focusCategoryFromUrl, nextFocusModeHref } from '$lib/training/focusFlow';
  import { loadFocusJson } from '$lib/training/focusSession';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  // A large, mixed-difficulty, endgame-only set of puzzles generated from the
  // Lichess DB into static/endgame-rush-pool.json (see
  // scripts/generate-endgame-rush-pool.mjs — `npm run generate-endgame-rush-pool`).
  // Fetched at runtime so it never bloats the JS bundle.
  //
  // Training-pack mode: ?category=<cat> locks the pool to one endgame type
  // (via the puzzle's Lichess theme tags), ?time=<secs> sets the clock, and
  // finishing a run records the pack station as done.
  let drills: Drill[] = [];
  let ready = false;
  let failed = false;

  const initialTime = Number(get(page).url.searchParams.get('time')) || 120;
  const focusCategory = focusCategoryFromUrl(get(page).url);
  const focusNextHref = focusCategory ? nextFocusModeHref(focusCategory, 'endgame-rush') : null;

  onMount(async () => {
    try {
      const pool = await loadFocusJson<Drill[]>('/endgame-rush-pool.json');
      if (Array.isArray(pool) && pool.length > 0) {
        drills = focusCategory
          ? pool.filter((drill: any) => classifyEndgame(drill.fen, drill.themes ?? []) === focusCategory)
          : pool;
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
      backHref={focusCategory ? '/pack' : '/#practice'}
      backLabel={focusCategory ? 'Back to your focus' : 'Back to training area'}
      nextHref={focusNextHref}
      nextLabel="Continue to Convert It"
      autoStart={!!focusCategory}
      {focusCategory}
    />
  {:else if failed}
    <div class="cd-loading">Couldn't load the puzzle pool. Please refresh.</div>
  {:else}
    <div class="cd-loading">Loading puzzles…</div>
  {/if}
</div>

<style>
  .page { min-height: 100vh; min-height: 100dvh; background: #0a0a09; }
  .cd-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 60vh;
    color: #888;
    font-family: 'Inter', sans-serif;
    font-weight: 700;
  }
</style>
