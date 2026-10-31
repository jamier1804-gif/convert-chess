<script lang="ts">
  // The Endgame Rating Test result, shown over the homepage instead of a
  // dead-end results page, so the Elo dashboard and lesson cards are still
  // visible once it's closed. Deliberately few words: the number, how you
  // compare, the rounds to review, and one button back into their courses.
  // See $lib/journey/ratingResult.ts for the calculations.
  import { createEventDispatcher, onMount, tick } from 'svelte';
  import { lockBodyScroll } from '$lib/scrollLock';
  import { ratingLabel } from '$lib/journey/rating';
  import { resultCardBlob, resultShareUrl, shareResultText } from '$lib/journey/resultShare';
  import { convertItHref, strongestSolved, type RatingTestRow } from '$lib/journey/ratingResult';
  import { challengeVerdict } from '$lib/journey/challenge';
  import { percentileBeaten, versusAverage, type CommunityStats } from '$lib/journey/community';
  import { track } from '$lib/analytics';

  export let rating: number | null;
  export let solved: number;
  export let total: number;
  export let results: RatingTestRow[] = [];
  export let error = '';
  /** Not signed in: included on the events below, no sign-up ask on the card itself. */
  export let guest = false;
  /** How everyone else did, for the "beats X% of players" line. */
  export let community: CommunityStats | null = null;
  /** A friend's rating from a challenge link, if this player came from one. */
  export let challenge: number | null = null;
  /** The lesson this result recommends, and its skill's name. */
  export let lessonHref: string | null = null;
  export let lessonName: string | null = null;
  /**
   * 'convert-it' when everything was solved and no free lesson fits: the one
   * main button becomes Convert It and the text link below is hidden.
   */
  export let mainAction: 'lesson' | 'convert-it' = 'lesson';
  /** Signed in on the free plan: offer the trial under the main button. */
  export let offerTrial = false;
  // "The Ladder Mate" reads as "the Ladder Mate" mid-sentence.
  $: lessonTitle = lessonName?.replace(/^the\s+/i, '') ?? 'basic checkmates';
  $: duel = rating !== null && challenge ? challengeVerdict(rating, challenge) : null;
  $: versus = rating !== null && community ? versusAverage(rating, community) : null;
  $: beaten = rating !== null && community ? percentileBeaten(rating, community) : null;
  // One positive line, never a discouraging comparison: the hardest technique
  // solved, omitted if nothing was.
  $: strength = strongestSolved(results);
  const dispatch = createEventDispatcher<{ close: void; share: void; reviewclick: { index: number } }>();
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

  function convertItClick() {
    track('result_convert_it_clicked', { rating, guest });
  }

  // track() sends only the event name, so a property alone would be lost: a
  // separate event marks that this Convert It click came from the main button.
  function convertItMainClick() {
    track('result_convert_it_clicked', { rating, guest, source: 'main_button' });
    track('result_convert_it_main_clicked', { rating, guest });
  }

  function lessonClick() {
    track('result_lesson_clicked', { rating, guest });
    track('result_first_lesson_clicked', { rating, guest });
  }

  function trialClick() {
    track('result_trial_clicked', { rating });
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
  <div class="result-hero">
    <span class="result-glow" aria-hidden="true"></span>
    <span class="eyebrow"><span class="eyebrow-mark" aria-hidden="true">♟</span>{rating !== null && rating < 1000 ? 'Your starting Elo' : 'Your endgame Elo'}</span>
    <div class="rating-row">
      <h2 id="result-card-title" class="rating">{rating !== null ? ratingLabel(rating) : 'Result'}</h2>
      <span class="solved"><strong>{solved}</strong>/{total} solved</span>
    </div>
  </div>
  <!-- One comparison, not two: a friend's score if they came from a challenge,
       otherwise the crowd -- and only when it's good news. -->
  {#if duel && challenge}
    <p class="duel" class:won={duel.beaten}>
      {#if duel.beaten}<strong>You beat your friend’s {challenge}</strong> by {duel.diff}.
      {:else if duel.tied}<strong>Dead level with your friend’s {challenge}.</strong> Retest to break the tie.
      {:else}<strong>Your friend’s {challenge} leads by {duel.diff}.</strong> Train your weak spots and retest to take it.{/if}
    </p>
  {:else if versus?.beats && beaten !== null && community}
    <p class="versus beats"><strong>Better than {beaten}% of players.</strong> Average is {community.average}.</p>
  {/if}
  <!-- One positive frame, never a weakness callout. -->
  {#if strength}<p class="strength">Strength: <strong>{strength.name}</strong></p>{/if}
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

  <!-- The existing "learn next" line, right above the one button. -->
  {#if mainAction === 'convert-it'}
    <p class="next-line challenge-kicker">Ready for a challenge?</p>
    <a class="primary" href={convertItHref(rating)} on:click={convertItMainClick}>Try Convert&nbsp;It&nbsp;→</a>
  {:else}
    {#if lessonHref}<p class="next-line">Learn next: <strong>{lessonTitle}</strong></p>{/if}
    {#if lessonHref}
      <a class="primary" href={lessonHref} on:click={lessonClick}>Start your first lesson&nbsp;→</a>
    {/if}
    <a class="secondary-link" href={convertItHref(rating)} on:click={convertItClick}>Want a challenge? Try Convert It</a>
  {/if}
  {#if offerTrial}
    <!-- Signed-in free players were never shown the offer: nobody reaches a
         limit on a first visit, so it goes where they're most engaged. -->
    <a class="trial" href="/pricing?from=result_card" on:click={trialClick}>Try Premium free for 7 days</a>
    <p class="trial-note">Every lesson at your level, unlimited Elo tests and games. Then £29/year, cancel any time.</p>
  {/if}
  <div class="footer-row">
    {#if rating !== null}<button type="button" class="dismiss" on:click={shareCard} disabled={shareBusy}>{shareBusy ? 'Making card…' : 'Share result'}</button>{/if}
    <button type="button" class="dismiss" on:click={notNow}>View my courses</button>
  </div>
  <p class="share-status" aria-live="polite">{shareMessage}</p>
</div>

<style>
  .scrim { position: fixed; inset: 0; z-index: 70; background: rgba(5, 5, 4, .78); backdrop-filter: blur(7px) saturate(.8); animation: fade .22s ease; }
  .sheet {
    position: fixed; z-index: 71; left: 50%; top: 50%; display: flex; flex-direction: column; gap: 12px;
    box-sizing: border-box; width: min(92vw, 420px); max-height: 90vh; max-height: 90dvh; overflow-y: auto; overscroll-behavior: contain;
    padding: 26px; border: 1px solid rgba(98, 219, 132, .38); border-radius: 22px; background: linear-gradient(155deg,#1d1e1a 0%,#171814 70%); color: #eeeae3; box-shadow: 0 30px 90px rgba(0, 0, 0, .72), 0 0 0 1px rgba(0, 0, 0, .45),0 0 50px rgba(68,204,68,.07);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    outline: none;
    transform: translate(-50%, -50%); animation: appear .34s cubic-bezier(.16, 1, .3, 1);
  }
  .sheet > * { flex-shrink: 0; }
  .result-hero{position:relative;display:flex;flex-direction:column;gap:6px;margin:-26px -26px 2px;padding:25px 26px 21px;overflow:hidden;border-bottom:1px solid rgba(98,219,132,.13);background:radial-gradient(80% 120% at 15% 0%,rgba(98,219,132,.15),transparent 70%)}
  .result-glow{position:absolute;top:-70px;right:-40px;width:180px;height:180px;border-radius:50%;background:rgba(98,219,132,.11);filter:blur(35px);pointer-events:none}
  .rating-row { position:relative;display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .solved { margin-bottom:4px;padding:5px 9px;border:1px solid rgba(255,255,255,.07);border-radius:999px;background:rgba(8,12,8,.34);color: #9f9b93; font-size: .75rem; font-weight: 750; }
  .solved strong{color:#e8e5de;font-weight:900}
  .footer-row { display: flex; justify-content: center; gap: 18px; }
  .eyebrow { position:relative;display: inline-flex; align-items: center; gap: 7px; color: #78e195; font-size: .68rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .eyebrow-mark{font-size:.88rem;filter:drop-shadow(0 0 7px rgba(98,219,132,.65))}
  h2.rating { margin: 0; line-height: .95; font-size: clamp(2.7rem, 9vw, 3.6rem); font-weight: 950; letter-spacing: -.055em; font-variant-numeric: tabular-nums; text-shadow:0 2px 0 rgba(255,255,255,.06);}
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .error{color:#ff9b9b;font-size:.8rem}
  .duel { padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(245, 197, 66, .4); background: rgba(245, 197, 66, .08); color: #c9c5bd; font-size: .86rem; line-height: 1.45; }
  .duel strong { color: #f5c542; }
  .duel.won { border-color: rgba(98, 219, 132, .5); background: rgba(98, 219, 132, .08); }
  .duel.won strong { color: #62db84; }
  .versus { padding: 10px 12px; border-radius: 10px; background: #23221d; color: #c9c5bd; font-size: .86rem; line-height: 1.45; }
  .versus strong { color: #eeeae3; }
  .versus.beats strong { color: #62db84; }
  .strength { padding: 10px 12px; border-radius: 10px; background: rgba(98,219,132,.08); color: #c9c5bd; font-size: .86rem; line-height: 1.45; }
  .strength strong { color: #62db84; }
  .next-line { color: #9f9b93; font-size: .82rem; }
  .next-line strong { color: #eeeae3; }
  .challenge-kicker { text-align: center; }
  .share-status { min-height: 0; margin-top: -8px; color: #8f8b84; font-size: .72rem; text-align: center; }
  .results { border: 1px solid #343630; border-radius: 12px; background: rgba(35,34,29,.82); overflow: hidden; transition:border-color .18s,background .18s;}
  .results:hover{border-color:#464a41;background:#25251f}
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
  .primary { position:relative;box-sizing: border-box; display: block; width: 100%; overflow:hidden;border: 0; border-radius: 12px; padding: 14px 16px; background: linear-gradient(180deg,#72e293,#55c879); color: #07150a; font: inherit; font-weight: 900; text-align: center; text-decoration: none; box-shadow: 0 4px 0 #2b7a45,0 12px 26px rgba(68,204,68,.13); cursor: pointer;transition:transform .15s,box-shadow .15s,filter .15s; }
  .primary::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 20%,rgba(255,255,255,.3) 45%,transparent 70%);transform:translateX(-130%);transition:transform .55s ease}.primary:hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:0 5px 0 #2b7a45,0 16px 30px rgba(68,204,68,.18)}.primary:hover::after{transform:translateX(130%)}
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .65; cursor: wait; transform: none; box-shadow: 0 4px 0 #2b7a45; }
  .secondary-link { box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 100%; min-height: 44px; border: 0; background: transparent; color: #9f9b93; font: inherit; font-size: .85rem; font-weight: 750; text-align: center; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .secondary-link:hover { color: #d1cdc5; }
  .trial { box-sizing: border-box; display: block; width: 100%; border: 1px solid #3a3832; border-radius: 12px; padding: 12px 16px; color: #eeeae3; font-weight: 800; text-align: center; text-decoration: none; }
  .trial:hover { border-color: #62db84; }
  .trial-note { margin-top: -6px; color: #8f8b84; font-size: .74rem; line-height: 1.4; text-align: center; }
  .primary:focus-visible, .secondary-link:focus-visible, .trial:focus-visible, .dismiss:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .dismiss { align-self:center;padding:7px 10px;border:0;background:transparent;color:#8f8b84;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer }
  .dismiss:hover { color:#d1cdc5;text-decoration:underline;text-underline-offset:3px }
  @keyframes fade { from { opacity: 0; } }
  @keyframes appear { from { opacity: 0; transform: translate(-50%, -44%) scale(.965); } }

  /* Phones: a bottom sheet, tall enough for the path without scrolling. */
  @media (max-width: 640px) {
    .sheet {
      left: 0; top: auto; bottom: 0; width: 100%; max-width: none; max-height: 90vh; max-height: 90dvh;
      border-radius: 20px 20px 0 0; border-bottom: 0; padding: 20px 18px 24px;
      transform: none; animation: slide-up .18s cubic-bezier(.2, .8, .2, 1);
    }
    .result-hero{margin:-20px -18px 2px;padding:21px 18px 18px}
  }
  @keyframes slide-up { from { transform: translateY(100%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; }.primary,.primary::after,.results{transition:none}.primary:hover{transform:none}.primary:hover::after{transform:translateX(-130%)} }
</style>
