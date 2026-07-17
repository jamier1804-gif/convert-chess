<script lang="ts">
  import Survive from '$lib/components/Survive.svelte';
  import { defensiveMoveDrills } from '$lib/data/drills/surviveDrills';
</script>

<svelte:head><title>Survive — ConvertChess</title></svelte:head>

{#if defensiveMoveDrills.length > 0}
  <Survive drills={defensiveMoveDrills} backHref="/" />
{:else}
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;color:#888;background:#0a0a09">
    <p>No Survive drills found.</p>
  </div>
{/if}
