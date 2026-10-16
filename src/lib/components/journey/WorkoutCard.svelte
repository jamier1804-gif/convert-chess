<script lang="ts">
  // "Today's workout" summary card, shown on the journey and the Practice
  // page. It previews the exact plan the workout page will deal.
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { localYmd } from '$lib/journey/rewards';
  import { WORKOUT_MINUTES, type WorkoutPlan } from '$lib/journey/workout';
  import type { LevelId } from '$lib/levels';

  export let focusLevel: LevelId | null;
  /** Main call to action (e.g. for a player who has cleared everything). */
  export let prominent = false;

  let plan: WorkoutPlan | null = null;
  let remaining: number | null = null;
  let failed = false;
  let loadedKey = '';

  async function load(key: string) {
    const response = await authedFetch(`/api/journey/workout?focus=${focusLevel ?? ''}&today=${localYmd()}`, { cache: 'no-store' }).catch(() => null);
    if (key !== loadedKey) return;
    if (!response?.ok) { failed = true; return; }
    const body = await response.json();
    plan = body.plan;
    remaining = body.remaining;
  }

  $: if (!$authLoading) {
    const key = `${$currentUser?.id ?? 'guest'}:${focusLevel}`;
    if (key !== loadedKey) { loadedKey = key; failed = false; void load(key); }
  }

  $: doneToday = remaining === 0;
</script>

{#if !failed}
  <a class="workout" class:prominent class:done={doneToday} href="/practice/workout" aria-busy={!plan}>
    <span class="icon" aria-hidden="true">
      {#if doneToday}
        <svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7" /></svg>
      {:else}
        <svg viewBox="0 0 24 24"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" /></svg>
      {/if}
    </span>
    <span class="body">
      <strong>{doneToday ? 'Today’s workout done' : 'Today’s workout'}</strong>
      {#if plan}
        <span class="meta">
          {#if doneToday}
            Back tomorrow with fresh positions.
          {:else}
            {plan.total} positions · about {WORKOUT_MINUTES} minutes{#if plan.categories.length} · {plan.categories.map((c) => `${c.count} ${c.label.toLowerCase()}`).join(', ')}{/if}
          {/if}
        </span>
      {:else}
        <span class="meta skeleton">&nbsp;</span>
      {/if}
    </span>
    <span class="go" aria-hidden="true">{doneToday ? 'View' : 'Start'}</span>
  </a>
{/if}

<style>
  .workout { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid #2c2a25; border-radius: 16px; background: #12110e; color: inherit; text-decoration: none; font-family: Inter, sans-serif; transition: border-color .15s ease; }
  .workout:hover { border-color: #3d3a33; }
  .workout:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .prominent { padding: 16px; border-color: #2d6b3d; background: #111a13; }
  .icon { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 12px; background: #1c3a26; }
  .icon svg { width: 22px; height: 22px; fill: none; stroke: #8ce8a6; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  .done .icon { background: #24221e; }
  .done .icon svg { stroke: #62db84; }
  .body { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
  strong { color: #f5f3ee; font-size: .95rem; }
  .meta { color: #8f8b84; font-size: .78rem; line-height: 1.35; }
  .skeleton { width: 70%; border-radius: 6px; background: #1f1e1a; }
  .go { flex: none; padding: 6px 12px; border-radius: 999px; background: #62db84; color: #07150a; font-size: .78rem; font-weight: 950; }
  .done .go { background: #24221e; color: #d6d2ca; }
</style>
