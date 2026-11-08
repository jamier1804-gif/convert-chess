<script lang="ts">
  // The Endgame Rating Test: ten positions that adapt to you, mixed across
  // every course, graded on the server. Its result is your measured endgame
  // Elo and feeds the journey's running estimate.
  import { onMount, tick } from 'svelte';
  import { goto, preloadData } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { unlockAudio } from '$lib/sound';
  import { popScore } from '$lib/juice';
  import { track } from '$lib/analytics';
  import { track as trackGa } from '$lib/analytics/gtag';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { recordActivity } from '$lib/journey/activity';
  import { fetchServerJourney, type ServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile, updateJourneyProfile } from '$lib/journey/profileStore';
  import { combinedTestRating, estimateEndgameElo, type EndgameEstimate } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { RATING_TEST_SIZE, ratingLabel, ratingPrior } from '$lib/journey/rating';
  import { strongestSolved, summarizeRatingTest } from '$lib/journey/ratingResult';
  import { skillById } from '$lib/levels';
  import { LESSON_EXAMPLE_TOTAL } from '$lib/lessonCounts';
  import { GAMES } from '$lib/data/skills';
  import type { ExamPositionResult } from '$lib/exam';
  import { DEFAULT_RATED_SUBJECT, isRatedSubject, isSubjectId, type SubjectId } from '$lib/redesign/subjects';
  import { page } from '$app/stores';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'intro' | 'starting' | 'playing' | 'summary' | 'unavailable';
  // The subject being measured: ?subject=, if it is one that has a test.
  $: asked = $page.url.searchParams.get('subject');
  $: subject = (isSubjectId(asked) && isRatedSubject(asked) ? asked : DEFAULT_RATED_SUBJECT) as SubjectId;
  let phase: Phase = 'loading';
  let estimate: EndgameEstimate | null = null;
  let startRating = 900;
  let server: ServerJourney | null = null;
  let ratingValue: number | null = null;
  let startedAt: string | null = null;
  let fromOnboarding = false;
  let sessionId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  /** Your endgame Elo after this test: the average of your recent tests. */
  let rating: number | null = null;
  /** This test's own result. */
  let testRating: number | null = null;
  let error = '';
  let heading: HTMLHeadingElement;

  async function show(next: Phase) {
    phase = next;
    await tick();
    // preventScroll: the focus is for screen readers, not to reposition the
    // page — on the intro specifically, letting the browser's default
    // scroll-into-view run pushed the Start button further down, behind the
    // (height-reserving) cookie banner, on short mobile viewports.
    heading?.focus({ preventScroll: true });
  }

  // Quitting a test drops it: coming back starts from the intro. Unfinished
  // tests never count towards the rating. (Older builds saved the test here
  // to resume it; clear that.)
  const staleResumeKey = 'cc-rating-test-session';

  async function prepare() {
    const [journey, profile] = await Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser)]);
    server = journey;
    ratingValue = profile.ratingValue;
    estimate = estimateEndgameElo({ evidence: journey.evidence, exams: journey.exams, tests: journey.tests, ratingValue });
    startRating = estimate?.elo ?? ratingPrior(profile.ratingValue).mean;
    void show('intro');
  }

  async function start() {
    unlockAudio();
    error = '';
    phase = 'starting';
    const response = await authedFetch('/api/journey/rating', {
      // The server works out where the test starts; it doesn't take a start rating from here.
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subject }),
    }).catch(() => null);
    if (!response?.ok) {
      if (response?.status === 403) {
        const body = await response.clone().json().catch(() => null);
        if (body?.error === 'account_required') {
          setAuthReturnPath('/rating-test');
          track('rating_retest_gate_shown', {});
          showSignInModal('rating-retest');
          void show('intro');
          return;
        }
      }
      // A 429 also opens the upgrade sheet (via authedFetch).
      error = response?.status === 429
        ? `You’ve used today’s free rating test. Premium can retest any time; or come back tomorrow.`
        : 'The rating test couldn’t start just now. Please try again in a minute.';
      void show('intro');
      return;
    }
    const body = await response.json() as { sessionId: string; positions: SessionPosition[]; startedAt?: string; startRating?: number };
    sessionId = body.sessionId;
    if (typeof body.startRating === 'number') startRating = body.startRating; // where the server started it
    startedAt = body.startedAt ?? new Date().toISOString();
    positions = body.positions;
    results = positions.map(() => null);
    rating = null;
    track('rating_test_started', { start: startRating, from: fromOnboarding ? 'onboarding' : 'direct' });
    countStep('rating_test_started');
    phase = 'playing';
  }

  async function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[]; rating: number | null }>) {
    results = event.detail.results;
    testRating = event.detail.rating;
    // What you're rated is the average of your recent tests, not just this one.
    const combined = testRating !== null
      ? combinedTestRating([...(server?.tests ?? []), { at: new Date().toISOString(), rating: testRating }])
      : null;
    rating = combined?.rating ?? testRating;
    if (rating !== null) recordEstimate(rating, new Date(), subject);
    // The result card celebrates when it opens.
    if (rating !== null) popScore(`${ratingLabel(rating)} Elo`, { big: true, color: '#f5c542', ttl: 1400 });
    track('rating_test_finished', { rating, testRating, solved: results.filter((r) => r?.passed).length });
    countStep('rating_test_finished');
    if (sessionId) void recordActivity({ kind: 'session', sessionId });
    // Land on the homepage with the result overlaid, so there's something to
    // explore right behind it. Fall back to the on-page summary if that
    // navigation fails for any reason.
    if (sessionId) {
      try {
        trackGa('rating_test_complete', {
          rating: rating ?? undefined,
          solved: results.filter((r) => r?.passed).length,
          transport_type: 'beacon',
        });
        await goto(`/?result=${encodeURIComponent(sessionId)}`);
        return;
      } catch { /* fall through to the summary below */ }
    }
    void show('summary');
  }

  // Shared with the homepage's result card (see $lib/journey/ratingResult.ts)
  // so the two screens can never disagree.
  $: summary = summarizeRatingTest({ positions, results, rating });
  $: recommendedTier = summary.recommendedTier;
  // Tiers are named for the top of their band, so an 800 result's first
  // course is "1000": say it's the goal rather than show two numbers that clash.
  $: lessonLevel = recommendedSkill ? skillById(recommendedSkill.id)?.level ?? recommendedTier : recommendedTier;
  $: lessonTag = !lessonLevel ? '' : rating !== null && rating < lessonLevel.id ? `Gets you to ${lessonLevel.label} Elo` : `${lessonLevel.label} Elo course`;
  $: recommendedSkill = summary.recommendedSkill;
  $: recommendedHref = summary.recommendedHref;
  $: gaps = summary.gaps;
  $: breakdown = summary.breakdown;
  $: strength = strongestSolved(summary.rows);
  // What else is here, counted from the content so it never goes stale.
  const LESSON_COUNT = LESSON_EXAMPLE_TOTAL;
  const GAME_COUNT = GAMES.length;

  async function startJourney() {
    if (recommendedTier) {
      try {
        await updateJourneyProfile({ startLevel: recommendedTier.id, focusLevel: recommendedTier.id }, !!$currentUser);
      } catch { /* still navigate */ }
    }
    setAuthReturnPath(null);
    track('rating_test_journey_clicked', {
      rating,
      tier: recommendedTier?.id ?? null,
      skill: recommendedSkill?.id ?? null,
      from: fromOnboarding ? 'onboarding' : 'direct',
    });
    await goto(recommendedHref);
  }

  let prepared = false;
  onMount(() => {
    try { localStorage.removeItem(staleResumeKey); } catch { /* optional */ }
    countStepOnce('rating_test_viewed');
    fromOnboarding = new URLSearchParams(location.search).get('from') === 'onboarding';
    return authLoading.subscribe((loading) => {
      if (loading || prepared) return;
      prepared = true;
      void prepare();
    });
  });
