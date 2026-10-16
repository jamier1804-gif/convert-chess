<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { isPremium } from '$lib/stores/tier';
  import { track } from '$lib/analytics';
  import type { LevelCard } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { levels: LevelCard[] };

  function access(level: LevelCard): 'free' | 'premium' | 'unlocked' {
    if (level.isFree) return 'free';
    return $isPremium ? 'unlocked' : 'premium';
  }
</script>

<svelte:head>
  <title>Endgame levels — ConvertChess</title>
  <meta name="description" content="Eight endgame levels, from first checkmates to master technique. Find the level your endgames are at and train the techniques that belong to it." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <header class="intro">
    <span class="eyebrow">Endgame levels</span>
    <h1>What level are your endgames?</h1>
    <p>Eight levels, from your first checkmates to the endings strong players still get wrong. Each one groups the techniques you need at that stage.</p>
    <p class="note">Rating ranges are a rough guide to who each level suits, not a measured rating.</p>
  </header>

  <ol class="levels">
    {#each data.levels as level (level.id)}
      {@const state = access(level)}
      <li class="level" class:live={level.available} class:soon={!level.available} id={`level-${level.id}`}>
        <div class="level-head">
          <span class="level-num">Level {level.id}</span>
          <span class="chips">
            {#if level.available}<span class="chip live-chip">Live</span>{:else}<span class="chip soon-chip">Coming soon</span>{/if}
            {#if state === 'free'}<span class="chip free-chip">Free</span>{:else if state === 'premium'}<span class="chip premium-chip">Premium</span>{/if}
          </span>
        </div>
        <h2>{level.name}</h2>
        <span class="guide">{level.ratingGuide}</span>
        <p class="summary">{level.summary}</p>
        {#if level.lessons.length}
          <ul class="lessons" aria-label={`Level ${level.id} lessons`}>
            {#each level.lessons as lesson}
              <li><a href={lesson.href} on:click={() => track('level_lesson_clicked', { level: level.id })}>{lesson.title}</a></li>
            {/each}
          </ul>
        {:else}
          <p class="empty">Lessons for this level are on the way.</p>
        {/if}
        {#if level.available && level.lessons[0]}
          <a class="start" href={level.lessons[0].href} on:click={() => track('level_started', { level: level.id })}>Start Level {level.id} →</a>
        {/if}
      </li>
    {/each}
  </ol>

  <Footer />
</div>

<style>
  .page-root { max-width: 1120px; margin: 0 auto; padding: 0 40px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .intro { max-width: 720px; margin: 0 auto; padding: clamp(26px, 4vw, 44px) 0 28px; text-align: center; }
  .eyebrow { display: block; margin-bottom: 9px; color: #62db84; font-size: .72rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
  .intro h1 { margin: 0 auto; max-width: 15ch; color: #f5f3ee; font-size: clamp(2.2rem, 4.4vw, 3.5rem); line-height: 1; letter-spacing: -.05em; font-weight: 950; }
  .intro p { max-width: 58ch; margin: 14px auto 0; color: #b5b1a8; line-height: 1.55; }
  .intro .note { font-size: .82rem; color: #7f7b74; }
  .levels { list-style: none; margin: 0 0 56px; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px; }
  .level { display: flex; flex-direction: column; gap: 6px; padding: 18px; border: 1px solid #2c2a25; border-radius: 16px; background: #151410; }
  .level.live { border-color: #326a40; background: #111a13; }
  .level.soon { opacity: .82; }
  .level-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .level-num { color: #62db84; font-size: .7rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .chips { display: flex; gap: 5px; }
  .chip { padding: 3px 8px; border-radius: 999px; font-size: .66rem; font-weight: 900; letter-spacing: .03em; }
  .live-chip { color: #07150a; background: #62db84; }
  .soon-chip { color: #b7b2a9; background: #24221e; }
  .free-chip { color: #cfeedd; background: #1c3a26; }
  .premium-chip { color: #f7e4d3; background: #3a2616; }
  .level h2 { margin: 4px 0 0; font-size: 1.3rem; color: #f5f3ee; }
  .guide { color: #8f8b84; font-size: .78rem; font-weight: 700; }
  .summary { margin: 4px 0 6px; color: #b5b1a8; font-size: .88rem; line-height: 1.5; }
  .lessons { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: .84rem; }
  .lessons a { color: #d6d2ca; text-decoration: none; }
  .lessons a:hover { color: #fff; text-decoration: underline; }
  .empty { margin: 0; color: #7f7b74; font-size: .82rem; }
  .start { display: block; margin-top: auto; padding: 11px 14px; border-radius: 10px; background: #62db84; color: #07150a; font-weight: 900; text-align: center; text-decoration: none; }
  @media (max-width: 640px) { .page-root { padding: 0 16px; } }
</style>
