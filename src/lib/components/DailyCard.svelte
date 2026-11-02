<script lang="ts">
  // The doorway to the Daily Endgame: today's number and a way in. It doesn't
  // ask the server whether you've played (the /daily page does), so it costs
  // nothing to show on every visit.
  import GameCard from '$lib/components/GameCard.svelte';
  import { DAILY_GAME } from '$lib/data/skills';
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser } from '$lib/stores/auth';
  import { onMount } from 'svelte';

  let streak = 0;

  onMount(() => {
    let loadId = 0;
    const stop = currentUser.subscribe((user) => {
      const id = ++loadId;
      streak = 0;
      if (!user) return;
      void authedFetch('/api/daily/stats', { cache: 'no-store' })
        .then(async (response) => response.ok ? response.json() as Promise<{ current?: number }> : null)
        .then((stats) => { if (id === loadId) streak = Math.max(0, stats?.current ?? 0); })
        .catch(() => { /* The card still works if streak stats are unavailable. */ });
    });
    return stop;
  });
</script>

<GameCard game={DAILY_GAME} stat={String(streak)} statFlame playLabel="Play today" showFormat={false} />
