<script lang="ts">
  // The Endgame Rating Test result, shown over the homepage instead of a
  // dead-end results page, so the Elo dashboard and lesson cards are still
  // visible once it's closed. Deliberately few words: the number, how you
  // compare, the rounds to review, and one button into the daily puzzles that
  // train the weak spots. See $lib/journey/ratingResult.ts for the calculations.
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { lockBodyScroll } from '$lib/scrollLock';
  import { ratingLabel } from '$lib/journey/rating';
  import { resultCardBlob, resultShareUrl, shareResultText } from '$lib/journey/resultShare';
  import type { RatingTestRow } from '$lib/journey/ratingResult';
  import { challengeVerdict } from '$lib/journey/challenge';
  import { percentileBeaten, versusAverage, type CommunityStats } from '$lib/journey/community';

  export let rating: number | null;
  export let solved: number;
  export let total: number;
  export let gaps: string[] = [];
  export let results: RatingTestRow[] = [];
  export let error = '';
  /** Not signed in: lead with a free account while intent is highest. */
  export let guest = false;
  /** How everyone else did, for the "beats X% of players" line. */
  export let community: CommunityStats | null = null;
  /** A friend's rating from a challenge link, if this player came from one. */
  export let challenge: number | null = null;
  $: duel = rating !== null && challenge ? challengeVerdict(rating, challenge) : null;
  $: versus = rating !== null && community ? versusAverage(rating, community) : null;
  $: beaten = rating !== null && community ? percentileBeaten(rating, community) : null;
  const dispatch = createEventDispatcher<{ close: void; dailyclick: void; saveclick: void; share: void; reviewclick: { index: number } }>();
  let sheet: HTMLDivElement;
  let returnFocus: HTMLElement | null = null;
  let shareBusy = false;
  let shareMessage = '';

  async function makeCard(): Promise<{ blob: Blob; file: File } | null> {
    if (rating === null) return null;
    const blob = await resultCardBlob({ rating, solved, total });
    return { blob, file: new File([blob], `convertchess-endgame-elo-${rating}.png`, { type: 'image/png' }) };
  }

  async function shareCard(): Promise<void> {
    if (shareBusy || rating === null) return;
    shareBusy = true;
    shareMessage = '';
    try {
      const card = await makeCard();
      if (!card) return;
      const data: ShareData = {
        title: 'My ConvertChess endgame Elo',
        text: shareResultText({ rating, solved, total, percentile: beaten }),
        url: resultShareUrl(rating),
        files: [card.file],
      };
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: data.files }))) {
        await navigator.share(data);
        shareMessage = 'Result shared.';
        dispatch('share');
      } else if (navigator.share) {
        await navigator.share({ title: data.title, text: data.text, url: data.url });
        shareMessage = 'Result shared.';
        dispatch('share');
      } else {
        await navigator.clipboard.writeText(`${data.text} ${data.url}`);
        shareMessage = 'Share text and link copied.';
        dispatch('share');
      }
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) shareMessage = 'Sharing did not work. Please try again.';
    } finally {
      shareBusy = false;
    }
  }

  function notNow() {
    dispatch('close');
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') dispatch('close');
  }

  onMount(() => {
    returnFocus = document.activeElement as HTMLElement | null;
    void tick().then(() => sheet?.focus({ preventScroll: true }));
    const unlock = lockBodyScroll();
    return () => { unlock(); returnFocus?.focus({ preventScroll: true }); };
  });
</script>

<svelte:window on:keydown={onKeydown} />

