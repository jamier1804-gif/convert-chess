<script lang="ts">
  import { LEADERBOARD_ENABLED } from '$lib/features';
  import ArcadeIcon from '$lib/components/ArcadeIcon.svelte';
  // Reusable end-of-run screen — the bookend to <GameIntro>, a full-page
  // overlay that drops into any mode. Deliberately bare: the outcome, the
  // rating it moved (or how close it came), one button on, and
  // the round-by-round detail folded away. Guests get one quiet save link.
  import { onMount } from 'svelte';
  import type { GameDef } from '$lib/data/skills';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { sobFunnelStep } from '$lib/sobFunnel';
  import RatingVerdictCard from '$lib/components/arcade/RatingVerdictCard.svelte';
  import type { LadderVerdict } from '$lib/arcade/ladder';
  import { coachTone } from '$lib/stores/progress';
  import EmojiText from '$lib/components/EmojiText.svelte';

  export let game: GameDef;
  /** A rated run's outcome: how it went and what it did to the mode's rating. */
  export let ladder: LadderVerdict | null = null;
  /** Headline outcome, e.g. "8 of 10 mated", "Game over", "Draw held". */
  export let title: string;
  /** One-line context under the headline (runs off the ladder only). */
  export let subtitle: string | null = null;
  /** Summary for the folded-away round-by-round detail (the `extra` and `after` slots). */
  export let detailLabel = 'Round by round';
  export let detailAsButton = false;
  export let showSaveLink = true;
  let reactionIndex = 0;
  $: reactions = ladder?.cleared
    ? ['Bro came prepared. 🔥', 'Rating going the right way. 🔥', 'Clean finish. ✅']
    : ladder && ladder.correct === 0
      ? ['Warm-up complete. Run it back. 💀', 'The comeback starts here. 🎯', 'Next run is personal. 💀']
      : ['Nice work. The next run is waiting. 🔥', 'The board has been warned. 👀', 'Bro is getting there. 🎯'];
  // Anyone not signed in. Not $isGuest: that only means they once closed a
  // sign-in box, so most visitors (who never opened one) were never asked.
  $: signedOut = !$authLoading && $currentUser === null;
  onMount(() => {
    reactionIndex = Math.floor(Math.random() * 3);
  });

  function save() {
    track('save_progress_offer_clicked', { source: 'result_link', mode: game.key });
    if (game.key === 'safe-or-blunder') sobFunnelStep('save_clicked');
    showSignInModal(ladder?.cleared ? 'level-cleared' : 'first-completed-run');
  }
</script>

