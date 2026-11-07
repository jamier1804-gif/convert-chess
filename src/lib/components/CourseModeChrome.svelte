<script lang="ts">
  // The phone frame every course mode shares with the lesson player: a slim
  // top bar (back arrow and progress), and a control row under the board with
  // settings, flip and the mode list. Desktop never sees it.
  import { createEventDispatcher, onMount } from 'svelte';
  import Icon from '$lib/components/Icon.svelte';
  import LessonSettings from '$lib/components/LessonSettings.svelte';
  import { courseGameSolved, type CourseGame } from '$lib/courses/gameProgress';

  export let skillId: string;
  /** The mode on screen. */
  export let current: CourseGame | 'practice';
  export let backHref = '/';
  export let solved = 0;
  export let total = 0;
  /** The board's position, for the settings dialog's FEN tools. */
  export let fen = '';

  /** Show a Quit button in the top bar (the page then ends the run with a result card). */
  export let quit = false;

  const dispatch = createEventDispatcher<{ flip: void; quit: void }>();

  type Row = { key: string; label: string; value: string; unit: string; href: string | null; tone: string; icon: 'book' | 'target' | 'bolt' | 'bulb' | 'badge' | 'flame' };
  let name = '';
  let rows: Row[] = [];
  let modesOpen = false;
  let settingsOpen = false;

  const back = () => `&back=${encodeURIComponent(backHref)}`;

  onMount(async () => {
    try {
      const body = await (await fetch(`/api/course-modes?course=${encodeURIComponent(skillId)}`)).json();
      name = body.name ?? '';
      const c = body.counts ?? {};
      const mine = (game: CourseGame, key: string, label: string, unit: string, tone: string, icon: Row['icon'], path: string): Row | null =>
        c[game] ? {
          key, label, unit, tone, icon,
          value: `${Math.min(courseGameSolved(game, skillId), c[game])}/${c[game]}`,
          href: current === (game as string) ? null : `${path}?course=${encodeURIComponent(skillId)}${back()}`,
        } : null;
      rows = [
        { key: 'learn', label: 'Learn', value: '', unit: 'the lessons', href: backHref, tone: 'green', icon: 'book' },
        { key: 'practice', label: 'Practice', value: String(body.masteryTotal ?? ''), unit: 'positions', href: current === 'practice' ? null : `/practice/skill/${skillId}`, tone: 'amber', icon: 'target' },
        mine('convert-it', 'convert-it', 'Convert It', 'solved', 'orange', 'bolt', '/convert-it'),
        mine('hold-the-draw', 'hold-the-draw', 'Hold the Draw', 'held', 'cyan', 'badge', '/hold-the-draw'),
        mine('puzzles', 'puzzles', 'Puzzles', 'solved', 'purple', 'flame', '/puzzles'),
        mine('safe-or-blunder', 'safe-or-blunder', 'Safe or Blunder', 'solved', 'green', 'bulb', '/safe-or-blunder'),
      ].filter((row): row is Row => !!row);
    } catch { /* the bar still works without the list */ }
  });

  $: percent = total ? Math.min(100, (solved / total) * 100) : 0;
</script>

