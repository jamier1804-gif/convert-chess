<script lang="ts">
  // The homepage's daily-habit button: three words, plus the streak once
  // there is one. Sits beside "Take the Elo test".
  import { authLoading, currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { track } from '$lib/analytics';
  import Icon from '$lib/components/Icon.svelte';
  import type { DailyStreak } from '$lib/journey/daily';

  interface DailySummary {
    hasTest: boolean;
    streak: DailyStreak;
    today: { finished: boolean; solved: number; total: number } | null;
  }

  let summary: DailySummary | null = null;
  let loadedFor: string | null | undefined = undefined;

  async function load() {
    const response = await authedFetch('/api/journey/daily', { cache: 'no-store' }).catch(() => null);
    summary = response?.ok ? await response.json() : null;
  }

  // Wait for auth so a signed-in player's own streak comes back, and reload if they sign in.
  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    void load();
  }

  $: done = !!summary?.today?.finished;
  $: label = done ? 'Done for today' : 'Daily puzzles';
</script>

{#if summary?.hasTest}
  <a class="daily" class:done href="/daily" on:click={() => track('daily_card_clicked', { done, streak: summary?.streak.current ?? 0 })}>
    {#if summary && summary.streak.current > 0}<span class="streak" title="Days in a row"><Icon name="flame" size={14} />{summary.streak.current}</span>{/if}
    <span>{label}{done ? '' : ' →'}</span>
  </a>
{/if}

<style>
  .daily { display: inline-flex; align-items: center; gap: 8px; padding: 12px 18px; border: 1px solid rgba(245, 197, 66, .52); border-radius: 11px; background: linear-gradient(180deg,rgba(245,197,66,.11),rgba(245,197,66,.055)); color: #f5c542; font-size: .9rem; font-weight: 900; text-decoration: none; box-shadow:0 10px 26px rgba(0,0,0,.1);transition: border-color .15s, background .15s, box-shadow .15s,transform .15s; }
  .daily:hover { border-color: #f5c542; background: linear-gradient(180deg,rgba(245,197,66,.17),rgba(245,197,66,.09));box-shadow:0 13px 28px rgba(0,0,0,.16),0 0 20px rgba(245,197,66,.06);transform: translateY(-1px); }
  .daily:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .daily.done { border-color: #343730; background: transparent; color: #8f8b84; }
  .streak { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: #3a2a12; color: #ffc46b; font-size: .78rem; }
</style>