<div class="result" style="--accent: {game.accent}">
  <div class="arcade-backdrop" aria-hidden="true" inert></div>
  <div class="result-shade" aria-hidden="true"></div>
  <div class="result-card cc-pop">
    <span class="result-kicker">✦ &nbsp; {ladder?.rating && ladder.rating.change > 0 ? 'RATING UP' : 'RUN COMPLETE'}</span>
    <div class="result-icon">
      <ArcadeIcon game={game.key} />
    </div>

    <h1 class="result-title" class:visually-hidden={!!ladder && !ladder.cleared}>{title}</h1>
    {#if ladder}<RatingVerdictCard verdict={ladder} />{:else if subtitle}<p class="result-sub">{subtitle}</p>{/if}
    {#if $coachTone === 'funny'}<p class="result-reaction"><EmojiText text={reactions[reactionIndex]} /></p>{/if}
    <!-- A mode's one thing worth saying up front (e.g. the check-up's offer); the rest folds away below. -->
    {#if $$slots.note}<div class="result-note"><slot name="note" /></div>{/if}

    <div class="result-actions">
      <slot name="primary"><a class="result-primary" href="/">View courses →</a></slot>
      {#if $$slots.actions}<slot name="actions" />{/if}
      {#if signedOut && showSaveLink}<button type="button" class="result-back result-save" on:click={save}>Create a free account to save progress</button>{/if}
    </div>

    {#if LEADERBOARD_ENABLED && $$slots.leaderboard}<div class="result-leaderboard"><slot name="leaderboard" /></div>{/if}

    {#if $$slots.extra || $$slots.after}
      <details class="result-detail" class:as-button={detailAsButton}>
        <summary>{detailLabel}</summary>
        {#if $$slots.extra}<div class="result-extra"><slot name="extra" /></div>{/if}
        {#if $$slots.after}<div class="result-after"><slot name="after" /></div>{/if}
      </details>
    {/if}
  </div>
</div>

<style>
  .visually-hidden { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
  .result-leaderboard { width:100%; margin-top:18px; text-align:left; }
  .result {
    position: fixed; inset: 0; z-index: 500;
    display: flex; align-items: center; justify-content: center;
    padding: 24px; overflow-y: auto;
    background: #16241c;
    font-family: 'Nunito Variable', sans-serif;
  }
  .arcade-backdrop { position: fixed; inset: 0; overflow: hidden; background: #16241c; pointer-events: none; }
  .result-shade { position: fixed; inset: 0; background: rgba(19, 31, 25, .68); pointer-events: none; }
  .result-card {
    position: relative;
    width: 100%; max-width: 460px; margin: auto;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    background: linear-gradient(145deg, #1f3326, #1c2d22);
    border: 1px solid color-mix(in srgb, var(--accent) 28%, #2a4233);
    border-radius: 22px; padding: 34px 30px 26px;
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.6);
  }
  .result-after { width: 100%; margin-top: 12px; }
  .result-icon {
    width: 68px; height: 68px; border-radius: 18px; margin-bottom: 14px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  }
  .result-icon :global(svg) { width: 34px; height: 34px; }

  .result-title { font-size: 1.8rem; font-weight: 900; color: #fff; letter-spacing: -0.5px; margin: 0 0 6px; }
  .result-sub { font-size: 0.95rem; color: #b4b4bd; margin: 0 0 4px; line-height: 1.5; max-width: 380px; }
  .result-reaction { margin: 12px 0 0; color: #e1ddd5; font-size: .9rem; font-weight: 700; line-height: 1.4; }

  /* Same pill convention as the homepage mode cards. */



  .result-extra { width: 100%; margin-top: 12px; }
  .result-note { width: 100%; margin-top: 14px; }
  .result-save { font: inherit; font-size: .9rem; font-weight: 800; cursor: pointer; }
  .result-save:hover { color: #d1cdc5; }
  .result-detail { width: 100%; margin-top: 16px; border-top: 1px solid #243a2c; padding-top: 12px; text-align: left; }
  .result-detail summary { color: #9f9b93; font-size: .85rem; font-weight: 800; text-align: center; cursor: pointer; }
  .result-detail summary:hover { color: #d1cdc5; }
  .result-detail.as-button { margin-top: 10px; border: 0; padding: 0; }
  .result-detail.as-button summary { display: block; box-sizing: border-box; width: 100%; min-height: 44px; padding: 11px 15px; border: 1px solid #2a4233; border-radius: 13px; background: #294132; color: #d9d6cf; font-size: .9rem; line-height: 20px; }
  .result-detail.as-button summary::-webkit-details-marker { display: none; }
  .result-detail.as-button summary:hover { background: #243a2c; color: #fff; }

  .result-actions { width: 100%; margin-top: 22px; display: flex; flex-direction: column; gap: 10px; }
  .result-primary {
    display: block; box-sizing: border-box; width: 100%; padding: 15px; border: none; border-radius: 14px; cursor: pointer; text-align: center; text-decoration: none; font-family: inherit;
    background: var(--accent); color: #16241c; font-size: 1.05rem; font-weight: 900; letter-spacing: -0.2px;
    box-shadow: 0 8px 26px color-mix(in srgb, var(--accent) 35%, transparent);
    transition: filter 0.15s, transform 0.15s;
  }
  .result-primary:hover { filter: brightness(1.08); transform: translateY(-2px); }
  .result-primary:disabled { opacity: 0.6; cursor: wait; transform: none; }
  .result-back {
    display: flex; align-items: center; justify-content: center;
    width: 100%; box-sizing: border-box; min-height: 44px; padding: 11px 15px;
    border-radius: 13px; background: #294132; border: 1px solid #2a4233;
    color: #d9d6cf; font-size: 0.9rem; font-weight: 800; text-decoration: none;
    transition: background 0.15s, color 0.15s;
  }
  .result-back:hover { background: #243a2c; color: #fff; }

  /* Slotted mode-specific actions (e.g. "Next round", "Review drills") keep the
     parent's scope, so expose a shared look they can opt into with this class. */
  .result-actions :global(.result-secondary) {
    display: block; width: 100%; box-sizing: border-box;
    padding: 13px 15px; border-radius: 13px; cursor: pointer;
    background: #294132; color: #d9d6cf; border: 1px solid #2a4233;
    font-family: inherit; font-size: 0.9rem; font-weight: 800; text-align: center; text-decoration: none;
  }
  .result-actions :global(.result-secondary:hover) { background: #243a2c; }

  /* Phones: same proportions as the mode intros — the result stays the
     biggest thing, with stats and actions grouped tightly under it. */
  @media (max-width: 480px) {
    .result { padding: 12px; }
    .result-card { padding: 18px 16px 14px; border-radius: 18px; }
    .result-icon { width: 44px; height: 44px; border-radius: 12px; margin-bottom: 8px; }
    .result-icon :global(svg) { width: 24px; height: 24px; }
    .result-title { font-size: 1.4rem; margin-bottom: 4px; }
    .result-sub { font-size: 0.86rem; line-height: 1.42; }
    .result-extra { margin-top: 12px; }
    .result-actions { margin-top: 14px; gap: 8px; }
    .result-primary { min-height: 48px; padding: 12px; font-size: 1rem; }
    .result-actions :global(.result-secondary) { min-height: 44px; padding: 11px 14px; }
  }

  /* Same card, icon, kicker and buttons as the mode's start screen. */
  .result { background: radial-gradient(900px 500px at 50% 0%, #294331, #101915 70%); }
  .arcade-backdrop, .result-shade { display: none; }
  .result-card { max-width: 520px; border: 1px solid #42614a; background: #1a2c21; box-shadow: 0 8px 0 #0d1a11, 0 24px 70px #0008; }
  .result-kicker { margin-bottom: 17px; color: #a9d5a2; font-size: .66rem; font-weight: 900; letter-spacing: .14em; }
  .result-icon { width: 82px; height: 82px; border-radius: 24px; box-shadow: 0 5px 0 color-mix(in srgb, var(--accent) 35%, #162b1c); }
  .result-title { letter-spacing: -.04em; }
  .result-sub { color: #c5d4c3; }
  .result-primary { box-shadow: 0 5px 0 color-mix(in srgb, var(--accent) 45%, #24442a); }
  .result-primary:hover { transform: none; }
  .result-primary:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 2px 0 color-mix(in srgb, var(--accent) 45%, #24442a); }
  .result-back, .result-actions :global(.result-secondary) { background: transparent; border: 2px solid #49644e; color: #d0e2cf; }
  .result-back:hover, .result-actions :global(.result-secondary:hover) { background: #243a2c; color: #fff; }
  .result-detail { border-top-color: #395541; }
  @media (max-width: 480px) { .result-kicker { margin-bottom: 8px; } .result-icon { width: 44px; height: 44px; border-radius: 12px; } }
</style>
