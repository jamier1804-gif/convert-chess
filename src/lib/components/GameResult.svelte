<script lang="ts">
  // Reusable end-of-run / end-of-round screen — the bookend to <GameIntro>.
  // Full-page overlay so it drops into any mode with no layout changes.
  //
  // The SHAPE is fixed for every mode: accent icon, headline outcome, optional
  // "new best" pill (homepage-card convention), a grid of "how you did" stats,
  // an optional `extra` slot (per-round table, leaderboard, drill review), then
  // a button row — primary action, optional mode-specific actions, and the
  // "Back to arcade" link. Only the CONTENT differs between modes.
  import { createEventDispatcher, onMount } from 'svelte';
  import type { GameDef } from '$lib/data/skills';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { FREE_RUNS_COPY } from '$lib/limits';
  import RunInsight from '$lib/components/RunInsight.svelte';
  import LadderVerdictCard from '$lib/components/arcade/LadderVerdictCard.svelte';
  import type { LadderVerdict } from '$lib/arcade/ladder';

  export let game: GameDef;
  /** A ladder run's outcome: the level cleared, or how close it came. */
  export let ladder: LadderVerdict | null = null;
  /** Headline outcome, e.g. "8 of 10 mated", "Game over", "Draw held". */
  export let title: string;
  /** One-line context under the headline. */
  export let subtitle: string | null = null;
  export let newBest = false;
  export let newBestLabel = 'New personal best';
  /** "How you did" — content varies per mode, layout does not. */
  export let stats: { label: string; value: string; sub?: string }[] = [];
  export let primaryLabel = 'Play again';
  /** Set true while the parent's primary handler is awaiting something (the
      quota/session check on replay) — shows a spinner instead of leaving the
      button looking frozen/unresponsive for the ~1-2s round trip. */
  export let primaryLoading = false;
  /** Hide the shared guest prompt when a mode provides a more relevant,
      contextual account invitation in its own result content. */
  export let showGuestNudge = true;
  export let backHref = '/practice';
  export let backLabel = 'Back to training area';
  export let insightTitle: string | null = null;
  export let insightBody = '';
  export let offerBody = '';
  export let insightCategory: string | null = null;
  export let insightAttempts = 0;
  export let evidenceSufficient = false;
  /** How many times this run's player retried mid-position (e.g. Convert
      It's "retry from slip"). A guest who's done this a few times is
      visibly hooked but stuck — worth a save-progress nudge even if
      they've already dismissed the general first-run one. */
  export let retryCount = 0;
  /** Which browser-local key gates the first-run save box: a mode can pass
      its own so it asks once per mode instead of once ever (see Convert It,
      which asks on its own first completed run regardless of other modes). */
  export let firstRunStorageKey = 'cc_first_run_save_prompt_shown_v1';
  /** Also fire the newer save_progress_prompt_* events alongside the
      existing save_progress_offer_* ones — Convert It's soft prompt reuses
      this same box rather than showing a second ask on the same screen. */
  export let firstRunPromptEvents = false;
  let showFirstRunSave = false;
  let showRetrySave = false;
  const dispatch = createEventDispatcher();
  const RETRY_NUDGE_THRESHOLD = 2;
  // Anyone not signed in. Not $isGuest: that only means they once closed a
  // sign-in box, so most visitors (who never opened one) were never asked.
  $: signedOut = !$authLoading && $currentUser === null;

  onMount(() => {
    try {
      if (signedOut && !localStorage.getItem(firstRunStorageKey)) {
        showFirstRunSave = true;
        localStorage.setItem(firstRunStorageKey, '1');
        track('save_progress_offer_viewed', { source: 'first_completed_run', mode: game.key });
        if (firstRunPromptEvents) track('save_progress_prompt_shown', { mode: game.key });
      } else if (signedOut && retryCount >= RETRY_NUDGE_THRESHOLD && !localStorage.getItem('cc_retry_save_prompt_shown_v1')) {
        showRetrySave = true;
        localStorage.setItem('cc_retry_save_prompt_shown_v1', '1');
        track('save_progress_offer_viewed', { source: 'high_engagement_retry', mode: game.key, retry_count: retryCount });
      }
    } catch { /* storage unavailable */ }
  });

  function saveFirstRun() {
    track('save_progress_offer_clicked', { source: 'first_completed_run', mode: game.key });
    if (firstRunPromptEvents) track('save_progress_prompt_clicked', { mode: game.key });
    showSignInModal('first-completed-run');
  }

  function dismissFirstRun() {
    showFirstRunSave = false;
    track('save_progress_offer_dismissed', { source: 'first_completed_run', mode: game.key });
    if (firstRunPromptEvents) track('save_progress_prompt_dismissed', { mode: game.key });
  }

  function saveRetryRun() {
    track('save_progress_offer_clicked', { source: 'high_engagement_retry', mode: game.key, retry_count: retryCount });
    // Reuses 'first-completed-run''s modal copy ("Save your progress" /
    // "keep this run") — it already fits this moment with no changes needed.
    showSignInModal('first-completed-run');
  }

  function dismissRetrySave() {
    showRetrySave = false;
    track('save_progress_offer_dismissed', { source: 'high_engagement_retry', mode: game.key, retry_count: retryCount });
  }
