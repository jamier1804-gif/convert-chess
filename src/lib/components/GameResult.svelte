<script lang="ts">
  import ArcadeIcon from '$lib/components/ArcadeIcon.svelte';
  // Reusable end-of-run screen — the bookend to <GameIntro>, a full-page
  // overlay that drops into any mode. Deliberately bare: the outcome, the
  // ladder level it cleared (or how close it came), one button on, and
  // the round-by-round detail folded away. Guests get one quiet save link.
  import { createEventDispatcher, onMount } from 'svelte';
  import { promptSignup } from '$lib/signupPrompt';
  import type { GameDef } from '$lib/data/skills';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { track } from '$lib/analytics';
  import LadderVerdictCard from '$lib/components/arcade/LadderVerdictCard.svelte';
  import { ladderHref, ladderLabel, requiresPremium, type LadderVerdict } from '$lib/arcade/ladder';
  import { coachTone } from '$lib/stores/progress';
  import EmojiText from '$lib/components/EmojiText.svelte';

  export let game: GameDef;
  /** A ladder run's outcome: the level cleared, or how close it came. */
  export let ladder: LadderVerdict | null = null;
  /** Headline outcome, e.g. "8 of 10 mated", "Game over", "Draw held". */
  export let title: string;
  /** One-line context under the headline (runs off the ladder only). */
  export let subtitle: string | null = null;
  export let primaryLabel = 'Play again';
  /** Set true while the parent's primary handler is awaiting something (the
      quota/session check on replay) — shows a spinner instead of leaving the
      button looking frozen/unresponsive for the ~1-2s round trip. */
  export let primaryLoading = false;
  /** Summary for the folded-away round-by-round detail (the `extra` and `after` slots). */
  export let detailLabel = 'Round by round';
  export let detailAsButton = false;
  export let showSaveLink = true;
  export let backHref = '/practice';
  export let backLabel = 'Back to Arcade';
  const dispatch = createEventDispatcher();
  let reactionIndex = 0;
  $: reactions = ladder?.cleared
    ? ['Bro came prepared. 🔥', 'That level just got cooked. 🔥', 'Endgame understood the assignment. ✅']
    : ladder && ladder.correct === 0
      ? ['Warm-up complete. Run it back. 💀', 'The comeback starts here. 🎯', 'Next run is personal. 💀']
      : ['Nice work. The next run is waiting. 🔥', 'The endgame has been warned. 👀', 'Bro is getting there. 🎯'];
  // Anyone not signed in. Not $isGuest: that only means they once closed a
  // sign-in box, so most visitors (who never opened one) were never asked.
  $: signedOut = !$authLoading && $currentUser === null;
  // Cleared: the button goes on up the ladder (or to Premium, past the free levels).
  $: next = ladder?.cleared ? ladder.next : null;
  $: nextLocked = !!next && requiresPremium(next) && !$isPremium;

  // A cleared level is always worth saving; any other run asks when the pacing allows.
  onMount(() => {
    reactionIndex = Math.floor(Math.random() * 3);
    if (ladder?.cleared) promptSignup('level-cleared', 'level_cleared', { urgent: true, delayMs: 1600 });
    else promptSignup('first-completed-run', 'arcade_run', { delayMs: 1600 });
  });

  function unlock() {
    track('ladder_premium_clicked', { mode: game.key, level: next, from: 'result' });
    showFeaturePaywall('arcade_ladder');
  }

  function save() {
    track('save_progress_offer_clicked', { source: 'result_link', mode: game.key });
    showSignInModal('first-completed-run');
  }
</script>

