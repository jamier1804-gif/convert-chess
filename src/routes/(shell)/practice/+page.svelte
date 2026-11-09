<script lang="ts">
  import ArcadeIcon from '$lib/components/ArcadeIcon.svelte';
  import type { GameKey } from '$lib/data/skills';
  import { shellEvent } from '$lib/redesign/events';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { MODES, forSubject, isLive, type PracticeMode } from '$lib/redesign/modes';
  import { SUBJECTS, subjectById, type SubjectId } from '$lib/redesign/subjects';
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

  type Filter = 'all' | SubjectId;
  let filter: Filter = 'all';
  const chips: { id: Filter; label: string }[] = [{ id: 'all', label: 'All' }, ...SUBJECTS.map((s) => ({ id: s.id as Filter, label: s.name }))];

  // For one subject, only the modes that apply to it; for All, every mode.
  $: relevant = MODES.filter((m) => filter === 'all' || forSubject(m, filter));
  $: live = relevant.filter((m) => isLive(m, filter === 'all' ? undefined : filter));

  const entry = (mode: PracticeMode) => (filter === 'all' ? Object.values(mode.subjects).find((s) => s?.href) : mode.subjects[filter]);
  const tags = (mode: PracticeMode) =>
    SUBJECTS.filter((s) => mode.subjects[s.id]).map((s) => ({ s, live: !!mode.subjects[s.id]?.href }));
  $: subjectName = filter === 'all' ? '' : subjectById(filter)?.name ?? '';
</script>

<svelte:head><title>Practice | ConvertChess</title></svelte:head>

<div class="page">
  <header>
    <span class="ui-eyebrow">On the board</span>
    <h1 class="ui-h1">Put it into <span class="ui-accent-text">practice.</span></h1>
    <p class="ui-lede">Lessons teach the idea. These make it stick.</p>
  </header>

  <section class="daily ui-card" aria-label="Daily practice">
    <span class="icon"><ShellIcon name="flame" size={30} fill stroke={1.5} /></span>
    <div class="text">
      <strong>Daily practice</strong>
      <p>Play three Convert It positions. When enough positions are available, they'll come from completed courses.</p>
    </div>
    <a class="ui-btn" href="/convert-it?learned=1">Start practice →</a>
  </section>

  <div class="filters" role="group" aria-label="Practise a subject">
    {#each chips as chip (chip.id)}
      <button class:on={filter === chip.id} aria-pressed={filter === chip.id} on:click={() => { filter = chip.id; shellEvent('practice_filter', chip.id); }}>{chip.label}</button>
    {/each}
  </div>

  {#if live.length}
    <section>
      <div class="head"><h2 class="ui-h2">{filter === 'all' ? 'Practice modes' : `Practise ${subjectName.toLowerCase()}`}</h2></div>
      <div class="grid">
        {#each live as mode (mode.id)}
          {@const e = entry(mode)}
          <a class="mode ui-card s-{filter === 'all' ? 'endgames' : filter}" href={e?.href} on:click={() => shellEvent('practice_mode', mode.id)}>
            <div class="mode-visual art-{mode.id}" aria-hidden="true">
              <span class="art-spark spark-one">✦</span><span class="art-spark spark-two">✧</span>
              <span class="mode-emblem">{#if mode.id === 'play-a-bot'}<img class="maia-art" src="/maia-avatar.svg" alt="" />{:else if gameArt[mode.id]}<ArcadeIcon game={gameArt[mode.id]} />{:else}<ShellIcon name={mode.icon} size={52} />{/if}</span>
            </div>
            <strong>{mode.name}</strong>
            <p>{mode.text}</p>
            <div class="tags">{#each tags(mode).filter((t) => t.live) as t}<span class="tag s-{t.s.id}">{t.s.name}</span>{/each}</div>
            {#if shownRatings[mode.id] != null}<span class="rating-pill">Rating <b>{shownRatings[mode.id]}</b></span>{/if}
            <b>Play <ShellIcon name="arrow" size={14} stroke={2.5} /></b>
          </a>
        {/each}
      </div>
    </section>
  {/if}

</div>

<style>
  .page { display: grid; gap: 32px; }
  header .ui-h1 { margin-top: 10px; }
  header .ui-lede { margin-top: 10px; }
  .daily { display: flex; align-items: center; gap: 18px; padding: 20px 24px; background: var(--surface-2); border-color: var(--line-strong); }
  .daily .icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 16px; background: var(--surface-3); color: var(--flame); }
  .daily .text { flex: 1; }
  .daily strong { font-size: 17px; }
  .daily p { margin-top: 4px; color: var(--muted); font-size: 13px; }
  .filters { display: flex; flex-wrap: wrap; gap: 6px; }
  .filters button { padding: 10px 16px; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--muted); font-size: 12px; font-weight: 800; }
  .filters button:hover { color: var(--text); background: var(--surface); }
  .filters button.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .head { margin-bottom: 16px; }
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
  @media (max-width: 640px) { .page { gap: 26px; } .grid { grid-template-columns: 1fr; } .mode-visual { height: 120px; } .mode-emblem { width: 82px; height: 82px; border-radius: 23px; } .mode-emblem :global(svg) { width: 58px; height: 58px; } }
  .rating-pill { margin-top: 2px; color: var(--muted); font-size: 12px; font-weight: 800; }
  .rating-pill b { color: var(--accent); font-size: 14px; }
</style>
