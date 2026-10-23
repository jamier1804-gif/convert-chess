<script lang="ts">
  // The Endgame Rating Test: ten positions that adapt to you, mixed across
  // every course, graded on the server. Its result is your measured endgame
  // Elo and feeds the journey's running estimate.
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { unlockAudio } from '$lib/sound';
  import { track } from '$lib/analytics';
  import { trackRedditEvent } from '$lib/redditPixel';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { recordActivity } from '$lib/journey/activity';
  import { fetchServerJourney, type ServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile, updateJourneyProfile } from '$lib/journey/profileStore';
  import { combinedTestRating, estimateEndgameElo, TEST_WINDOW_DAYS, type EndgameEstimate } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { RATING_TEST_SIZE, TEST_PRIOR, rateTest, ratingLabel, ratingPrior, tierForElo } from '$lib/journey/rating';
  import { pickFreeLesson, saveHeading, stepActionLabel, topMissedSkill } from '$lib/journey/ratingResults';
  import { LEVEL_DISCLAIMER, levelById, skillById } from '$lib/levels';
  import { isPremium } from '$lib/stores/tier';
  import { freeLessonKeys, isFreeLesson } from '$lib/courses/entitlements';
  import { FREE_DAILY_PLAYS } from '$lib/limits';
  import { shareResult } from '$lib/journey/shareCard';
  import { SITE_URL } from '$lib/siteUrl';
  import type { ExamPositionResult } from '$lib/exam';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'intro' | 'starting' | 'playing' | 'summary' | 'unavailable';
  let phase: Phase = 'loading';
  let estimate: EndgameEstimate | null = null;
  let startRating = 900;
  let server: ServerJourney | null = null;
  let ratingValue: number | null = null;
  /** When this test started: the "before" estimate only counts what came earlier. */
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

  /**
   * The estimate just before this test, from the same server-graded data
   * the journey uses (so the two pages agree). None if it was only the
   * self-reported rating: that was never measured.
   */
  $: before = server && startedAt
    ? estimateEndgameElo({
        evidence: server.evidence.filter((item) => item.at < startedAt!),
        exams: server.exams,
        tests: server.tests.filter((test) => test.at < startedAt!),
        ratingValue,
      })
    : null;
  $: change = rating !== null && before && !before.fromRating ? rating - before.elo : null;
  $: recommendedTier = rating !== null ? levelById(tierForElo(rating)) : null;

  // The plan: every technique in the tier to work on, with its first lesson,
  // what the test showed and whether a free account can open it.
  let freeKeys: Set<string> | null = null;
  async function loadFreeKeys() {
    if (freeKeys) return;
    try {
      const response = await fetch('/lesson-catalog.json');
      if (response.ok) freeKeys = freeLessonKeys(await response.json());
    } catch { /* plan still shows, just without free/Premium labels */ }
  }
  $: if (phase === 'summary') void loadFreeKeys();
  $: plan = (recommendedTier?.skills ?? []).flatMap((skill) => {
    const lesson = skill.lessons[0];
    if (!lesson) return [];
    const tested = rows.filter((row) => row.name === skill.name);
    return [{
      name: skill.name,
      href: `/courses/${lesson.courseId}/${lesson.lessonId}/learn`,
      missed: tested.some((row) => !row.passed),
      solved: tested.length > 0 && tested.every((row) => row.passed),
      free: freeKeys ? isFreeLesson(freeKeys, lesson.courseId, lesson.lessonId) : null,
    }];
  });
  $: lockedInPlan = plan.filter((step) => step.free === false).length;
  // The breakdown lists only what the plan doesn't already show.
  $: otherGroups = groups.filter((group) => !plan.some((step) => step.name === group.name));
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
  $: missed = rows.filter((row) => !row.passed);
  // The free lesson to lead with, and the technique most worth a retry, for the keep-going row.
  $: freeLessonStep = pickFreeLesson(plan);
  $: missedSkill = topMissedSkill(rows);

  // Encouragement while playing: a provisional rating at halfway (scored the
  // same way as the final one) so an impatient player already has a number,
  // and a nudge near the end.
  $: gradedItems = positions.flatMap((position, i) => results[i] ? [{ skillId: position.skillId, passed: !!results[i]?.passed }] : []);
  $: gradedNote = gradedItems.length === Math.ceil(RATING_TEST_SIZE / 2)
    ? `Halfway there. Your endgame Elo so far: ≈${ratingLabel(rateTest(gradedItems, TEST_PRIOR).rating)}. ${RATING_TEST_SIZE - gradedItems.length} more positions make it accurate.`
    : gradedItems.length === RATING_TEST_SIZE - 2 ? 'Two to go.' : null;
  // One line per technique: an adaptive test can deal the same technique
  // several times (the bottom tier only has three), and ten near-identical
  // rows read as a wall of misses.
  $: groups = rows.reduce((list, row) => {
    const group = list.find((g) => g.name === row.name);
    if (group) { group.total += 1; if (row.passed) group.solved += 1; }
    else list.push({ name: row.name, tier: row.tier, href: row.href, solved: row.passed ? 1 : 0, total: 1 });
    return list;
  }, [] as { name: string; tier: string; href: string | null; solved: number; total: number }[]);

  let shareNote = '';
  let sharing = false;
  async function share() {
    if (rating === null || sharing) return;
    sharing = true;
    shareNote = '';
    try {
      const outcome = await shareResult({
        rating,
        solved: results.filter((r) => r?.passed).length,
        total: rows.length,
        tierLine: recommendedTier ? `${recommendedTier.label} Elo tier · ${recommendedTier.name}` : null,
        url: `${SITE_URL.replace(/^https?:\/\//, '')}/rating-test`,
      });
      track('rating_test_shared', { outcome, rating });
      if (outcome === 'downloaded') shareNote = 'Image saved, and the caption is copied. Paste it wherever you post.';
    } catch {
      shareNote = 'Couldn’t make the image on this browser.';
    } finally {
      sharing = false;
    }
  }

  async function startJourneyHere() {
    if (!recommendedTier) return;
    await updateJourneyProfile({ startLevel: recommendedTier.id, focusLevel: recommendedTier.id }, !!$currentUser);
    track('rating_test_tier_chosen', { tier: recommendedTier.id, from: fromOnboarding ? 'onboarding' : 'direct' });
    await goto(`/#chapter-${recommendedTier.id}`);
  }

  async function startFreeLesson(step: { name: string; href: string } | null) {
    if (!step || !recommendedTier) return;
    track('rating_test_free_lesson_clicked', { rating, tier: recommendedTier.id, skill: step.name });
    try {
      await updateJourneyProfile({ startLevel: recommendedTier.id, focusLevel: recommendedTier.id }, !!$currentUser);
    } catch { /* still navigate */ }
    await goto(step.href);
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
          {#if change !== null && change !== 0}
            <span class="change" class:down={change < 0}>{change > 0 ? '▲' : '▼'} {Math.abs(change)} from your estimate before this test</span>
          {/if}
          {#if testRating !== null && testRating !== rating}
            <p class="quiet">This test: {ratingLabel(testRating)}. Your rating averages your tests from the last {TEST_WINDOW_DAYS} days.</p>
          {/if}
          <p>{results.filter((r) => r?.passed).length} of {rows.length} solved. {#if recommendedTier}That puts you in the <strong>{recommendedTier.label} Elo</strong> tier: {recommendedTier.name}.{/if}</p>

          {#if !$currentUser}
            <div class="save">
              <strong>{saveHeading(rating)}</strong>
              <p>A free account keeps your Elo and your plan on any device, and emails you a reminder to retest in a week. No card needed.</p>
              <button class="primary" on:click={() => { track('rating_test_save_clicked', { rating }); showSignInModal('rating-save'); }}>Save my result</button>
            </div>
          {/if}

          {#if recommendedTier && plan.length}
            <section class="plan" aria-label="Your plan">
              <h2>Your plan to {recommendedTier.label} Elo</h2>
              <p class="quiet">{recommendedTier.name}: learn these and your endgame Elo climbs.</p>
              <ol>
                {#each plan as step (step.name)}
                  <li>
                    <a href={step.href}>
                      <span class="step-name">{step.name}{#if step.missed}<small class="tag missed">Missed in your test</small>{:else if step.solved}<small class="tag solved">Solved in your test</small>{/if}</span>
                      <span class="step-action">{stepActionLabel(step.free, $isPremium)}</span>
                    </a>
                  </li>
                {/each}
              </ol>
              {#if freeLessonStep}
                <button class="primary" on:click={() => startFreeLesson(freeLessonStep)}>Start your free lesson: {freeLessonStep.name} →</button>
              {:else if recommendedTier}
                <button class="primary" on:click={startJourneyHere}>{fromOnboarding ? `Start at ${recommendedTier.label} Elo` : `Work on the ${recommendedTier.label} Elo tier`}</button>
              {/if}
              {#if $currentUser && !$isPremium && lockedInPlan}
                <a class={freeLessonStep ? 'secondary link' : 'primary link'} href="/pricing?from=rating_plan" on:click={() => track('rating_plan_unlock_clicked', { rating, tier: recommendedTier?.id, locked: lockedInPlan })}>Unlock your full plan: 7 days free</a>
                <p class="quiet small-note">Cancel in the first 7 days and you pay nothing.</p>
              {/if}
            </section>
          {/if}

          {#if otherGroups.length}
          <ol class="breakdown">
            {#each otherGroups as group (group.name)}
              {@const allSolved = group.solved === group.total}
              <li class:passed={allSolved}>
                <span class="mark" aria-label={allSolved ? 'Solved' : 'Missed'}>{allSolved ? '✓' : '✗'}</span>
                <span class="name">{group.name}<small>{group.tier} Elo{#if group.total > 1}{` · ${group.solved} of ${group.total} solved`}{/if}</small></span>
                {#if !allSolved && group.href}<a href={group.href}>Learn it →</a>{/if}
              </li>
            {/each}
          </ol>
          {/if}

          <nav class="keep-going" aria-label="Keep going today">
            <span class="keep-going-label">Keep going today</span>
            {#if missedSkill}
              <a href={`/practice/skill/${missedSkill.skillId}`} on:click={() => track('rating_results_next_clicked', { target: 'mastery' })}>Mastery Test: {missedSkill.name}</a>
            {/if}
            <a href="/arcade" on:click={() => track('rating_results_next_clicked', { target: 'arcade' })}>{$isPremium ? 'Arcade' : `Arcade · ${FREE_DAILY_PLAYS} free plays a day`}</a>
            {#if freeLessonStep && recommendedTier}
              <button on:click={() => { track('rating_results_next_clicked', { target: 'tier' }); startJourneyHere(); }}>{fromOnboarding ? `Start at ${recommendedTier.label} Elo` : `Your ${recommendedTier.label} Elo tier`}</button>
            {/if}
          </nav>

          {#if rating !== null}
            <button class="secondary share" on:click={share} disabled={sharing}><Icon name="share" size={16} tone="inherit" glow={false} />{sharing ? 'Making your card…' : 'Share my result'}</button>
            {#if shareNote}<p class="quiet" role="status">{shareNote}</p>{/if}
          {/if}
          <p class="quiet">Retest in a week to see your Elo move.</p>
          <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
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
  p strong { color: #eeeae3; }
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
  .change { align-self: flex-start; padding: 4px 10px; border-radius: 999px; background: #132a19; color: #7fdc84; font-size: .8rem; font-weight: 850; }
  .change.down { background: #2e1414; color: #ff7b7b; }
  .breakdown { display: flex; flex-direction: column; gap: 6px; margin: 4px 0; padding: 0; list-style: none; }
  .breakdown li { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid #2a2823; border-radius: 12px; background: #11100d; }
  .mark { display: grid; width: 22px; height: 22px; flex: none; place-items: center; border-radius: 50%; background: #3a1d1d; color: #f98b8b; font-size: .75rem; font-weight: 900; }
  .passed .mark { background: #132a19; color: #7fdc84; }
  .name { display: flex; flex: 1; flex-direction: column; color: #eeeae3; font-size: .9rem; font-weight: 750; }
  .name small { color: #8f8b84; font-size: .72rem; font-weight: 700; }
  .breakdown a { color: #62db84; font-size: .82rem; font-weight: 850; text-decoration: none; white-space: nowrap; }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .7; cursor: progress; }
  .secondary { background: #24221e; color: #d1cdc5; border: 1px solid #39362f; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  .text-link { align-self: center; padding: 4px; color: #8f8b84; font-size: .88rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
  .text-link:hover { color: #d1cdc5; }
  .plan { display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1px solid #2c2a25; border-radius: 14px; background: #11100d; }
  .plan h2 { margin: 0; color: #f5f3ee; font-size: 1.08rem; }
  .plan ol { display: flex; flex-direction: column; gap: 6px; margin: 4px 0; padding: 0; list-style: none; }
  .plan li a { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 1px solid #2a2823; border-radius: 10px; background: #171612; color: #eeeae3; text-decoration: none; }
  .plan li a:hover { border-color: #3a3833; }
  .step-name { display: flex; flex-direction: column; gap: 2px; font-weight: 800; font-size: .92rem; }
  .tag { font-size: .7rem; font-weight: 800; }
  .tag.missed { color: #ff8a8a; }
  .tag.solved { color: #7fdc84; }
  .step-action { flex: none; color: #62db84; font-size: .8rem; font-weight: 850; }
  .small-note { margin: 0; text-align: center; font-size: .8rem; }
  .save { display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1px solid rgba(98,219,132,.4); border-radius: 14px; background: #122018; }
  .save strong { color: #f5f3ee; font-size: 1.02rem; }
  .save p { margin: 0; color: #b9c9a7; font-size: .9rem; line-height: 1.45; }
  .keep-going { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin: 2px 0; }
  .keep-going-label { width: 100%; color: #8f8b84; font-size: .76rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
  .keep-going a, .keep-going button { border: 1px solid #2c2a25; border-radius: 999px; background: #171612; color: #c8c5bd; font: inherit; font-size: .82rem; font-weight: 750; padding: 6px 12px; text-decoration: none; cursor: pointer; }
  .keep-going a:hover, .keep-going button:hover { border-color: #3a3833; color: #eeeae3; }
  .share { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .disclaimer { margin-top: 6px; color: #74776f; font-size: .72rem; text-align: center; }
  @media (prefers-reduced-motion: reduce) { .skeleton::after, .spinner { animation: none; } }
</style>