<div class="result" style="--accent: {game.accent}">
  <div class="result-card">
    <div class="result-icon">
      <ArcadeIcon game={game.key} />
    </div>

    <h1 class="result-title" class:visually-hidden={!!ladder && !ladder.cleared}>{title}</h1>
    {#if ladder}<LadderVerdictCard verdict={ladder} />{:else if subtitle}<p class="result-sub">{subtitle}</p>{/if}
    {#if $coachTone === 'funny'}<p class="result-reaction"><EmojiText text={reactions[reactionIndex]} /></p>{/if}
    <!-- A mode's one thing worth saying up front (e.g. the check-up's offer); the rest folds away below. -->
    {#if $$slots.note}<div class="result-note"><slot name="note" /></div>{/if}

    <div class="result-actions">
      {#if next && nextLocked}
        <button class="result-primary" on:click={unlock}>Unlock level {ladderLabel(next)} →</button>
      {:else if next}
        <a class="result-primary" href={ladderHref(ladder!.mode, next)} data-sveltekit-reload>Play level {ladderLabel(next)} →</a>
      {:else}
        <button class="result-primary" disabled={primaryLoading} on:click={() => dispatch('primary')}>
          {primaryLoading ? 'Starting…' : `${ladder && !ladder.cleared ? 'Try again' : primaryLabel} →`}
        </button>
      {/if}
      {#if $$slots.actions}<slot name="actions" />{/if}
      <a class="result-back" href={backHref}>{backLabel}</a>
    </div>
    {#if signedOut && showSaveLink}<button type="button" class="result-save" on:click={save}>Save your progress with a free account</button>{/if}

    {#if $$slots.leaderboard}<div class="result-leaderboard"><slot name="leaderboard" /></div>{/if}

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
    background: radial-gradient(1200px 600px at 50% -10%, color-mix(in srgb, var(--accent) 12%, #0a0a09), #0a0a09 60%);
    font-family: 'Inter', sans-serif;
  }
  .result-card {
    width: 100%; max-width: 460px; margin: auto;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    background: linear-gradient(145deg, #17160f, #121110);
    border: 1px solid color-mix(in srgb, var(--accent) 28%, #232220);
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
  .result-save { margin-top: 12px; padding: 6px 10px; border: 0; background: transparent; color: #9f9b93; font: inherit; font-size: .82rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .result-save:hover { color: #d1cdc5; }
  .result-detail { width: 100%; margin-top: 16px; border-top: 1px solid #2a2823; padding-top: 12px; text-align: left; }
  .result-detail summary { color: #9f9b93; font-size: .85rem; font-weight: 800; text-align: center; cursor: pointer; }
  .result-detail summary:hover { color: #d1cdc5; }
  .result-detail.as-button { margin-top: 10px; border: 0; padding: 0; }
  .result-detail.as-button summary { display: block; box-sizing: border-box; width: 100%; min-height: 44px; padding: 11px 15px; border: 1px solid #34312b; border-radius: 13px; background: #232019; color: #d9d6cf; font-size: .9rem; line-height: 20px; }
  .result-detail.as-button summary::-webkit-details-marker { display: none; }
  .result-detail.as-button summary:hover { background: #2b2822; color: #fff; }

  .result-actions { width: 100%; margin-top: 22px; display: flex; flex-direction: column; gap: 10px; }
  .result-primary {
    display: block; box-sizing: border-box; width: 100%; padding: 15px; border: none; border-radius: 14px; cursor: pointer; text-align: center; text-decoration: none; font-family: inherit;
    background: var(--accent); color: #0a0a09; font-size: 1.05rem; font-weight: 900; letter-spacing: -0.2px;
    box-shadow: 0 8px 26px color-mix(in srgb, var(--accent) 35%, transparent);
    transition: filter 0.15s, transform 0.15s;
  }
  .result-primary:hover { filter: brightness(1.08); transform: translateY(-2px); }
  .result-primary:disabled { opacity: 0.6; cursor: wait; transform: none; }
  .result-back {
    display: flex; align-items: center; justify-content: center;
    width: 100%; box-sizing: border-box; min-height: 44px; padding: 11px 15px;
    border-radius: 13px; background: #232019; border: 1px solid #34312b;
    color: #d9d6cf; font-size: 0.9rem; font-weight: 800; text-decoration: none;
    transition: background 0.15s, color 0.15s;
  }
  .result-back:hover { background: #2b2822; color: #fff; }

  /* Slotted mode-specific actions (e.g. "Next round", "Review drills") keep the
     parent's scope, so expose a shared look they can opt into with this class. */
  .result-actions :global(.result-secondary) {
    display: block; width: 100%; box-sizing: border-box;
    padding: 13px 15px; border-radius: 13px; cursor: pointer;
    background: #232019; color: #d9d6cf; border: 1px solid #34312b;
    font-family: inherit; font-size: 0.9rem; font-weight: 800; text-align: center; text-decoration: none;
  }
  .result-actions :global(.result-secondary:hover) { background: #2b2822; }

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
</style>
