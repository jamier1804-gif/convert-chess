<script lang="ts">
  // The Endgame Rating Test result, shown over the homepage instead of a
  // dead-end results page, so the Elo dashboard and lesson cards are still
  // visible once it's closed. Deliberately few words: the number, the score,
  // one button. See $lib/journey/ratingResult.ts for the calculations.
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { ratingLabel } from '$lib/journey/rating';
  import type { PathStep } from '$lib/journey/ratingResult';

  export let rating: number | null;
  export let solved: number;
  export let total: number;
  export let lessonLabel: string;
  export let lessonHref: string;
  export let canRetry = false;
  export let retrying = false;
  export let retryError = '';
  export let correctionOutcome: 'solved' | 'missed' | null = null;
  /** Not signed in: lead with a free account while intent is highest. */
  export let guest = false;
  /** Their quickest route up: the techniques worth the most Elo, in order. */
  export let path: PathStep[] = [];
  export let premium = false;

  $: pathGain = path.reduce((sum, step) => sum + step.gain, 0);
  $: target = rating !== null && pathGain ? rating + pathGain : null;
  // The offer leads only when Premium is what stands between them and the path.
  $: offer = !premium && target !== null && path.some((step) => !step.free);
  $: offerHref = `/pricing?from=result_path${target !== null ? `&target=${target}` : ''}`;

  $: lessonName = lessonLabel.replace(/^The /, 'the ');
  const dispatch = createEventDispatcher<{ close: void; lessonclick: void; retryclick: void; saveclick: void; pathclick: { skillId: string; locked: boolean }; offerclick: void }>();
  let sheet: HTMLDivElement;
  let returnFocus: HTMLElement | null = null;

  function notNow() {
    dispatch('close');
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') dispatch('close');
  }

  onMount(() => {
    returnFocus = document.activeElement as HTMLElement | null;
    void tick().then(() => sheet?.focus());
    return () => returnFocus?.focus();
  });
</script>

<svelte:window on:keydown={onKeydown} />

