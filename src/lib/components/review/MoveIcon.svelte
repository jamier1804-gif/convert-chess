<script lang="ts">
  import { CLASS_META } from '$lib/review/classMeta';
  import type { MoveClass } from '$lib/review/types';

  let { cls, size = 20 }: { cls: MoveClass; size?: number } = $props();
  const meta = $derived(CLASS_META[cls]);
</script>

<svg class="move-icon" width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={meta.label}>
  <title>{meta.label}</title>
  <circle cx="12" cy="12" r="12" fill={meta.color} />
  {@html meta.icon}
</svg>

<style>
  .move-icon { flex-shrink: 0; display: block; }
</style>