</script>

<div class="result" style="--accent: {game.accent}">
  <div class="result-card">
    <div class="result-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {@html game.icon}
      </svg>
    </div>

    <h1 class="result-title">{title}</h1>
    {#if subtitle}<p class="result-sub">{subtitle}</p>{/if}
    {#if newBest}
      <span class="result-badge">
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><polygon points="8,1 9.9,5.8 15,5.8 10.9,8.9 12.5,13.9 8,10.8 3.5,13.9 5.1,8.9 1,5.8 6.1,5.8" /></svg>
        {newBestLabel}
      </span>
    {/if}

    {#if ladder}<LadderVerdictCard verdict={ladder} />{/if}

    {#if signedOut && showGuestNudge && !(firstRunPromptEvents && showFirstRunSave)}
      <div class="result-guest-nudge">
        <span>This browser keeps your local result.</span>
        <button type="button" on:click={() => showSignInModal()}>Sign up to sync it and join the leaderboard →</button>
      </div>
    {/if}

    {#if stats.length}
      <div class="result-stats">
        {#each stats as s}
          <div class="result-stat">
            <span class="rs-label">{s.label}</span>
            <span class="rs-value">{s.value}</span>
            {#if s.sub}<span class="rs-sub">{s.sub}</span>{/if}
          </div>
        {/each}
      </div>
    {/if}

    {#if showFirstRunSave}
      <div class="save-run">
        <strong>Save this run and keep your progress.</strong>
        <p>Create a free account to keep your score and history, continue on any device, and get {FREE_RUNS_COPY}.</p>
        <div><button class="save-primary" type="button" on:click={saveFirstRun}>Save my progress free</button><button class="save-later" type="button" on:click={dismissFirstRun}>Not now</button></div>
      </div>
    {:else if showRetrySave}
      <div class="save-run">
        <strong>Save your progress — it's free.</strong>
        <p>You've kept at this one. Create a free account and nothing you've worked out here gets lost.</p>
        <div><button class="save-primary" type="button" on:click={saveRetryRun}>Save my progress free</button><button class="save-later" type="button" on:click={dismissRetrySave}>Not now</button></div>
      </div>
    {/if}

    {#if insightTitle}
      <RunInsight mode={game.key} {insightTitle} {insightBody} {offerBody} category={insightCategory} attempts={insightAttempts} {evidenceSufficient} />
    {/if}

    {#if $$slots.extra}
      <div class="result-extra"><slot name="extra" /></div>
    {/if}

    <div class="result-actions">
      <button class="result-primary" disabled={primaryLoading} on:click={() => dispatch('primary')}>
        {primaryLoading ? 'Starting…' : `${primaryLabel} →`}
      </button>
      {#if $$slots.actions}<slot name="actions" />{/if}
      <a class="result-back" href={backHref}>{backLabel}</a>
    </div>

    <!-- Secondary detail (e.g. a per-drill review list) that shouldn't push
         the actions below the fold on a phone. -->
    {#if $$slots.after}
      <div class="result-after"><slot name="after" /></div>
    {/if}
  </div>
</div>

<style>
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
  .result-after { width: 100%; margin-top: 16px; }
  .result-icon {
    width: 68px; height: 68px; border-radius: 18px; margin-bottom: 14px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  }
  .result-icon svg { width: 34px; height: 34px; }

  .result-title { font-size: 1.8rem; font-weight: 900; color: #fff; letter-spacing: -0.5px; margin: 0 0 6px; }
  .result-sub { font-size: 0.95rem; color: #b4b4bd; margin: 0 0 4px; line-height: 1.5; max-width: 380px; }

  /* Same pill convention as the homepage mode cards. */
  .result-badge {
    display: inline-flex; align-items: center; gap: 6px; margin-top: 12px;
    font-size: 0.66rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
    padding: 5px 11px; border-radius: 999px;
    color: color-mix(in srgb, var(--accent) 62%, #fff);
    background: color-mix(in srgb, var(--accent) 15%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 32%, transparent);
  }
  .result-badge svg { width: 11px; height: 11px; }
  .save-run{width:100%;box-sizing:border-box;margin-top:15px;padding:15px;text-align:left;border:1px solid #315a39;border-radius:12px;background:#111a12}.save-run strong{color:#f2f0ec}.save-run p{margin:6px 0 12px;color:#aaa69e;font-size:.82rem;line-height:1.45}.save-run div{display:flex;gap:9px}.save-run button{box-sizing:border-box;min-height:44px;border:0;border-radius:9px;padding:9px 12px;font:inherit;font-size:.78rem;font-weight:850;cursor:pointer}.save-primary{background:#62db84;color:#07140a}.save-later{background:transparent;color:#99958d}

  .result-guest-nudge {
    width: 100%; margin-top: 12px; padding: 10px 12px;
    display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    background: color-mix(in srgb, var(--accent) 8%, #171613);
    border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
    border-radius: 12px;
    font-size: 0.78rem;
  }
  .result-guest-nudge span { color: #b4b1a8; }
  .result-guest-nudge button {
    flex-shrink: 0; border: none; background: none; cursor: pointer;
    font-family: inherit; font-size: 0.78rem; font-weight: 800;
    color: color-mix(in srgb, var(--accent) 70%, #fff);
    padding: 0; text-decoration: underline; text-underline-offset: 2px;
  }
  .result-guest-nudge button:hover { color: var(--accent); }

  .result-stats {
    width: 100%; margin-top: 22px;
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;
  }
  .result-stat {
    display: flex; flex-direction: column; align-items: center; gap: 3px;
    padding: 14px 10px; border-radius: 14px;
    background: color-mix(in srgb, var(--accent) 7%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent);
  }
  .rs-label { font-size: 0.6rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #888; }
  .rs-value { font-size: 1.7rem; font-weight: 900; color: #fff; line-height: 1.1; }
  .rs-sub { font-size: 0.66rem; color: #7d7a73; }

  .result-extra { width: 100%; margin-top: 18px; }

  .result-actions { width: 100%; margin-top: 22px; display: flex; flex-direction: column; gap: 10px; }
  .result-primary {
    width: 100%; padding: 15px; border: none; border-radius: 14px; cursor: pointer;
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
    .result-icon svg { width: 24px; height: 24px; }
    .result-title { font-size: 1.4rem; margin-bottom: 4px; }
    .result-sub { font-size: 0.86rem; line-height: 1.42; }
    .result-badge { margin-top: 8px; }
    .result-stats { grid-template-columns: 1fr 1fr; margin-top: 14px; gap: 8px; }
    .result-stat { padding: 10px 8px; border-radius: 12px; }
    .rs-value { font-size: 1.4rem; }
    .result-extra { margin-top: 12px; }
    .result-actions { margin-top: 14px; gap: 8px; }
    .result-primary { min-height: 48px; padding: 12px; font-size: 1rem; }
    .result-actions :global(.result-secondary) { min-height: 44px; padding: 11px 14px; }
  }
</style>