<div class="scrim"></div>
<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="result-card-title" tabindex="-1" bind:this={sheet}>
  <span class="eyebrow">Your endgame Elo</span>
  <div class="rating-row">
    <h2 id="result-card-title" class="rating">{rating !== null ? ratingLabel(rating) : 'Result'}</h2>
    <span class="solved">{solved} of {total} solved</span>
  </div>
  <!-- One comparison, not two: a friend's score if they came from a challenge, otherwise the crowd. -->
  {#if duel && challenge}
    <p class="duel" class:won={duel.beaten}>
      {#if duel.beaten}<strong>You beat your friend’s {challenge}</strong> by {duel.diff}.
      {:else if duel.tied}<strong>Dead level with your friend’s {challenge}.</strong> Retest to break the tie.
      {:else}<strong>Your friend’s {challenge} leads by {duel.diff}.</strong> Train your weak spots and retest to take it.{/if}
    </p>
  {:else if versus && beaten !== null && community}
    <p class="versus" class:beats={versus.beats}>
      <strong>Better than {beaten}% of players.</strong>
      {#if versus.beats}Average is {community.average}.{:else if versus.diff === 0}Right on the average of {community.average}.{:else}Average is {community.average}. Can you beat it?{/if}
    </p>
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if results.length}
    <details class="results">
      <summary><span>Your {results.length} results</span><small>{solved} right · {total - solved} wrong</small></summary>
      <ol>
        {#each results as result, index (`${result.skillId}-${index}`)}
          <li class:passed={result.passed}>
            <button type="button" on:click={() => dispatch('reviewclick', { index })} aria-label={`Review round ${index + 1}: ${result.name}`}>
              <span class="result-mark" aria-hidden="true">{result.passed ? '✓' : '×'}</span>
              <span class="result-name"><b>Round {index + 1}</b>{result.name}</span>
              <small>{result.tier} level</small>
              <span class="review-arrow" aria-hidden="true">›</span>
            </button>
          </li>
        {/each}
      </ol>
      <p class="review-hint">Choose a round to replay your moves and see the annotated best line.</p>
    </details>
  {/if}

  <a class="primary" href="/daily?from=result" on:click={() => dispatch('dailyclick')}>Train my weak spots&nbsp;→</a>
  <p class="drill-note">
    {#if gaps.length}Three puzzles a day, starting with {gaps.join(' and ')}.{:else}Three puzzles a day from your weakest endgames.{/if}
  </p>
  {#if guest}
    <button class="secondary" type="button" on:click={() => dispatch('saveclick')}>Create free account · save my Elo</button>
  {/if}
  <div class="footer-row">
    {#if rating !== null}<button type="button" class="dismiss" on:click={shareCard} disabled={shareBusy}>{shareBusy ? 'Making card…' : 'Share result'}</button>{/if}
    <button type="button" class="dismiss" on:click={notNow}>Not now</button>
  </div>
  <p class="share-status" aria-live="polite">{shareMessage}</p>
</div>

<style>
  .scrim { position: fixed; inset: 0; z-index: 70; background: rgba(5, 5, 4, .72); animation: fade .15s ease; }
  .sheet {
    position: fixed; z-index: 71; left: 50%; top: 50%; display: flex; flex-direction: column; gap: 12px;
    box-sizing: border-box; width: min(92vw, 420px); max-height: 90vh; max-height: 90dvh; overflow-y: auto; overscroll-behavior: contain;
    padding: 26px; border: 1px solid rgba(98, 219, 132, .4); border-radius: 20px; background: #1c1b17; color: #eeeae3; box-shadow: 0 24px 70px rgba(0, 0, 0, .65), 0 0 0 1px rgba(0, 0, 0, .4);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    outline: none;
    transform: translate(-50%, -50%); animation: appear .16s cubic-bezier(.2, .8, .2, 1);
  }
  .sheet > * { flex-shrink: 0; }
  .rating-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .solved { color: #b7b2a9; font-size: .86rem; font-weight: 700; }
  .footer-row { display: flex; justify-content: center; gap: 18px; }
  .eyebrow { display: inline-flex; align-items: center; gap: 6px; color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h2.rating { margin: 0; line-height: 1; font-size: clamp(2.2rem, 7vw, 2.9rem); font-weight: 950; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .error{color:#ff9b9b;font-size:.8rem}
  .duel { padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(245, 197, 66, .4); background: rgba(245, 197, 66, .08); color: #c9c5bd; font-size: .86rem; line-height: 1.45; }
  .duel strong { color: #f5c542; }
  .duel.won { border-color: rgba(98, 219, 132, .5); background: rgba(98, 219, 132, .08); }
  .duel.won strong { color: #62db84; }
  .versus { padding: 10px 12px; border-radius: 10px; background: #23221d; color: #c9c5bd; font-size: .86rem; line-height: 1.45; }
  .versus strong { color: #eeeae3; }
  .versus.beats strong { color: #62db84; }
  .drill-note { margin-top: -4px; color: #a9a49b; font-size: .78rem; text-align: center; }
  .share-status { min-height: 0; margin-top: -8px; color: #8f8b84; font-size: .72rem; text-align: center; }
  .results { border: 1px solid #34322e; border-radius: 10px; background: #23221d; overflow: hidden; }
  .results summary { display: flex; align-items: center; gap: 8px; padding: 12px; cursor: pointer; list-style: none; }
  .results summary::-webkit-details-marker { display: none; }
  .results summary::after { content: '⌄'; color: #8f8b84; font-weight: 900; transition: transform .15s ease; }
  .results[open] summary::after { transform: rotate(180deg); }
  .results summary span { flex: 1; color: #eeeae3; font-weight: 900; }
  .results summary small { color: #8f8b84; font-size: .72rem; white-space: nowrap; }
  .results ol { display: flex; flex-direction: column; gap: 0; margin: 0; padding: 0 12px 8px; list-style: none; }
  .results li { border-top: 1px solid #34322e; color: #d1cdc5; }
  .results li button { display:flex;align-items:center;gap:8px;width:100%;min-height:42px;padding:5px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer }
  .results li button:hover .result-name,.results li button:focus-visible .result-name{color:#fff}.results li button:focus-visible{outline:2px solid #f5f3ee;outline-offset:-2px;border-radius:5px}
  .result-mark { width: 18px; color: #ff8a8a; font-size: 1.1rem; font-weight: 950; text-align: center; }
  .results li.passed .result-mark { color: #7fdc84; }
  .result-name { display:flex;flex:1;min-width:0;flex-direction:column;font-size:.82rem;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap }
  .result-name b{color:#77736c;font-size:.62rem;letter-spacing:.06em;text-transform:uppercase}
  .results li small { color: #77736c; font-size: .68rem; white-space: nowrap; }
  .review-arrow{color:#77736c;font-size:1.2rem}.review-hint{margin:0;padding:2px 12px 11px;color:#8f8b84;font-size:.7rem;line-height:1.4}
  .primary { box-sizing: border-box; display: block; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; background: #62db84; color: #07150a; font: inherit; font-weight: 900; text-align: center; text-decoration: none; box-shadow: 0 4px 0 #2b7a45; cursor: pointer; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .65; cursor: wait; transform: none; box-shadow: 0 4px 0 #2b7a45; }
  .secondary { box-sizing: border-box; display: block; width: 100%; border: 1px solid #3a3832; border-radius: 12px; padding: 12px 16px; background: transparent; color: #eeeae3; font: inherit; font-weight: 800; text-align: center; text-decoration: none; cursor: pointer; }
  .secondary:hover { border-color: #62db84; }
  .secondary:disabled { opacity: .65; cursor: wait; }
  .primary:focus-visible, .secondary:focus-visible, .dismiss:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .dismiss { align-self:center;padding:7px 10px;border:0;background:transparent;color:#8f8b84;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer }
  .dismiss:hover { color:#d1cdc5;text-decoration:underline;text-underline-offset:3px }
  @keyframes fade { from { opacity: 0; } }
  @keyframes appear { from { opacity: 0; transform: translate(-50%, -46%); } }

  /* Phones: a bottom sheet, tall enough for the path without scrolling. */
  @media (max-width: 640px) {
    .sheet {
      left: 0; top: auto; bottom: 0; width: 100%; max-width: none; max-height: 90vh; max-height: 90dvh;
      border-radius: 20px 20px 0 0; border-bottom: 0; padding: 20px 18px 24px;
      transform: none; animation: slide-up .18s cubic-bezier(.2, .8, .2, 1);
    }
  }
  @keyframes slide-up { from { transform: translateY(100%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
</style>
