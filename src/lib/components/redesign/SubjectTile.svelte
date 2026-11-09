<script lang="ts">
  import type { Subject } from '$lib/redesign/subjects';
  import { shellEvent } from '$lib/redesign/events';
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<{ select: string }>();
  export let subject: Subject;
  /** 0–100: how much of this subject the learner has finished. */
  export let pct = 0;
  /** The courses below are showing only this subject. */
  export let selected = false;
</script>

<!-- A tile filters the courses on the same page; it does not go anywhere. -->
<button type="button" class="tile s-{subject.id}" class:selected aria-pressed={selected} on:click={() => { shellEvent('subject_tile', subject.id); dispatch('select', subject.id); }}>
  <span class="disc"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="44" height="44" /></span>
  <span class="text">
    <strong>{subject.name}</strong>
    <small>{subject.live ? subject.tagline : 'Coming soon'}</small>
  </span>
  {#if subject.live}<span class="ui-bar"><i style="width:{pct}%"></i></span>{/if}
</button>

<style>
  .tile {
    position: relative; display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 14px; padding: 16px;
    background: linear-gradient(125deg, color-mix(in srgb, var(--c) 20%, var(--surface)), color-mix(in srgb, var(--c) 5%, var(--surface)) 85%); border: 1px solid color-mix(in srgb, var(--c) 35%, var(--line)); border-radius: var(--r-lg);
    box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 28%, var(--bg)); transition: transform .1s, box-shadow .1s, border-color .15s;
  }
  .tile { width: 100%; font: inherit; color: inherit; text-align: left; cursor: pointer; }
  .tile:hover { border-color: var(--c); }
  .tile.selected { border-color: var(--c); background: linear-gradient(125deg, color-mix(in srgb, var(--c) 34%, var(--surface)), color-mix(in srgb, var(--c) 12%, var(--surface)) 85%); }
  .tile:active { transform: translateY(3px); box-shadow: 0 1px 0 color-mix(in srgb, var(--c) 28%, var(--bg)); }
  .disc { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 16px; background: color-mix(in srgb, var(--c) 29%, var(--surface-2)); }
  .disc img { filter: drop-shadow(0 2px 0 rgba(0, 0, 0, .3)); }
  strong, small { display: block; }
  strong { font-size: 16px; letter-spacing: -.02em; }
  small { margin-top: 3px; color: var(--muted); font-size: 12px; }
  .ui-bar { grid-column: 1 / -1; margin-top: -2px; }
</style>
