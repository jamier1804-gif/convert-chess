<script lang="ts">
  // The Endgame Rating Test: ten positions that adapt to you, mixed across
  // every course, graded on the server. Its result is your measured endgame
  // Elo and feeds the journey's running estimate.
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import ConsentBanner from '$lib/components/ConsentBanner.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, setAuthReturnPath } from '$lib/stores/auth';
  import { unlockAudio } from '$lib/sound';
  import { track } from '$lib/analytics';
  import { trackRedditEvent } from '$lib/redditPixel';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { recordActivity } from '$lib/journey/activity';
  import { fetchServerJourney, type ServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile, updateJourneyProfile } from '$lib/journey/profileStore';
  import { combinedTestRating, estimateEndgameElo, type EndgameEstimate } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { RATING_TEST_SIZE, TEST_PRIOR, rateTest, ratingLabel, ratingPrior, tierForElo } from '$lib/journey/rating';
  import { journeyPathHref } from '$lib/journey/pathView';
  import { LEVELS, levelById, skillById } from '$lib/levels';
  import { FREE_LESSONS_PER_TIER } from '$lib/courses/entitlements';
  import { GAMES } from '$lib/data/skills';
  import type { ExamPositionResult } from '$lib/exam';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'intro' | 'starting' | 'playing' | 'summary' | 'unavailable';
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
    heading?.focus();
  }

  // The test in progress, so a reload picks it up instead of spending
  // another daily attempt on a fresh one.
  const storageKey = 'cc-rating-test-session';

  function remember(id: string | null) {
    try { if (id) localStorage.setItem(storageKey, id); else localStorage.removeItem(storageKey); } catch { /* optional */ }
  }

  /** True if an unfinished test was found and is now playing. */
  async function resume(): Promise<boolean> {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* optional */ }
    if (!saved) return false;
    const response = await authedFetch(`/api/levels/exam/${saved}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) { remember(null); return false; }
    const body = await response.json() as { positions: SessionPosition[]; results: (ExamPositionResult | null)[]; finished: boolean; startedAt?: string };
    if (body.finished || !body.positions.length) { remember(null); return false; }
    sessionId = saved;
    startedAt = body.startedAt ?? null;
    positions = body.positions;
    results = body.results;
    rating = null;
    phase = 'playing';
    return true;
  }

  async function prepare() {
    const [journey, profile] = await Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser)]);
    server = journey;
    ratingValue = profile.ratingValue;
    estimate = estimateEndgameElo({ evidence: journey.evidence, exams: journey.exams, tests: journey.tests, ratingValue });
    startRating = estimate?.elo ?? ratingPrior(profile.ratingValue).mean;
    if (await resume()) return;
    void show('intro');
  }

  async function start() {
    unlockAudio();
    error = '';
    phase = 'starting';
    const response = await authedFetch('/api/journey/rating', {
      // The server works out where the test starts; it doesn't take a start rating from here.
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    }).catch(() => null);
    if (!response?.ok) {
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
    remember(sessionId);
    positions = body.positions;
    results = positions.map(() => null);
    rating = null;
    track('rating_test_started', { start: startRating, from: fromOnboarding ? 'onboarding' : 'direct' });
    // Reddit ads can optimise for test starts/finishes (more frequent than sign-ups).
    trackRedditEvent('Custom', { customEventName: 'RatingTestStart' });
    countStep('rating_test_started');
    phase = 'playing';
  }

  function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[]; rating: number | null }>) {
    results = event.detail.results;
    testRating = event.detail.rating;
    // What you're rated is the average of your recent tests, not just this one.
    const combined = testRating !== null
      ? combinedTestRating([...(server?.tests ?? []), { at: new Date().toISOString(), rating: testRating }])
      : null;
    rating = combined?.rating ?? testRating;
    remember(null);
    if (rating !== null) recordEstimate(rating);
    track('rating_test_finished', { rating, testRating, solved: results.filter((r) => r?.passed).length });
    trackRedditEvent('Custom', { customEventName: 'RatingTestComplete' });
    countStep('rating_test_finished');
    if (sessionId) void recordActivity({ kind: 'session', sessionId });
    void show('summary');
  }

  $: recommendedTier = rating !== null ? levelById(tierForElo(rating)) : null;
  // Start at the first lesson in the measured tier. The first two Journey
  // lessons in every tier are free, so this handoff cannot dump a new account
  // straight into a Premium wall.
  // Prefer the biggest gap whose lesson a free account can open (the first
  // FREE_LESSONS_PER_TIER lessons of each tier), so the lesson matches the
  // result; otherwise the tier's first lesson, which is always free.
  $: freeLessonKeysByTier = new Set(LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons).slice(0, FREE_LESSONS_PER_TIER).map((lesson) => `${lesson.courseId}:${lesson.lessonId}`)));
  $: freeGapSkill = gapSkills.map((id) => skillById(id)?.skill).find((skill) => {
    const lesson = skill?.lessons[0];
    return !!lesson && freeLessonKeysByTier.has(`${lesson.courseId}:${lesson.lessonId}`);
  }) ?? null;
  $: recommendedSkill = freeGapSkill ?? recommendedTier?.skills[0] ?? null;
  $: recommendedLesson = recommendedSkill?.lessons[0] ?? null;
  $: recommendedHref = recommendedLesson
    ? `/courses/${recommendedLesson.courseId}/${recommendedLesson.lessonId}/learn`
    : journeyPathHref(recommendedTier?.id ?? null);

  // Missed techniques, most-missed first (harder tier first on a tie), as ids.
  $: gapSkills = Object.values(rows.filter((row) => !row.passed).reduce((acc, row) => {
    const entry = acc[row.skillId] ??= { id: row.skillId, misses: 0, tier: Number(row.tier) || 0 };
    entry.misses += 1;
    return acc;
  }, {} as Record<string, { id: string; misses: number; tier: number }>))
    .sort((a, b) => b.misses - a.misses || b.tier - a.tier)
    .map((gap) => gap.id);
  // The result screen's one personal line: the techniques missed most
  // (harder tier first on a tie), at most two.
  $: gaps = Object.values(rows.filter((row) => !row.passed).reduce((acc, row) => {
    const entry = acc[row.name] ??= { name: row.name, misses: 0, tier: Number(row.tier) || 0 };
    entry.misses += 1;
    return acc;
  }, {} as Record<string, { name: string; misses: number; tier: number }>))
    .sort((a, b) => b.misses - a.misses || b.tier - a.tier)
    .slice(0, 2)
    .map((gap) => gap.name);
  // The collapsed breakdown: one line per technique, in the order first seen.
  $: breakdown = rows.reduce((list, row) => {
    const item = list.find((entry) => entry.name === row.name);
    if (item) { item.total += 1; if (row.passed) item.solved += 1; }
    else list.push({ name: row.name, tier: row.tier, solved: row.passed ? 1 : 0, total: 1 });
    return list;
  }, [] as { name: string; tier: string; solved: number; total: number }[]);
  // What else is here, counted from the content so it never goes stale.
  const LESSON_COUNT = new Set(LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons.map((l) => `${l.courseId}:${l.lessonId}`)))).size;
  const GAME_COUNT = GAMES.length;

  $: rows = positions.map((position, i) => {
    const found = skillById(position.skillId);
    const lesson = found?.skill.lessons[0];
    return {
      skillId: position.skillId,
      name: found?.skill.name ?? position.skillId,
      tier: found?.level.label ?? '',
      passed: !!results[i]?.passed,
      graded: !!results[i],
      href: lesson ? `/courses/${lesson.courseId}/${lesson.lessonId}/learn` : null,
    };
  }).filter((row) => row.graded);

  // Encouragement while playing: a provisional rating at halfway (scored the
  // same way as the final one) so an impatient player already has a number,
  // and a nudge near the end.
  $: gradedItems = positions.flatMap((position, i) => results[i] ? [{ skillId: position.skillId, passed: !!results[i]?.passed }] : []);
  $: gradedNote = gradedItems.length === Math.ceil(RATING_TEST_SIZE / 2)
    ? `Halfway there. Your endgame Elo so far: ≈${ratingLabel(rateTest(gradedItems, TEST_PRIOR).rating)}. ${RATING_TEST_SIZE - gradedItems.length} more positions make it accurate.`
    : gradedItems.length === RATING_TEST_SIZE - 2 ? 'Two to go.' : null;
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
  <title>Endgame Rating Test — ConvertChess</title>
  <meta name="description" content="Ten endgame positions that adapt to you, checked against the tablebase. Find your endgame Elo." />
</svelte:head>

<div class="page">
  {#if phase === 'intro' || phase === 'summary' || phase === 'unavailable'}
    <!-- Offer the choice around the test, never over the board or timer. -->
    <ConsentBanner />
  {/if}
  <Navbar showStreakAndProfile={true} mobileTitle="Rating Test" mobileBackHref="/" />

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      bind:positions
      bind:results
      total={RATING_TEST_SIZE}
      {gradedNote}
      title="Endgame Rating Test"
      skillName={(id) => skillById(id)?.skill.name ?? ''}
      on:done={onDone}
      on:unavailable={() => show('unavailable')}
    />
  {:else}
    <main class="wrap">
      <section class="card">
        {#if phase === 'loading'}
          <div class="loading-intro" role="status" aria-label="Preparing the Endgame Rating Test">
            <span class="eyebrow"><Icon name="bolt" size={14} tone="inherit" glow={false} />Endgame Rating Test</span>
            <div class="skeleton title-skeleton"></div>
            <div class="skeleton copy-skeleton"></div>
            <div class="skeleton copy-skeleton short"></div>
            <div class="loading-status"><span class="spinner" aria-hidden="true"></span>Preparing your starting position…</div>
          </div>
        {:else if phase === 'intro' || phase === 'starting'}
          <span class="eyebrow"><Icon name="bolt" size={14} tone="inherit" glow={false} />Endgame Rating Test</span>
          <h1 bind:this={heading} tabindex="-1">What’s your endgame Elo?</h1>
          <p>{RATING_TEST_SIZE} endgame positions that adapt to you: solve one and the next gets harder, miss one and it gets easier.</p>
          <ul class="facts">
            <li>Free{#if !$currentUser}, no sign-up{/if}</li>
            <li>About 5–10 minutes</li>
            <li>Get your endgame Elo (800 to 2000+) and what to work on next</li>
          </ul>
          {#if estimate && !estimate.fromRating}<p class="quiet">Current estimate: about {ratingLabel(estimate.elo)}.</p>{/if}
          {#if error}<p class="error" role="alert">{error}</p>{/if}
          <button class="primary" on:click={start} disabled={phase === 'starting'}>{phase === 'starting' ? 'Dealing the first position…' : 'Start the test'}</button>
          <a class="text-link" href="/">Explore the lessons first</a>
        {:else if phase === 'unavailable'}
          <h1 bind:this={heading} tabindex="-1">The test stopped working</h1>
          <p>We couldn’t reach the server. Your answers so far are saved; try again in a minute and you’ll pick up where you left off.</p>
          <button class="primary" on:click={() => location.reload()}>Try again</button>
          <a class="secondary link" href="/">Back to the journey</a>
        {:else if phase === 'summary'}
          <span class="eyebrow"><Icon name="bolt" size={14} tone="inherit" glow={false} />Your endgame Elo</span>
          <h1 bind:this={heading} tabindex="-1" class="rating">{rating !== null ? `≈${ratingLabel(rating)}` : 'Test complete'}</h1>
          <p>{results.filter((r) => r?.passed).length} of {rows.length} solved</p>
          {#if gaps.length}
            <p class="result-line"><strong>Your biggest {gaps.length > 1 ? 'gaps' : 'gap'}:</strong> {gaps.join(' and ')}.</p>
          {/if}
          {#if recommendedSkill && recommendedTier}
            <div class="next-lesson">
              <span>Your first lesson</span>
              <strong>{recommendedSkill.name}</strong>
              <small>{skillById(recommendedSkill.id)?.level.label ?? recommendedTier.label} Elo · chosen from your test</small>
            </div>
          {/if}
          <p class="result-line"><strong>Your free path includes:</strong> a personalised starting lesson, saved Elo and progress across devices. ConvertChess also has {LESSON_COUNT} interactive lessons, Mastery Tests and {GAME_COUNT} arcade games.</p>
          {#if $currentUser}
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
            <summary>See your {rows.length} positions</summary>
            <ul>
              {#each breakdown as item (item.name)}
                <li><span class="mark" class:ok={item.solved === item.total}>{item.solved === item.total ? '✓' : '✗'}</span>{item.name}<small>{item.tier} Elo{item.total > 1 ? ` · ${item.solved} of ${item.total}` : ''}</small></li>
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
  .page { min-height: 100vh; background: #0b0b09; color: #eeeae3; font-family: Inter, sans-serif; }
  .wrap { display: grid; place-items: start center; padding: 28px 16px 60px; }
  .card { display: flex; flex-direction: column; gap: 12px; width: min(100%, 560px); padding: 26px; border: 1px solid #2c2a25; border-radius: 20px; background: #151410; box-sizing: border-box; }
  .eyebrow { display: inline-flex; align-items: center; gap: 6px; color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.6rem, 4.6vw, 2.1rem); letter-spacing: -.02em; line-height: 1.12; outline: none; }
  h1.rating { font-size: clamp(2.6rem, 8vw, 3.4rem); font-weight: 950; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .quiet { color: #8f8b84; font-size: .9rem; }
  .loading-intro { display: flex; flex-direction: column; gap: 13px; min-height: 218px; }
  .skeleton { overflow: hidden; position: relative; border-radius: 8px; background: #25241f; }
  .skeleton::after { content: ''; position: absolute; inset: 0; transform: translateX(-100%); background: linear-gradient(90deg, transparent, rgba(255,255,255,.07), transparent); animation: shimmer 1.35s infinite; }
  .title-skeleton { width: 72%; height: 34px; margin-top: 2px; }
  .copy-skeleton { width: 100%; height: 14px; }
  .copy-skeleton.short { width: 76%; }
  .loading-status { display: flex; align-items: center; gap: 9px; margin-top: auto; color: #9b978f; font-size: .86rem; }
  .spinner { width: 16px; height: 16px; border: 2px solid #34332d; border-top-color: #62db84; border-radius: 50%; animation: spin .8s linear infinite; }
  @keyframes shimmer { to { transform: translateX(100%); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .facts { margin: 0; padding-left: 18px; color: #c8c5bd; font-size: .92rem; line-height: 1.7; }
  .error { color: #f98b8b; }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .7; cursor: progress; }
  .secondary { background: #24221e; color: #d1cdc5; border: 1px solid #39362f; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  .breakdown { margin-top: 2px; color: #8f8b84; font-size: .86rem; }
  .breakdown summary { cursor: pointer; text-align: center; font-weight: 700; list-style-position: inside; }
  .breakdown ul { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 8px; padding: 0; list-style: none; }
  .breakdown li { display: flex; align-items: baseline; gap: 8px; color: #d1cdc5; }
  .breakdown li small { margin-left: auto; color: #8f8b84; white-space: nowrap; }
  .breakdown .mark { width: 1em; color: #ff8a8a; font-weight: 900; }
  .breakdown .mark.ok { color: #7fdc84; }
  .breakdown .how { font-size: .8rem; line-height: 1.5; }
  .result-line { margin: 0; color: #b7b2a9; font-size: .95rem; line-height: 1.5; }
  .result-line strong { color: #f5f3ee; }
  .next-lesson { display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border: 1px solid rgba(98, 219, 132, .35); border-radius: 12px; background: rgba(98, 219, 132, .07); }
  .next-lesson span { color: #62db84; font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .next-lesson strong { color: #f5f3ee; font-size: 1.05rem; }
  .next-lesson small, .save-note { color: #918d85; font-size: .78rem; }
  .save-note { text-align: center; }
  .text-link { align-self: center; padding: 4px; border: 0; background: none; font: inherit; cursor: pointer; color: #8f8b84; font-size: .88rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
  .text-link:hover { color: #d1cdc5; }
  @media (prefers-reduced-motion: reduce) { .skeleton::after, .spinner { animation: none; } }
</style>
