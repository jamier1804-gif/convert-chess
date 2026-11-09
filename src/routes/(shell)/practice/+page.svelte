<script lang="ts">
  import ArcadeIcon from '$lib/components/ArcadeIcon.svelte';
  import type { GameKey } from '$lib/data/skills';
  import { shellEvent } from '$lib/redesign/events';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { MODES, isLive, type PracticeMode } from '$lib/redesign/modes';
  import { SUBJECTS } from '$lib/redesign/subjects';
  import { onMount } from 'svelte';
  import { ratingOf, readRatings, runsOf, type ModeRatings, type RatedMode } from '$lib/arcade/modeRating';

  // Reuse the same illustrations that introduce each playable game.
  const gameArt: Record<string, GameKey> = {
    'convert-it': 'convert-it',
    'hold-the-draw': 'hold-the-draw',
    'safe-or-blunder': 'safe-or-blunder',
    'puzzle-rush': 'countdown',
  };

  // Each mode's rating, from the runs played so far.
  const ratedAs: Record<string, RatedMode> = { 'safe-or-blunder': 'safe-or-blunder', 'play-a-bot': 'maia', 'convert-it': 'convert-it', 'puzzle-rush': 'countdown', 'hold-the-draw': 'hold-the-draw' };
  let ratings: ModeRatings = {};
  onMount(() => {
    const refresh = () => { ratings = readRatings(); };
    refresh();
    window.addEventListener('cc-progress-synced', refresh);
    return () => window.removeEventListener('cc-progress-synced', refresh);
  });
  // Recomputed whenever the ratings load (a plain function call in the template would not be).
  $: shownRatings = Object.fromEntries(Object.entries(ratedAs).map(([id, mode]) => [id, runsOf(ratings, mode) ? ratingOf(ratings, mode) : null])) as Record<string, number | null>;

  /** Best rating a mode has reached, and how its last run moved it. */
  $: bests = Object.fromEntries(Object.entries(ratedAs).map(([id, mode]) => [id, runsOf(ratings, mode) ? Math.max(...(ratings[mode]?.points.map((p) => p.r) ?? [0])) : null])) as Record<string, number | null>;
  $: lastMove = Object.fromEntries(Object.entries(ratedAs).map(([id, mode]) => [id, ratings[mode]?.points.at(-1)?.d ?? 0])) as Record<string, number>;

  const CATEGORIES = [
    { id: 'think', name: 'Think fast', text: 'Quick decisions and tactics under pressure.', modes: ['puzzle-rush', 'safe-or-blunder'] },
    { id: 'play', name: 'Play and judge', text: 'Face human-like opponents and read their level.', modes: ['play-a-bot', 'guess-the-elo'] },
    { id: 'endgames', name: 'Endgames', text: 'Win the won positions, hold the lost ones.', modes: ['convert-it', 'hold-the-draw'] },
  ];
  $: categories = CATEGORIES.map((c) => ({ ...c, items: c.modes.map((id) => live.find((m) => m.id === id)).filter((m): m is PracticeMode => !!m) }));
  $: uncategorised = live.filter((m) => !CATEGORIES.some((c) => c.modes.includes(m.id)));
  // Every mode that is playable, started at its first live page.
  $: live = MODES.filter((m) => isLive(m));
  const entry = (mode: PracticeMode) => Object.values(mode.subjects).find((s) => s?.href);
  const tags = (mode: PracticeMode) =>
    SUBJECTS.filter((s) => mode.subjects[s.id]).map((s) => ({ s, live: !!mode.subjects[s.id]?.href }));
</script>

<svelte:head>
  <title>Chess practice: puzzles, endgames, Maia | ConvertChess</title>
  <meta name="description" content="Practise what you learn with Puzzle Rush, Safe or Blunder, Convert It, Hold the Draw and games against Maia, a human-like chess AI. Each mode keeps a rating." />
</svelte:head>