<div class="scrim"></div>
<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="result-card-title" tabindex="-1" bind:this={sheet}>
  <span class="eyebrow">Your endgame Elo</span>
  <h2 id="result-card-title" class="rating">{rating !== null ? `= ${ratingLabel(rating)}` : 'Result'}</h2>
  {#if guest}
    <p class="line">{solved} of {total} solved</p>
    <p>Keep this Elo on every device, then scan your own Lichess or Chess.com games. Free account, no card.</p>
    <button class="primary" type="button" on:click={() => dispatch('saveclick')}>Save my Elo &amp; scan my games&nbsp;→</button>
    {#if canRetry && !correctionOutcome}
      <button class="secondary" type="button" disabled={retrying} on:click={() => dispatch('retryclick')}>
        {retrying ? 'Setting it up…' : 'Win back the one I lost first →'}
      </button>
    {:else}
      <a class="secondary" href={lessonHref} on:click={() => dispatch('lessonclick')}>Try {lessonName} first&nbsp;→</a>
    {/if}
    <button type="button" class="dismiss" on:click={notNow}>Not now</button>
  {:else}
    {#if correctionOutcome === 'solved'}
      <p class="line">You fixed it.</p>
    {:else if correctionOutcome === 'missed'}
      <p class="line">Not quite. Here’s how it works.</p>
    {:else}
      <p class="line">{solved} of {total} solved</p>
    {/if}
    {#if target !== null}
      <div class="path">
        <span class="path-title">Your path to {ratingLabel(target)}</span>
        {#each path as step (step.skillId)}
          {@const locked = !premium && !step.free}
          <a class="step" href={locked ? offerHref : step.href} on:click={() => dispatch('pathclick', { skillId: step.skillId, locked })}>
            <span class="step-name">{step.name}</span>
            {#if locked}<span class="tag">Premium</span>{/if}
            <span class="gain">▲ +{step.gain}</span>
          </a>
        {/each}
      </div>
    {/if}
    {#if offer}
      <a class="primary" href={offerHref} on:click={() => dispatch('offerclick')}>Unlock my path · 7 days free&nbsp;→</a>
    {/if}
    {#if canRetry && !correctionOutcome}
      <button class={offer ? 'secondary' : 'primary'} type="button" disabled={retrying} on:click={() => dispatch('retryclick')}>
        {retrying ? 'Setting it up…' : 'Win back the one you lost →'}
      </button>
      {#if retryError}<p class="retry-error" role="alert">{retryError}</p>{/if}
    {:else}
      <a class={offer ? 'secondary' : 'primary'} href={lessonHref} on:click={() => dispatch('lessonclick')}>Learn {lessonName}&nbsp;→</a>
    {/if}
    <button type="button" class="dismiss" on:click={notNow}>Not now</button>
  {/if}
</div>

<style>
  .scrim { position: fixed; inset: 0; z-index: 70; background: rgba(5, 5, 4, .72); animation: fade .15s ease; }
  .sheet {
    position: fixed; z-index: 71; left: 50%; top: 50%; display: flex; flex-direction: column; gap: 12px;
    box-sizing: border-box; width: min(92vw, 420px); max-height: 80vh; overflow-y: auto;
    padding: 26px; border: 1px solid rgba(98, 219, 132, .4); border-radius: 20px; background: #1c1b17; color: #eeeae3; box-shadow: 0 24px 70px rgba(0, 0, 0, .65), 0 0 0 1px rgba(0, 0, 0, .4);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    outline: none;
    transform: translate(-50%, -50%); animation: appear .16s cubic-bezier(.2, .8, .2, 1);
  }
  .eyebrow { display: inline-flex; align-items: center; gap: 6px; color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h2.rating { margin: 0; line-height: 1; font-size: clamp(2.2rem, 7vw, 2.9rem); font-weight: 950; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .line { color: #d1cdc5; font-size: 1.05rem; font-weight: 700; }
  .retry-error { color: #ffaaa2; font-size: .82rem; text-align: center; }
  .primary { box-sizing: border-box; display: block; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; background: #62db84; color: #07150a; font: inherit; font-weight: 900; text-align: center; text-decoration: none; box-shadow: 0 4px 0 #2b7a45; cursor: pointer; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .65; cursor: wait; transform: none; box-shadow: 0 4px 0 #2b7a45; }
  .secondary { box-sizing: border-box; display: block; width: 100%; border: 1px solid #3a3832; border-radius: 12px; padding: 12px 16px; background: transparent; color: #eeeae3; font: inherit; font-weight: 800; text-align: center; text-decoration: none; cursor: pointer; }
  .secondary:hover { border-color: #62db84; }
  .secondary:disabled { opacity: .65; cursor: wait; }
  .path { display: flex; flex-direction: column; gap: 6px; }
  .path-title { color: #8f8b84; font-size: .72rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .step { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid #34322e; border-radius: 10px; background: #23221d; color: #eeeae3; text-decoration: none; }
  .step:hover { border-color: #62db84; }
  .step-name { flex: 1; min-width: 0; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tag { padding: 2px 7px; border-radius: 999px; background: rgba(245, 196, 81, .14); color: #f5c451; font-size: .68rem; font-weight: 900; }
  .gain { color: #62db84; font-weight: 900; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .primary:focus-visible, .secondary:focus-visible, .step:focus-visible, .dismiss:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .dismiss { align-self:center;padding:7px 10px;border:0;background:transparent;color:#8f8b84;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer }
  .dismiss:hover { color:#d1cdc5;text-decoration:underline;text-underline-offset:3px }
  @keyframes fade { from { opacity: 0; } }
  @keyframes appear { from { opacity: 0; transform: translate(-50%, -46%); } }

  /* Phones: a bottom sheet, tall enough for the path without scrolling. */
  @media (max-width: 640px) {
    .sheet {
      left: 0; top: auto; bottom: 0; width: 100%; max-width: none; max-height: 85vh;
      border-radius: 20px 20px 0 0; border-bottom: 0; padding: 20px 18px 24px;
      transform: none; animation: slide-up .18s cubic-bezier(.2, .8, .2, 1);
    }
  }
  @keyframes slide-up { from { transform: translateY(100%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
</style>
