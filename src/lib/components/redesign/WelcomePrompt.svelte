<script lang="ts">
  import { onMount } from 'svelte';
  import ShellIcon from './ShellIcon.svelte';
  import { resumeHref } from '$lib/redesign/progress';
  import { shellEvent } from '$lib/redesign/events';
  import { readWelcome } from '$lib/redesign/welcome';

  // Offered once to someone who has not set up a path and is not part-way
  // through a lesson. It is a prompt, never a redirect: a visitor who arrived
  // for a lesson or a search result gets what they came for first.
  let show = false;
  onMount(() => { show = readWelcome() === null; });
  $: visible = show && !$resumeHref;
</script>

{#if visible}
  <a class="prompt ui-card" href="/welcome" on:click={() => shellEvent('home_welcome_prompt_clicked')}>
    <span class="icon"><ShellIcon name="spark" size={20} /></span>
    <span class="text"><strong>New here? Set up your path</strong><small>Four quick questions and we'll point you at the right place to start.</small></span>
    <span class="go">1 minute <ShellIcon name="arrow" size={14} stroke={2.5} /></span>
  </a>
{/if}

<style>
  .prompt { display: flex; align-items: center; gap: 14px; padding: 14px 18px; background: var(--surface-2); border-color: var(--line-strong); transition: border-color .15s; }
  .prompt:hover { border-color: var(--accent); }
  .icon { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 12px; background: var(--surface-3); color: var(--accent); }
  .text { flex: 1; min-width: 0; }
  strong, small { display: block; }
  strong { font-size: 14px; }
  small { margin-top: 2px; color: var(--muted); font-size: 12px; }
  .go { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); font-size: 12px; font-weight: 850; white-space: nowrap; }
  @media (max-width: 520px) { small { display: none; } }
</style>
