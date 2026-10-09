<script lang="ts">
  import type { PackSpeed } from "$lib/import";

  export let speed: PackSpeed;
</script>

<span class="speed-icon {speed}" aria-hidden="true">
  <svg viewBox="0 0 24 24">
    {#if speed === "bullet"}
      <path d="M14.7 4.2c2.4-1.1 4.6-.9 5.1-.7.2.5.4 2.7-.7 5.1l-4.8 4.8-3.9-3.9 4.3-5.3Z" />
      <path d="m10.6 8.9-4.3.6-2.4 2.4 5.2.8M15 13l-.6 4.3-2.4 2.4-.8-5.2M7.8 16.1l-3.6 3.6M6.2 14.5l-2.4 2.4" />
      <circle cx="16.2" cy="7.1" r="1.25" />
    {:else if speed === "blitz"}
      <path d="m13.8 2.8-8 10.1h5.5l-1.1 8.3 8-11h-5.4l1-7.4Z" />
    {:else}
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 13V8.8M12 13l3.2 1.9M9.5 3h5M12 3v2.4M18.2 6.4l1.3-1.3" />
    {/if}
  </svg>
</span>

<style>
  .speed-icon {
    width: 18px;
    height: 18px;
    flex: 0 0 18px;
    display: inline-grid;
    place-items: center;
  }
  svg {
    width: 100%;
    height: 100%;
    overflow: visible;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .bullet {
    color: #ff9e4a;
    filter: drop-shadow(0 0 4px rgba(251, 146, 60, 0.72));
  }
  .blitz {
    color: #f5e642;
    filter: drop-shadow(0 0 4px rgba(245, 230, 66, 0.7));
  }
  .blitz svg {
    fill: currentColor;
    stroke-width: 1.2;
  }
  .rapid {
    color: #65f58c;
    filter: drop-shadow(0 0 4px rgba(68, 204, 68, 0.72));
  }
</style>
