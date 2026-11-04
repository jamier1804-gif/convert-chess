<script lang="ts">
  import { onMount } from 'svelte';
  export let funny = false;
  export let thinking = false;
  let visible = false;
  onMount(() => {
    const timer = setTimeout(() => { visible = true; }, 700);
    return () => clearTimeout(timer);
  });
</script>

{#if visible}
  <p class="wait" role="status">{funny ? (thinking ? 'Calculating your downfall…' : 'The pieces are getting organised…') : (thinking ? 'Opponent is thinking…' : 'Preparing the position…')}</p>
{/if}

<style>
  .wait { color: #aaa9a2; font-size: .82rem; line-height: 1.4; margin: 12px 0 0; }
</style>