<div class="cmc-head">
  {#if quit}
    <!-- Leaving part-way shows the result card first (the page decides). -->
    <button type="button" class="cmc-back" on:click={() => dispatch('quit')} aria-label="Back to the course">←</button>
  {:else}
    <a class="cmc-back" href={backHref} data-sveltekit-reload aria-label="Back to the course">←</a>
  {/if}
  <div class="cmc-bar" role="progressbar" aria-valuemin="0" aria-valuemax={total} aria-valuenow={solved}><i style={`width:${percent}%`}></i></div>
  {#if quit}<button type="button" class="cmc-quit" on:click={() => dispatch('quit')}>Quit</button>{/if}
</div>

<div class="cmc-controls">
  <button type="button" class="cmc-btn" on:click={() => (settingsOpen = true)} aria-label="Settings"><Icon name="gear" size={18} glow={false} tone="inherit" /></button>
  <button type="button" class="cmc-btn" on:click={() => dispatch('flip')} aria-label="Flip board"><Icon name="flip" size={17} glow={false} tone="inherit" /></button>
  <span class="cmc-spacer"></span>
  <div class="cmc-modes">
    <button type="button" class="cmc-btn" class:on={modesOpen} aria-haspopup="menu" aria-expanded={modesOpen} aria-label="Modes" on:click={() => (modesOpen = !modesOpen)}><Icon name="target" size={18} glow={false} tone="inherit" /></button>
    {#if modesOpen}
      <button type="button" class="cmc-scrim" aria-label="Close modes" on:click={() => (modesOpen = false)}></button>
      <div class="cmc-menu" role="menu">
        {#each rows as row (row.key)}
          {#if row.href}
            <a class={`cmc-row tone-${row.tone}`} role="menuitem" href={row.href} data-sveltekit-reload>
              <span class="cmc-icon"><Icon name={row.icon} size={20} /></span><strong>{row.label}</strong><span class="cmc-val"><b>{row.value}</b><small>{row.unit}</small></span>
            </a>
          {:else}
            <div class={`cmc-row cmc-current tone-${row.tone}`} role="menuitem" aria-current="true">
              <span class="cmc-icon"><Icon name={row.icon} size={20} /></span><strong>{row.label}</strong><span class="cmc-val"><b>{row.value}</b><small>{row.unit}</small></span>
            </div>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
</div>

<LessonSettings bind:open={settingsOpen} {fen} courseTitle={name} />

<style>
  .cmc-head, .cmc-controls { display: none; }
  @media (max-width: 640px) {
    .cmc-head { position: fixed; z-index: 40; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 12px; height: 40px; box-sizing: border-box; padding: 0 14px; max-width: 480px; margin: 0 auto; background: #0a0a09; }
    .cmc-back { border: 0; background: none; cursor: pointer; font: inherit; display: grid; place-items: center; width: 28px; height: 28px; color: #f0ede6; font-size: 1.35rem; font-weight: 800; text-decoration: none; }
    .cmc-bar { flex: 1; min-width: 0; height: 12px; border-radius: 999px; background: #34332f; overflow: hidden; }
    .cmc-quit { flex: none; padding: 4px 10px; border: 1px solid #3a3833; border-radius: 999px; background: none; color: #bdb9b0; font: inherit; font-size: .8rem; font-weight: 800; cursor: pointer; }
    .cmc-bar i { display: block; height: 100%; border-radius: 999px; background: #44cc44; transition: width .3s; }
    .cmc-controls { position: fixed; z-index: 40; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 8px; height: calc(54px + env(safe-area-inset-bottom, 0px)); box-sizing: border-box; padding: 8px 10px env(safe-area-inset-bottom, 0px); max-width: 480px; margin: 0 auto; background: #0a0a09; }
    .cmc-spacer { flex: 1; }
    .cmc-btn { display: grid; place-items: center; min-width: 44px; height: 40px; padding: 0 10px; border: 1px solid #2f2e2a; border-radius: 12px; background: #1c1b18; color: #e9e6df; font: inherit; font-size: 1.4rem; line-height: 1; cursor: pointer; }
    .cmc-btn.on { border-color: #44cc44; }
    .cmc-scrim { position: fixed; inset: 0; z-index: 70; border: 0; background: transparent; }
    .cmc-menu { position: absolute; z-index: 71; right: 10px; bottom: calc(100% + 8px); width: min(300px, calc(100vw - 20px)); padding: 6px; border: 1px solid #2f2e2a; border-radius: 16px; background: #181714; box-shadow: 0 16px 44px rgba(0, 0, 0, .6); }
    .cmc-row { display: grid; grid-template-columns: 28px 1fr auto; align-items: center; gap: 10px; min-height: 50px; box-sizing: border-box; padding: 6px 12px; border-radius: 12px; color: #e9e6df; text-decoration: none; }
    .cmc-row strong { font-size: .95rem; font-weight: 800; }
    .cmc-icon { display: grid; place-items: center; }
    .cmc-val { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.1; }
    .cmc-val b { font-size: 1.05rem; font-weight: 900; font-variant-numeric: tabular-nums; color: var(--t, #e9e6df); }
    .cmc-val small { font-size: .62rem; font-weight: 600; opacity: .7; }
    .tone-green { --t: #5ee36a; } .tone-amber { --t: #f8c24a; } .tone-orange { --t: #ff8a3d; } .tone-cyan { --t: #4de3ff; } .tone-purple { --t: #c18bff; }
    .cmc-current { background: linear-gradient(135deg, #2fb352, #1d8a3d); color: #fff; }
    .cmc-current .cmc-val b { color: #fff; }
    a.cmc-row:active { background: #22211d; }
  }
</style>
