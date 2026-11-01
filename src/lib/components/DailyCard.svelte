<script lang="ts">
  // The doorway to the Daily Endgame: today's number and a way in. It doesn't
  // ask the server whether you've played (the /daily page does), so it costs
  // nothing to show on every visit.
  import Icon from '$lib/components/Icon.svelte';
  import { track } from '$lib/analytics';
  import { dailyNumber, dayKey } from '$lib/dailyEndgame';

  /** Where the card sits, for analytics. */
  export let from: string;
  /** A slim one-line version for the homepage. */
  export let compact = false;

  const number = dailyNumber(dayKey());
</script>

<a class="daily" class:compact href="/daily" on:click={() => track('daily_card_clicked', { from })}>
  <span class="icon"><Icon name="flame" size={compact ? 18 : 24} /></span>
  <span class="text">
    <strong>Daily Endgame #{number}</strong>
    {#if !compact}<small>One winning position a day, the same for everyone. Convert it in as few moves as you can.</small>{/if}
  </span>
  <span class="go">{compact ? 'Play →' : 'Play today’s →'}</span>
</a>

<style>
  .daily { display: flex; align-items: center; gap: 14px; max-width: 760px; margin: 0 auto 22px; padding: 16px 18px; border-radius: 16px; background: linear-gradient(135deg, #2a1d0c, #171309); box-shadow: inset 0 0 0 1px rgba(248, 194, 74, .4), 0 10px 30px rgba(248, 194, 74, .06); color: #fff; text-decoration: none; transition: transform .15s, box-shadow .15s; }
  .daily:hover, .daily:focus-visible { transform: translateY(-2px); box-shadow: inset 0 0 0 1px #f8c24a, 0 14px 34px rgba(248, 194, 74, .14); }
  .daily:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .icon { display: grid; flex: none; width: 46px; height: 46px; place-items: center; border-radius: 13px; background: rgba(248, 194, 74, .1); }
  .text { display: grid; flex: 1; gap: 3px; min-width: 0; }
  .text strong { font-size: 1.05rem; font-weight: 900; letter-spacing: -.01em; }
  .text small { color: #bdb6a6; font-size: .84rem; line-height: 1.4; }
  .go { flex: none; padding: 9px 14px; border-radius: 10px; background: #f8c24a; color: #1c1405; font-size: .86rem; font-weight: 900; white-space: nowrap; }
  .compact { max-width: none; margin: 0 0 18px; padding: 10px 14px; gap: 10px; border-radius: 13px; }
  .compact .icon { width: 34px; height: 34px; border-radius: 10px; }
  .compact .text strong { font-size: .95rem; }
  .compact .go { padding: 7px 12px; font-size: .8rem; }
  @media (max-width: 560px) { .daily:not(.compact) { padding: 14px; gap: 11px; } .text small { font-size: .78rem; } .text strong { font-size: .98rem; } .go { padding: 8px 11px; font-size: .8rem; } }
</style>