<div class="page">
  <header>
    <span class="ui-eyebrow">On the board</span>
    <h1 class="ui-h1">Put it into <span class="ui-accent-text">practice.</span></h1>
    <p class="ui-lede">Lessons teach the idea. These make it stick.</p>
  </header>

  {#if live.length}
    <section>
      <p class="progress-note">Rated modes move your rating with every run. See it grow on <a href="/progress">Progress</a>.</p>
      {#each [...categories, { id: 'more', name: 'More', text: '', modes: [], items: uncategorised }].filter((c) => c.items.length) as cat (cat.id)}
      <div class="head"><h2 class="ui-h2">{cat.name}</h2>{#if cat.text}<p>{cat.text}</p>{/if}</div>
      <div class="grid">
        {#each cat.items as mode (mode.id)}
          {@const e = entry(mode)}
          <a class="mode ui-card s-endgames" href={e?.href} on:click={() => shellEvent('practice_mode', mode.id)}>
            <div class="mode-visual art-{mode.id}" aria-hidden="true">
              <span class="art-spark spark-one">✦</span><span class="art-spark spark-two">✧</span>
              <span class="mode-emblem">{#if mode.id === 'play-a-bot'}<img class="maia-art" src="/maia-avatar.svg" alt="" />{:else if mode.id === 'guess-the-elo'}<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="27" r="16"/><path d="m39 39 14 14"/><path d="M21.5 22a6 6 0 1 1 8.5 5.4c-2 1-3 2-3 4"/><circle cx="27" cy="36.5" r=".8" fill="currentColor"/></svg>{:else if gameArt[mode.id]}<ArcadeIcon game={gameArt[mode.id]} />{:else}<ShellIcon name={mode.icon} size={52} />{/if}</span>
            </div>
            <strong>{mode.name}</strong>
            <p>{mode.text}</p>
            <div class="tags">{#each tags(mode).filter((t) => t.live) as t}<span class="tag s-{t.s.id}">{t.s.name}</span>{/each}</div>
            {#if shownRatings[mode.id] != null}<span class="rating-pill">Rating <b>{shownRatings[mode.id]}</b> · best {bests[mode.id]}{#if lastMove[mode.id]} · last {lastMove[mode.id] > 0 ? '+' : ''}{lastMove[mode.id]}{/if}</span>
            {:else if ratedAs[mode.id]}<span class="rating-pill">Not rated yet</span>{/if}
            <b>Play <ShellIcon name="arrow" size={14} stroke={2.5} /></b>
          </a>
        {/each}
      </div>
      {/each}
    </section>
  {/if}

</div>

<style>
  .page { display: grid; gap: 32px; }
  header .ui-h1 { margin-top: 10px; }
  header .ui-lede { margin-top: 10px; }
  .head { margin: 8px 0 14px; }
  .head p { margin-top: 4px; color: var(--muted); font-size: 13px; }
  .grid + .head { margin-top: 30px; }
  .progress-note { margin-bottom: 8px; color: var(--muted); font-size: 13px; }
  .progress-note a { color: var(--accent); font-weight: 800; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
  .mode { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 20px; box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 26%, var(--bg)); transition: transform .1s, border-color .15s; }
  a.mode:hover { border-color: var(--c); }
  a.mode:active { transform: translateY(3px); box-shadow: none; }
  .mode.soon { box-shadow: none; opacity: .72; }
  .mode-visual { position: relative; display: flex; align-items: center; justify-content: center; width: calc(100% + 40px); height: 136px; margin: -20px -20px 10px; border-radius: 16px 16px 0 0; background: color-mix(in srgb, var(--c) 13%, var(--surface-2)); border-bottom: 1px solid var(--line); overflow: hidden; }
  .mode-visual { --art: #b6eb88; background: radial-gradient(circle at 50% 48%, color-mix(in srgb, var(--art) 21%, #203127), color-mix(in srgb, var(--art) 6%, #1c2c21) 80%); }
  .art-play-a-bot { --art: #c5a3ff; }
  .maia-art { width: 82px; height: 82px; filter: drop-shadow(0 3px 0 #14261b55); }
  .art-convert-it { --art: #ffb35b; }
  .art-hold-the-draw { --art: #8fcaff; }
  .art-safe-or-blunder { --art: #f5d16b; }
  .art-puzzle-rush { --art: #a6e88c; }
  .art-guess-the-elo { --art: #ff8fb8; }
  .mode-emblem { position: relative; z-index: 1; display: grid; place-items: center; width: 100px; height: 100px; border: 2px solid color-mix(in srgb, var(--art) 65%, #284132); border-radius: 28px; background: color-mix(in srgb, var(--art) 13%, #203429); color: var(--art); box-shadow: 0 6px 0 color-mix(in srgb, var(--art) 28%, #102017), 0 12px 22px #0004; transform: rotate(-4deg); }
  .mode-emblem :global(svg) { width: 70px; height: 70px; filter: drop-shadow(0 3px 0 #14261b55); }
  .art-spark { position: absolute; color: var(--art); opacity: .65; font-size: 18px; }
  .spark-one { top: 23px; right: 26%; }.spark-two { left: 23%; bottom: 24px; font-size: 15px; }
  a.mode:hover .mode-emblem { transform: rotate(0) translateY(-2px); transition: transform .15s; }
  .icon.plain { display: grid; place-items: center; width: 46px; height: 46px; margin-bottom: 8px; border-radius: 13px; background: var(--surface-3); color: var(--muted); }
  .mode strong { font-size: 17px; font-weight: 850; letter-spacing: -.02em; }
  .mode p { color: var(--muted); font-size: 13px; line-height: 1.5; }
  .tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
  .tag { padding: 3px 8px; border-radius: 6px; background: color-mix(in srgb, var(--c) 16%, var(--surface-2)); color: var(--c); font-size: 10px; font-weight: 800; letter-spacing: .04em; }
  .mode b { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 12px; color: var(--c); font-size: 12px; font-weight: 850; }
  .mode .ui-chip { margin-top: 8px; }
  @media (max-width: 640px) {
    .page { gap: 22px; }
    /* Two to a row, so there is less to scroll past. */
    .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .mode { padding: 12px; gap: 4px; }
    .mode-visual { width: calc(100% + 24px); height: 88px; margin: -12px -12px 8px; }
    .mode-emblem { width: 62px; height: 62px; border-radius: 18px; }
    .mode-emblem :global(svg) { width: 44px; height: 44px; }
    .maia-art { width: 52px; height: 52px; }
    .art-spark { display: none; }
    .mode strong { font-size: 15px; }
    .mode p { font-size: 12px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .tags { display: none; }
    .mode b { padding-top: 6px; }
  }
  .rating-pill { margin-top: 2px; color: var(--muted); font-size: 12px; font-weight: 800; }
  .rating-pill b { color: var(--accent); font-size: 14px; }
</style>