</script>

<svelte:head>
  <title>Find your endgame level — ConvertChess</title>
  <meta name="description" content="How strong are your endgames? Ten quick rounds that adapt to you. Find your endgame level in about 3 minutes, free." />
</svelte:head>

<div class="page">
  {#if phase === 'summary' || phase === 'unavailable'}
    <!-- Offer the choice around the test, never over the board or timer, and
         not on the intro: on phones it pushed the first screen an ad
         visitor sees below a cookie notice. -->
  {/if}
  <Navbar showStreakAndProfile={true} mobileTitle="Rating Test" mobileBackHref="/" />

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      bind:positions
      bind:results
      total={RATING_TEST_SIZE}
      title="Rating test"
      ratingTest
      themeMode="after"
      on:graded={(event) => { if (event.detail.score?.complete && sessionId) void preloadData(`/?result=${encodeURIComponent(sessionId)}`).catch(() => {}); }}
      on:done={onDone}
      on:unavailable={() => show('unavailable')}
    />
  {:else}
    <main class="wrap">
      <section class="card cc-pop">
        {#if phase === 'loading'}
          <div class="loading-intro" role="status" aria-label="Preparing the rating test">
            <span class="eyebrow"><Icon name="bolt" size={14} tone="inherit" glow={false} />Find your endgame level</span>
            <div class="skeleton title-skeleton"></div>
            <div class="skeleton copy-skeleton"></div>
            <div class="skeleton copy-skeleton short"></div>
            <div class="loading-status"><span class="spinner" aria-hidden="true"></span>Preparing your starting position…</div>
          </div>
        {:else if phase === 'intro' || phase === 'starting'}
          <div class="test-intro-header"><div><span class="eyebrow"><Icon name="bolt" size={14} tone="inherit" glow={false} /> FIND YOUR LEVEL</span><h1 bind:this={heading} tabindex="-1">How strong is your chess?</h1><p class="intro-copy">Play a few positions and find out where to focus your practice.</p></div><div class="test-intro-board" aria-hidden="true"><MiniBoard fen="8/8/8/5k2/8/3P4/3K4/8 w - - 0 1" size={112} /></div></div>
          <div class="test-details"><span><b>{RATING_TEST_SIZE}</b> adaptive rounds</span><span><b>~3 min</b> to complete</span><span><b>Free</b> · no sign-up</span></div>
          <p class="test-explainer">You'll get puzzles, safe-or-blunder calls and short play-outs tailored to your answers. The test starts with endgame positions; more subjects are coming.</p>
          {#if error}<p class="error" role="alert">{error}</p>{/if}
          <button class="primary" on:click={start} disabled={phase === 'starting'}>{phase === 'starting' ? 'Dealing the first position…' : 'Start the test →'}</button>
        {:else if phase === 'unavailable'}
          <h1 bind:this={heading} tabindex="-1">The test stopped working</h1>
          <p>We couldn’t reach the server. Your answers so far are saved; try again in a minute and you’ll pick up where you left off.</p>
          <button class="primary" on:click={() => location.reload()}>Try again</button>
          <a class="secondary link" href="/">Back to the journey</a>
        {:else if phase === 'summary'}
          <span class="eyebrow"><Icon name="bolt" size={14} tone="inherit" glow={false} />{rating !== null && rating < 1000 ? 'Your starting Elo' : 'Your level'}</span>
          <h1 bind:this={heading} tabindex="-1" class="rating">{rating !== null ? ratingLabel(rating) : 'Test complete'}</h1>
          <p>{summary.solved} of {summary.total} solved</p>
          {#if strength}<p class="result-line strength">Strength: <strong>{strength.name}</strong></p>{/if}
          {#if gaps.length}
            <p class="result-line"><strong>Your biggest {gaps.length > 1 ? 'gaps' : 'gap'}:</strong> {gaps.join(' and ')}.</p>
          {/if}
          {#if recommendedSkill && recommendedTier}
            <div class="next-lesson">
              <span>Your first lesson</span>
              <strong>{recommendedSkill.name}</strong>
              <small>{lessonTag} · chosen from your test</small>
            </div>
          {/if}
          <p class="result-line"><strong>Your free path includes:</strong> a personalised starting lesson, saved Elo and progress across devices. ConvertChess also has {LESSON_COUNT} interactive lessons, Mastery Tests and {GAME_COUNT} arcade games.</p>
          {#if summary.recommendedAction === 'convert-it'}
            <p class="challenge-kicker">Ready for a challenge?</p>
            <button class="primary" on:click={startJourney}>Try Convert&nbsp;It&nbsp;→</button>
          {:else if $currentUser}
            <button class="primary" on:click={startJourney}>Start {recommendedSkill?.name ?? 'my journey'} →</button>
          {:else}
            <!-- Value before the ask: guests go straight into their free
                 lesson; saving the Elo is offered when the lesson ends. -->
            <button class="primary" on:click={startJourney}>Start my free lesson&nbsp;→</button>
            <p class="save-note">Free, no sign-up. You can save your Elo after the lesson.</p>
          {/if}
          <!-- Where the number came from, for anyone who wants it; closed by
               default so the screen stays one number and one button. -->
          <details class="breakdown">
            <summary>See your results by technique</summary>
            <ul>
              {#each breakdown as item (item.name)}
                <li><span class="mark" class:ok={item.solved === item.total}>{item.solved === item.total ? '✓' : '✗'}</span>{item.name}<small>{item.tier} level{item.total > 1 ? ` · ${item.solved} of ${item.total}` : ''}</small></li>
              {/each}
            </ul>
            <p class="how">Each position is one technique at a known Elo level. Solve it and the next one is harder, miss it and it’s easier; your Elo is where you level off.</p>
          </details>
        {/if}
      </section>
    </main>
  {/if}
</div>

<style>
  .page { min-height: 100vh; background: #16241c; color: #eeeae3; font-family: 'Nunito Variable', sans-serif; }
  .wrap { display: grid; place-items: start center; padding: 52px 16px 72px; }
  .intro-copy { color:#b7b2a9; font-size:.96rem; line-height:1.6; }
  .card { display: flex; flex-direction: column; gap: 14px; width: min(100%, 600px); padding: 30px; border: 1px solid #263e2f; border-radius: 20px; background: #1e3124; box-sizing: border-box; box-shadow:0 18px 50px rgba(0,0,0,.28); }
  .eyebrow { display: inline-flex; align-items: center; gap: 6px; color: #b6eb88; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.6rem, 4.6vw, 2.1rem); letter-spacing: -.02em; line-height: 1.12; outline: none; }
  h1.rating { font-size: clamp(2.6rem, 8vw, 3.4rem); font-weight: 950; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .loading-intro { display: flex; flex-direction: column; gap: 13px; min-height: 218px; }
  .skeleton { overflow: hidden; position: relative; border-radius: 8px; background: #2c4234; }
  .skeleton::after { content: ''; position: absolute; inset: 0; transform: translateX(-100%); background: linear-gradient(90deg, transparent, rgba(255,255,255,.07), transparent); animation: shimmer 1.35s infinite; }
  .title-skeleton { width: 72%; height: 34px; margin-top: 2px; }
  .copy-skeleton { width: 100%; height: 14px; }
  .copy-skeleton.short { width: 76%; }
  .loading-status { display: flex; align-items: center; gap: 9px; margin-top: auto; color: #9b978f; font-size: .86rem; }
  .spinner { width: 16px; height: 16px; border: 2px solid #2c4234; border-top-color: #b6eb88; border-radius: 50%; animation: spin .8s linear infinite; }
  @keyframes shimmer { to { transform: translateX(100%); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .error { color: #f98b8b; }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #b6eb88; color: #1e3225; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .7; cursor: progress; }
  .secondary { background: #2a4233; color: #d1cdc5; border: 1px solid #2f4736; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  .breakdown { margin-top: 2px; color: #8f8b84; font-size: .86rem; }
  .breakdown summary { cursor: pointer; text-align: center; font-weight: 700; list-style-position: inside; }
  .breakdown ul { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 8px; padding: 0; list-style: none; }
  .breakdown li { display: flex; align-items: baseline; gap: 8px; color: #d1cdc5; }
  .breakdown li small { margin-left: auto; color: #8f8b84; white-space: nowrap; }
  .breakdown .mark { width: 1em; color: #ff8a8a; font-weight: 900; }
  .breakdown .mark.ok { color: #b6eb88; }
  .breakdown .how { font-size: .8rem; line-height: 1.5; }
  .result-line { margin: 0; color: #b7b2a9; font-size: .95rem; line-height: 1.5; }
  .result-line strong { color: #f5f3ee; }
  .next-lesson { display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border: 1px solid rgba(182, 235, 136, .35); border-radius: 12px; background: rgba(182, 235, 136, .07); }
  .next-lesson span { color: #b6eb88; font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .next-lesson strong { color: #f5f3ee; font-size: 1.05rem; }
  .next-lesson small, .save-note { color: #918d85; font-size: .78rem; }
  .save-note { text-align: center; }
  .challenge-kicker { margin-bottom: -4px; color: #918d85; font-size: .82rem; text-align: center; }
  @media (max-width: 560px) { .wrap { padding:24px 14px 48px; }.card { padding:22px 18px; }}
  @media (prefers-reduced-motion: reduce) { .skeleton::after, .spinner { animation: none; } }
  /* Match the learning dashboard while keeping the first action obvious. */
  .wrap { padding-top: 44px; }
  .card { width: min(100%, 650px); padding: 30px; gap: 18px; border: 1px solid #405e47; border-radius: 22px; background: #284132; box-shadow: 0 7px 0 #192920, 0 24px 60px #0006; }
  .test-intro-header { display: flex; justify-content: space-between; align-items: center; gap: 20px; }
  .test-intro-header h1 { margin-top: 12px; max-width: 360px; font-size: clamp(1.7rem, 4vw, 2.35rem); letter-spacing: -.045em; }
  .test-intro-header .intro-copy { max-width: 360px; margin-top: 11px; color: #c4d7c2; }
  .test-intro-board { flex: none; padding: 7px; border-radius: 12px; background: #638c5c; box-shadow: 0 5px 0 #2a4c30; transform: rotate(4deg); }
  .test-details { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .test-details span { padding: 11px 8px; border: 1px solid #405c46; border-radius: 10px; background: #263d2b; color: #c2d3bd; font-size: .74rem; text-align: center; }
  .test-details b { color: #e8f5df; }
  .test-explainer { color: #bbceba; font-size: .86rem; }
  .primary { min-height: 50px; box-shadow: 0 5px 0 #94d46c; }
  @media (max-width: 560px) {
    .wrap { padding-top: 22px; }
    .card { padding: 22px 18px; gap: 14px; }
    .test-intro-header { gap: 4px; }
    .test-intro-board { transform: scale(.68) rotate(4deg); transform-origin: right center; margin-left: -32px; margin-right: -4px; }
    .test-details span { padding: 9px 4px; font-size: .65rem; }
  }
</style>
