<script lang="ts">
  import { countryName, flagUrl } from '$lib/review/country';

  /** ISO alpha-2. Nothing is drawn for null or a code with no flag file. */
  let { code, height = 14 }: { code: string | null | undefined; height?: number } = $props();
  let broken = $state(false);
  // A different country means a different image, so a failure on one must not hide the next.
  $effect(() => { void code; broken = false; });
</script>

{#if code && !broken}
  <img class="flag" src={flagUrl(code)} alt={countryName(code)} title={countryName(code)} width={Math.round(height * 1.5)} {height} loading="lazy" onerror={() => (broken = true)} />
{/if}

<style>
  .flag { display: inline-block; flex: none; vertical-align: -2px; border-radius: 2px; box-shadow: 0 0 0 1px rgba(255, 255, 255, .14); object-fit: cover; }
</style>
