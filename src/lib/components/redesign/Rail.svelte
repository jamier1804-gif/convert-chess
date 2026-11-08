<script lang="ts">
  import ShellIcon from './ShellIcon.svelte';
  import { onMount } from 'svelte';
  import { loginStreak } from '$lib/stores/progress';
  import { loadSummaries } from '$lib/review/cache';
  import { tallyMissed } from '$lib/review/insights';
  import { isEnding } from '$lib/review/missed';
  import { shellEvent } from '$lib/redesign/events';

  // Monday-first week strip; today is highlighted.
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const today = (new Date().getDay() + 6) % 7;

  // What the player's reviewed games keep pointing at, once it has happened more than once.
  let from: ReturnType<typeof tallyMissed>[number] | null = null;
  onMount(() => {
    try { const top = tallyMissed(loadSummaries().values())[0]; if (top && top.count >= 2) from = top; } catch { /* nothing saved */ }
  });
</script>

<aside class="rail">
  <section class="ui-card streak">
    <div class="top">
      <span class="flame" class:on={$loginStreak > 0}><ShellIcon name="flame" size={30} fill stroke={1.5} /></span>
      <div>
        <strong>{$loginStreak > 0 ? `${$loginStreak} day streak` : 'Start your streak'}</strong>
        <small>{$loginStreak > 0 ? 'Come back tomorrow to keep it going.' : 'Finish a lesson today to begin.'}</small>
      </div>
    </div>
    <ol class="week" aria-label="This week">
      {#each days as d, i}
        <li class:today={i === today}><span>{d}</span><i></i></li>
      {/each}
    </ol>
  </section>

  {#if from}
    <a class="ui-card from" href={from.href} on:click={() => shellEvent('rail_from_games', from?.id ?? '')}>
      <span class="icon"><ShellIcon name="target" size={22} /></span>
      <div>
        <strong>{isEnding(from.id) ? `${from.label} cost you ${from.count} moves` : `You missed a ${from.label.toLowerCase()} ${from.count} times`}</strong>
        <small>From your reviewed games. Practise {from.topic} →</small>
      </div>
    </a>
  {/if}

  <a class="ui-card level" href="/rating-test">
    <span class="icon"><ShellIcon name="test" size={22} /></span>
    <div>
      <strong>Find your level</strong>
      <small>A short test to find the right place to start.</small>
    </div>
    <ShellIcon name="chevron" size={18} />
  </a>
</aside>

<style>
  .rail { display: grid; gap: 14px; align-content: start; }
  .ui-card { padding: 18px; }
  strong, small { display: block; }
  strong { font-size: 15px; letter-spacing: -.015em; }
  small { margin-top: 4px; color: var(--muted); font-size: 12px; line-height: 1.45; }
  .top { display: flex; align-items: center; gap: 14px; }
  .flame { color: #e49b5c; display: grid; }
  .flame.on { color: var(--flame); }
  .week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin: 16px 0 0; padding: 0; list-style: none; }
  .week li { display: grid; justify-items: center; gap: 6px; font-size: 10px; font-weight: 800; color: var(--faint); }
  .week i { width: 24px; height: 24px; border-radius: 50%; background: var(--surface-3); }
  .week .today { color: var(--text); }
  .week .today i { background: transparent; border: 2px solid var(--accent); }
  .from { display: flex; align-items: center; gap: 14px; border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); }
  .from .icon { color: var(--accent); display: grid; }
  .from:hover { border-color: var(--accent); }
  .level { display: flex; align-items: center; gap: 14px; background: var(--surface-2); border-color: var(--line-strong); }
  .level:hover { border-color: var(--accent); }
  .level div { flex: 1; }
  .icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: #42395a; color: #d1b6ff; }
</style>
