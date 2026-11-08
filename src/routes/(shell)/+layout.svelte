<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from '$lib/components/redesign/AppShell.svelte';
  import { authLoading, currentUser } from '$lib/stores/auth';
  import { hydrateLocalProgress, hydrateMastery } from '$lib/redesign/progress';

  let { data, children } = $props();

  function refresh() {
    hydrateLocalProgress(data.levels);
    void hydrateMastery(data.levels);
  }

  // Progress is unreadable until Auth confirms a user, so read it then, and
  // again whenever a server sync brings in progress from another device.
  let loadedFor: string | null | undefined;
  $effect(() => {
    if ($authLoading) return;
    const id = $currentUser?.id ?? null;
    if (loadedFor === id) return;
    loadedFor = id;
    refresh();
  });

  onMount(() => {
    window.addEventListener('cc-progress-synced', refresh);
    return () => window.removeEventListener('cc-progress-synced', refresh);
  });
</script>

<AppShell>{@render children()}</AppShell>
