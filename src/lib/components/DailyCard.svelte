<script lang="ts">
  // The homepage's daily-habit card: today's endgame, the streak, and (once
  // enough people have played) how many solved it. One button.
  import { onMount } from 'svelte';
  import { authLoading, currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { track } from '$lib/analytics';
  import Icon from '$lib/components/Icon.svelte';
  import { formatCountdown, msUntilNextDaily, type DailyStreak } from '$lib/journey/daily';

  interface DailySummary {
    number: number;
    streak: DailyStreak;
    personal: boolean;
    today: { finished: boolean; solved: number; total: number } | null;
  }

  let summary: DailySummary | null = null;
  let loadedFor: string | null | undefined = undefined;
  let countdown = '';

  async function load() {
    const response = await authedFetch('/api/journey/daily', { cache: 'no-store' }).catch(() => null);
    summary = response?.ok ? await response.json() : null;
  }

  // Wait for auth so a signed-in player's own streak comes back, and reload if they sign in.
  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    void load();
  }

  onMount(() => {
    const tick = () => { countdown = formatCountdown(msUntilNextDaily()); };
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  });

  $: done = !!summary?.today?.finished;
  $: started = !!summary?.today && !done;
</script>

{#if summary}
  <a class="daily" class:done href="/daily" on:click={() => track('daily_card_clicked', { done, streak: summary?.streak.current ?? 0 })}>
    <span class="badge" aria-hidden="true">{done ? '✓' : summary.number}</span>
    <span class="text">
      <strong>{#if done}Daily #{summary.number} · {summary.today?.solved}/{summary.today?.total} solved{:else}Today’s Endgames · #{summary.number}{/if}</strong>
      <small>
        {#if done}Next one in {countdown}{:else if started}Pick up where you left off{:else if summary.personal}3 puzzles from your weakest endgames · 2 minutes{:else}3 puzzles · about 2 minutes · free{/if}
        
      </small>
    </span>
    {#if summary.streak.current > 0}<span class="streak" title="Days in a row"><Icon name="flame" size={14} />{summary.streak.current}</span>{/if}
    <span class="go">{done ? 'See' : started ? 'Resume' : 'Play'} →</span>
  </a>
{/if}

<style>
  .daily { display: flex; align-items: center; gap: 12px; max-width: 640px; margin: 0 auto 18px; padding: 12px 14px; border: 1px solid rgba(245, 197, 66, .4); border-radius: 14px; background: linear-gradient(90deg, rgba(245, 197, 66, .1), rgba(245, 197, 66, .03)); color: #eeeae3; text-decoration: none; transition: border-color .15s, transform .15s; }
  .daily:hover { border-color: #f5c542; transform: translateY(-1px); }
  .daily:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .daily.done { border-color: #2f3a2f; background: rgba(98, 219, 132, .05); }
  .badge { display: grid; flex: none; width: 38px; height: 38px; place-items: center; border-radius: 10px; background: #f5c542; color: #1b1500; font-size: .95rem; font-weight: 950; font-variant-numeric: tabular-nums; }
  .done .badge { background: #62db84; color: #07150a; }
  .text { text-align: left; display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 1px; }
  .text strong { font-size: .95rem; }
  .text small { color: #a9a49b; font-size: .76rem; }
  .streak { display: inline-flex; flex: none; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; background: #3a2a12; color: #ffc46b; font-size: .78rem; font-weight: 900; }
  .go { flex: none; color: #f5c542; font-size: .85rem; font-weight: 900; }
  .done .go { color: #8f8b84; }
</style>
