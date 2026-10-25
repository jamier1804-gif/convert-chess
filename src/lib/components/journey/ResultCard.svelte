<script lang="ts">
  // The Endgame Rating Test result, shown over the homepage instead of a
  // dead-end results page, so the Elo dashboard and lesson cards are still
  // visible once it's closed. See $lib/journey/ratingResult.ts for the
  // shared calculations (also used by the rating-test page itself).
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { ratingLabel } from '$lib/journey/rating';
  import { MIN_SHOWN_GAIN, type RatingTestBreakdownItem } from '$lib/journey/ratingResult';

  export let rating: number | null;
  export let solved: number;
  export let total: number;
  export let gaps: string[] = [];
  /** Why the recommended technique was missed, if the test shows it. */
  export let gapNote: string | null = null;
  export let breakdown: RatingTestBreakdownItem[] = [];
  export let lessonLabel: string;
  export let lessonHref: string;
  /** Elo the recommended technique's Mastery Test would add (0 = don't say). */
  export let gain = 0;
  export let canRetry = false;
  export let correctionLabel: string | null = null;
  export let retrying = false;
  export let retryError = '';
  export let correctionOutcome: 'solved' | 'missed' | null = null;

  // "that Philidor Defence position", not "that The Philidor Defence position".
  $: correctionName = correctionLabel?.replace(/^The /, '') ?? null;

  // One short reason: the first sentence of the why-you-missed note, else
  // the biggest gaps.
  $: reasonShort = gapNote
    ? gapNote.split('. ')[0].replace(/\.?$/, '.')
    : gaps.length ? `Biggest ${gaps.length > 1 ? 'gaps' : 'gap'}: ${gaps.join(' and ')}.` : '';

  const dispatch = createEventDispatcher<{ close: void; lessonclick: void; retryclick: void }>();
  let sheet: HTMLDivElement;
  let returnFocus: HTMLElement | null = null;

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
  <h2 id="result-card-title" class="rating">{rating !== null ? `≈${ratingLabel(rating)}` : 'Result'}</h2>
  {#if correctionOutcome === 'solved' && gain >= MIN_SHOWN_GAIN && rating !== null}
    <!-- The number lands after a small win, when it reads as earned, not as marketing. -->
    <p class="climb">You found it.</p>
    <p class="result-line">Master {lessonLabel.replace(/^The /, 'the ')}: <span class="nowrap"><strong class="gain">+{gain}</strong> → ≈{ratingLabel(rating + gain)}</span></p>
    <a class="primary" href={lessonHref} on:click={() => dispatch('lessonclick')}>Raise my Elo&nbsp;→</a>
  {:else if correctionOutcome === 'solved'}
    <p class="climb">You found it.</p>
    <p class="result-line">{correctionName ? `That’s the ${correctionName} idea.` : 'That’s the idea.'} Keep going with your free next lesson.</p>
    <a class="primary" href={lessonHref} on:click={() => dispatch('lessonclick')}>Start {lessonLabel}&nbsp;→</a>
  {:else if correctionOutcome === 'missed'}
    <p class="climb">That one is worth revisiting.</p>
    <p class="result-line">Your free path starts with {lessonLabel}, taught move by move.</p>
    <a class="primary" href={lessonHref} on:click={() => dispatch('lessonclick')}>Start the free lesson&nbsp;→</a>
  {:else if canRetry}
    <p class="why">{solved} of {total} solved.{reasonShort ? ` ${reasonShort}` : ''}</p>
    <p class="climb">Can you fix {correctionName ? `that ${correctionName} position` : 'one you missed'}?</p>
    <button class="primary" type="button" disabled={retrying} on:click={() => dispatch('retryclick')}>
      {retrying ? 'Preparing position…' : 'Try it again — about 30 seconds →'}
    </button>
    {#if retryError}<p class="retry-error" role="alert">{retryError}</p>{/if}
  {:else}
    <p>{solved} of {total} solved</p>
    {#if reasonShort}<p class="result-line">{reasonShort}</p>{/if}
    <a class="primary" href={lessonHref} on:click={() => dispatch('lessonclick')}>Start my free {lessonLabel} lesson&nbsp;→</a>
  {/if}
  {#if breakdown.length}
    <details class="breakdown">
      <summary>See your results by technique</summary>
      <ul>
        {#each breakdown as item (item.name)}
          <li><span class="mark" class:ok={item.solved === item.total}>{item.solved === item.total ? '✓' : '✗'}</span>{item.name}<small>{item.tier} level{item.total > 1 ? ` · ${item.solved} of ${item.total}` : ''}</small></li>
        {/each}
      </ul>
    </details>
  {/if}
  <button type="button" class="dismiss" on:click={() => dispatch('close')}>{correctionOutcome ? 'Explore the site' : 'Not now — explore the site'}</button>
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
  h2 { margin: 0; font-size: clamp(1.6rem, 4.6vw, 2.1rem); letter-spacing: -.02em; line-height: 1.12; }
  h2.rating { font-size: clamp(2.2rem, 7vw, 2.9rem); font-weight: 950; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .result-line { font-size: .95rem; }
  .nowrap { white-space: nowrap; }
  .gain { color: #62db84; font-weight: 950; }
  .climb { margin: 0; color: #f5f3ee; font-size: 1.2rem; font-weight: 800; line-height: 1.35; }
  .why { margin: 0; color: #8f8b84; font-size: .86rem; line-height: 1.45; text-align: center; }
  .retry-error { color: #ffaaa2; font-size: .82rem; text-align: center; }
  .primary { box-sizing: border-box; display: block; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; background: #62db84; color: #07150a; font: inherit; font-weight: 900; text-align: center; text-decoration: none; box-shadow: 0 4px 0 #2b7a45; cursor: pointer; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .65; cursor: wait; transform: none; box-shadow: 0 4px 0 #2b7a45; }
  .primary:focus-visible, .dismiss:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .dismiss { align-self:center;padding:7px 10px;border:0;background:transparent;color:#8f8b84;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer }
  .dismiss:hover { color:#d1cdc5;text-decoration:underline;text-underline-offset:3px }
  .breakdown { margin-top: 2px; color: #8f8b84; font-size: .86rem; }
  .breakdown summary { cursor: pointer; text-align: center; font-weight: 700; list-style-position: inside; }
  .breakdown ul { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
  .breakdown li { display: flex; align-items: baseline; gap: 8px; color: #d1cdc5; }
  .breakdown li small { margin-left: auto; color: #8f8b84; white-space: nowrap; }
  .breakdown .mark { width: 1em; color: #ff8a8a; font-weight: 900; }
  .breakdown .mark.ok { color: #7fdc84; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes appear { from { opacity: 0; transform: translate(-50%, -46%); } }

  /* Phones: a bottom sheet over at most ~60% of the viewport, so the
     homepage underneath stays visible. */
  @media (max-width: 640px) {
    .sheet {
      left: 0; top: auto; bottom: 0; width: 100%; max-width: none; max-height: 60vh;
      border-radius: 20px 20px 0 0; border-bottom: 0; padding: 20px 18px 24px;
      transform: none; animation: slide-up .18s cubic-bezier(.2, .8, .2, 1);
    }
  }
  @keyframes slide-up { from { transform: translateY(100%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
</style>
