<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import { CATEGORY_LABEL } from '$lib/endgame/categories';
  import { focusCategoryFromUrl, focusModeHref, type FocusMode } from '$lib/training/focusFlow';
  import { FOCUS_ROUNDS_PER_MODE, readFocusSession, type FocusSession } from '$lib/training/focusSession';

  const category = focusCategoryFromUrl(get(page).url);
  let session: FocusSession | null = null;

  const modes: { id: FocusMode; label: string }[] = [
    { id: 'safe-or-blunder', label: 'Safe or Blunder?' },
    { id: 'endgame-rush', label: 'Endgame Rush' },
    { id: 'convert-it', label: 'Convert It' },
    { id: 'hold-the-draw', label: 'Hold the Draw' },
  ];

  $: results = session ? modes.map((mode) => ({ ...mode, result: session?.results[mode.id] })) : [];
  $: correct = results.reduce((sum, row) => sum + (row.result?.correct ?? 0), 0);
  $: attempted = results.reduce((sum, row) => sum + (row.result?.attempted ?? 0), 0);
  $: totalScore = results.reduce((sum, row) => sum + (row.result?.score ?? 0), 0);
  $: accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
  $: complete = results.length === modes.length && results.every((row) => (row.result?.attempted ?? 0) >= FOCUS_ROUNDS_PER_MODE);

  onMount(() => { session = readFocusSession(category); });
</script>

<svelte:head>
  <title>Training summary — ConvertChess</title>
  <meta name="description" content="Your adaptive endgame training session summary." />
</svelte:head>

<div class="summary-page">
  <Navbar showStreakAndProfile={true} />
  <main>
    {#if category && session}
      <section class="summary-card">
        <div class="summary-icon" aria-hidden="true">✓</div>
        <p class="eyebrow">{complete ? 'Session complete' : 'Session summary'}</p>
        <h1>{CATEGORY_LABEL[category]}</h1>
        <p class="lede">Your results across four focused practice modes.</p>

        <div class="headline-stats">
          <div><strong>{correct}/{attempted}</strong><span>positions correct</span></div>
          <div><strong>{accuracy}%</strong><span>overall accuracy</span></div>
          <div><strong>{totalScore}</strong><span>total points</span></div>
        </div>

        <div class="mode-list">
          {#each results as row}
            <div class="mode-row">
              <div>
                <strong>{row.label}</strong>
                <span>{row.result ? `${row.result.correct}/${row.result.attempted} correct` : 'Not completed'}</span>
              </div>
              <b>{row.result?.score ?? 0} pts</b>
            </div>
          {/each}
        </div>

        <a class="primary" href={focusModeHref(category)}>Train this focus again →</a>
        <a class="secondary" href="/pack">Back to your focus</a>
      </section>
    {:else}
      <section class="summary-card empty">
        <p class="eyebrow">No session found</p>
        <h1>Start from your current focus</h1>
        <p class="lede">Complete the four training modes to see your combined results here.</p>
        <a class="primary" href="/pack">Go to your focus →</a>
      </section>
    {/if}
  </main>
</div>

<style>
  .summary-page { min-height: 100vh; background: #0a0a09; color: #f5f3ee; font-family: 'Inter', sans-serif; }
  main { min-height: calc(100vh - 72px); display: grid; place-items: center; padding: 34px 20px; box-sizing: border-box; }
  .summary-card { width: min(620px, 100%); padding: 38px; box-sizing: border-box; text-align: center; border-radius: 22px; background: linear-gradient(145deg, #171a13, #121210); border: 1px solid #2d442c; box-shadow: 0 24px 70px rgba(0,0,0,.55); }
  .summary-icon { width: 64px; height: 64px; margin: 0 auto 14px; display: grid; place-items: center; border-radius: 18px; color: #0a0a09; background: #54e879; font-size: 2rem; font-weight: 900; }
  .eyebrow { margin: 0 0 8px; color: #54e879; font-size: .7rem; font-weight: 900; letter-spacing: .13em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(2rem, 6vw, 3rem); letter-spacing: -.04em; }
  .lede { margin: 10px 0 24px; color: #aaa79f; }
  .headline-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .headline-stats div { padding: 16px 8px; border-radius: 14px; background: #1b2018; border: 1px solid #2b3828; }
  .headline-stats strong { display: block; font-size: 1.5rem; }
  .headline-stats span { display: block; margin-top: 4px; color: #85827b; font-size: .68rem; }
  .mode-list { margin: 18px 0 22px; overflow: hidden; border: 1px solid #2a2d27; border-radius: 14px; }
  .mode-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px 16px; text-align: left; background: #151613; }
  .mode-row + .mode-row { border-top: 1px solid #292a26; }
  .mode-row strong, .mode-row span { display: block; }
  .mode-row strong { font-size: .92rem; }
  .mode-row span { margin-top: 3px; color: #8e8b84; font-size: .74rem; }
  .mode-row b { color: #54e879; font-size: .84rem; white-space: nowrap; }
  a { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: 13px; font-weight: 900; text-decoration: none; }
  .primary { color: #081009; background: #54e879; }
  .secondary { margin-top: 10px; color: #d6d3cc; background: #24231f; border: 1px solid #35332d; }
  .empty { max-width: 500px; }
  @media (max-width: 560px) {
    .summary-card { padding: 28px 18px; }
    .headline-stats { grid-template-columns: 1fr; }
    .headline-stats div { display: flex; align-items: baseline; justify-content: space-between; }
    .headline-stats span { margin: 0; }
  }
</style>
