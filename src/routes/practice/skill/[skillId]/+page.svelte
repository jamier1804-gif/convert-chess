<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import { beforeNavigate } from '$app/navigation';
  import CourseModeChrome from '$lib/components/CourseModeChrome.svelte';
  import '$lib/styles/course-chrome.css';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading } from '$lib/stores/auth';
  import { unlockAudio } from '$lib/sound';
  import { track } from '$lib/analytics';
  import { recordActivity, type ActivityResult } from '$lib/journey/activity';
  import { fetchServerJourney, type ServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { estimateEndgameElo } from '$lib/journey/estimate';
  import { ratingLabel } from '$lib/journey/rating';
  import { nextGain, type NextGain } from '$lib/journey/ratingResult';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import type { ExamPositionResult } from '$lib/exam';
  import { countStepOnce } from '$lib/funnelCount';
  import { promptSignup } from '$lib/signupPrompt';
  import { markLearnComplete } from '$lib/courses/progress';
  import { celebrateLessonComplete } from '$lib/confetti';
  import { learnedLessonFromUrl, withoutLearnedParam } from '$lib/courses/learnedReturn';

  export let data: {
    skill: { id: string; name: string; practisable: boolean };
    level: { id: number; label: string; name: string };
    lessons: { courseId: string; lessonId: string; title: string; href: string }[];
  };

  // No intro card: the test is opened from the lesson's "Mastery Test" card,
  // so it deals positions straight away. 'failed' shows why it couldn't start.
  type Phase = 'starting' | 'failed' | 'playing' | 'summary' | 'unavailable';
  let phase: Phase = 'starting';
  let sessionId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let reward: ActivityResult | null = null;
  let error = '';
  /** The skill has graded positions planned, but not enough approved yet to deal a test. */
  let notBuilt = false;
  /** The daily allowance is used up, so retrying today can't help. */
  let limitReached = false;
  let heading: HTMLHeadingElement;
  // The Elo climb: the estimate when the test started and after it was
  // graded (the homepage's own calculation), and the next biggest gain.
  let ratingValue: number | null = null;
  let eloBefore: number | null = null;
  let eloAfter: number | null = null;
  let next: NextGain | null = null;
  const inputsOf = (server: ServerJourney) => ({ evidence: server.evidence, exams: server.exams, tests: server.tests, ratingValue });
  const fromRatingResult = $page.url.searchParams.get('from') === 'rating_result';

  $: solved = results.filter((result) => result?.passed).length;

  // A skill with a fixed set (all of them now) deals its unperfected
  // positions one at a time: each solved one is perfected at once, a miss or
  // leaving keeps it on the list. The count is the set's, not the run's.
  let perfected = 0;
  let setSize = 0;
  let reviewing = false; // every position already perfected: the run is a review
  // This run perfected the last position of the set: the course is complete.
  // (A replay of an already-mastered set is a review, not a finish.)
  $: justMastered = phase === 'summary' && setSize > 0 && !reviewing && perfected >= setSize;
  let celebrated = false;
  $: if (justMastered && !celebrated) { celebrated = true; celebrateLessonComplete(); }
  $: counter = setSize ? `${Math.min(perfected, setSize)}/${setSize} perfected` : null;

  function onGraded(event: CustomEvent<{ index: number; result: ExamPositionResult }>) {
    if (setSize && !reviewing && event.detail.result.passed) perfected += 1;
  }

  $: journeyHref = `/#chapter-${data.level.id}`;
  $: lessonHref = data.lessons[0]?.href ?? journeyHref;

  // Preserve lesson progress carried through sign-in before starting practice.
  let consumedLearnedParam = false;
  function consumeLearnedParam(signedIn: boolean) {
    if (consumedLearnedParam || !signedIn) return;
    consumedLearnedParam = true;
    const url = new URL(window.location.href);
    const match = learnedLessonFromUrl(url, data.lessons);
    if (!url.searchParams.has('learned')) return;
    if (match) markLearnComplete(match.courseId, match.lessonId);
    history.replaceState(history.state, '', withoutLearnedParam(url));
  }

  // Wait for auth so a signed-in player's session is credited to them.
  let autoStarted = false;
  onMount(() => {
    // Subscribed first: currentUser is set before authLoading clears.
    const unsubscribeUser = currentUser.subscribe((user) => consumeLearnedParam(!!user));
    const unsubscribe = authLoading.subscribe((loading) => {
      if (loading || autoStarted || !data.skill.practisable) return;
      autoStarted = true;
      void start();
    });
    return () => { unsubscribeUser(); unsubscribe(); };
  });

  async function show(next: Phase) {
    phase = next;
    await tick();
    heading?.focus();
  }

  async function start() {
    unlockAudio();
    phase = 'starting';
    error = '';
    const response = await authedFetch('/api/journey/skill', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ skillId: data.skill.id }),
    }).catch(() => null);
    if (!response?.ok) {
      const body = await response?.json().catch(() => null);
      // A 429 also opens the upgrade sheet (via authedFetch).
      limitReached = body?.error === 'quota_exceeded';
      if (body?.error === 'not_enough_positions') {
        notBuilt = true;
        void show('failed');
        return;
      }
      error = limitReached
        ? `This course’s Mastery Test is part of Premium. The free courses’ Mastery Tests are open to everyone.`
        : 'Practice couldn’t start just now. Please try again in a minute.';
      void show('failed');
      return;
    }
    const body = await response.json() as { sessionId: string; positions: SessionPosition[]; perfected?: number; setSize?: number };
    sessionId = body.sessionId;
    positions = body.positions;
    setSize = body.setSize ?? 0;
    perfected = body.perfected ?? 0;
    reviewing = !!setSize && perfected >= setSize;
    results = positions.map(() => null);
    reward = null;
    track('skill_practice_started', { skill: data.skill.id });
    if (fromRatingResult) countStepOnce('rating_result_mastery_started');
    phase = 'playing';
    eloBefore = eloAfter = null;
    next = null;
    void Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser).catch(() => null)]).then(([server, profile]) => {
      ratingValue = profile?.ratingValue ?? null;
      if (!server.partial) eloBefore = estimateEndgameElo(inputsOf(server))?.elo ?? null;
    });
  }

  async function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[] }>) {
    results = event.detail.results;
    await finishRun();
  }

  // Leaving part-way (the logo, a link, the back arrow) shows the result card first.
  beforeNavigate((nav) => {
    if (nav.type === 'leave' || !nav.to || phase !== 'playing') return;
    nav.cancel();
    void quit();
  });

  /** Quit part-way: the result card shows what was solved so far. */
  async function quit() {
    if (phase !== 'playing') return;
    track('skill_practice_quit', { skill: data.skill.id, solved, total: positions.length, perfected, setSize });
    await finishRun();
  }

  async function finishRun() {
    track('skill_practice_finished', { skill: data.skill.id, solved, total: positions.length, perfected, setSize });
    promptSignup('mastery-save', 'mastery_finished', { delayMs: 1500 });
    if (fromRatingResult) countStepOnce('rating_result_mastery_completed');
    void show('summary');
    if (sessionId) void recordActivity({ kind: 'session', sessionId }).then((result) => { reward = result; });
    const server = await fetchServerJourney();
    if (!server.partial) {
      eloAfter = estimateEndgameElo(inputsOf(server))?.elo ?? null;
      next = nextGain(inputsOf(server), [data.skill.id]);
      track('skill_practice_elo', { skill: data.skill.id, before: eloBefore, after: eloAfter, next: next?.skillId ?? null, nextGain: next?.gain ?? null });
    }
  }
  // Playing the test: the same phone frame as the lesson and the games.
  $: chromeOn = (phase === 'playing' && !!sessionId) || (phase === 'starting' && data.skill.practisable && !notBuilt);
</script>

<svelte:head>
  <title>Practise {data.skill.name} — ConvertChess</title>
  <meta name="description" content={`Prove your ${data.skill.name.toLowerCase()} technique on positions checked against the tablebase.`} />
</svelte:head>

<div class="page cc-page" class:course-chrome={chromeOn}>
  <div class:chrome-hide={chromeOn}><Navbar showStreakAndProfile={true} mobileTitle={data.skill.name} mobileBackHref={journeyHref} /></div>
  {#if chromeOn}
    <CourseModeChrome skillId={data.skill.id} current="practice" backHref={lessonHref} solved={Math.min(perfected, setSize || 0)} total={setSize || positions.length} quit={phase === 'playing'} on:quit={quit} />
  {/if}

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      {positions}
      bind:results
      title={`Mastery Test · ${data.skill.name}`}
      {counter}
      mastery={setSize ? { name: data.skill.name, done: Math.min(perfected, setSize), total: setSize } : null}
      on:graded={onGraded}
      on:done={onDone}
      on:unavailable={() => (phase = 'unavailable')}
    />
  {:else if phase === 'starting' && data.skill.practisable && !notBuilt}
    <!-- The test's own layout while positions are dealt, so the page doesn't
         jump from a small card to the full board. -->
    <div class="sk-arena" aria-busy="true">
      <div class="sk-board"><div class="sk-squares"></div></div>
      <div class="sk-panel"><p class="dealing" role="status">Dealing positions…</p></div>
    </div>
  {:else}
    <main class="wrap">
      <section class="card">
        <span class="eyebrow">{data.level.label} Elo · {data.level.name}</span>
        {#if !data.skill.practisable || notBuilt}
          <h1 bind:this={heading} tabindex="-1">{data.skill.name}</h1>
          <p>Graded practice positions for this skill are still being built and checked against the tablebase, so it can’t be proved yet. Its lessons are ready:</p>
          <ul class="lessons">{#each data.lessons as lesson}<li><a href={lesson.href}>{lesson.title} →</a></li>{/each}</ul>
          <a class="primary link" href={journeyHref}>Back to the journey</a>
        {:else if phase === 'starting'}
          <p class="dealing" role="status">Dealing positions…</p>
        {:else if phase === 'failed'}
          <h1 bind:this={heading} tabindex="-1">Mastery Test: {data.skill.name}</h1>
          <p class="error" role="alert">{error}</p>
          {#if !limitReached}<button class="primary" on:click={start}>Try again</button>{/if}
          <a class={limitReached ? 'primary link' : 'secondary link'} href={lessonHref}>Back to the lesson</a>
        {:else if phase === 'unavailable'}
          <h1 bind:this={heading} tabindex="-1">Practice isn’t available right now</h1>
          <p>We couldn’t reach the server. Nothing was lost; try again in a minute.</p>
          <a class="primary link" href={journeyHref}>Back to the journey</a>
        {:else if phase === 'summary'}
          {#if justMastered}
            <span class="eyebrow">Course complete</span>
            <h1 bind:this={heading} tabindex="-1">Congratulations, {data.skill.name} is mastered!</h1>
            <p>You perfected all {setSize} positions. That's the technique learned and proven, not just seen once.</p>
          {:else if setSize}
            <h1 bind:this={heading} tabindex="-1">{Math.min(perfected, setSize)}/{setSize} perfected</h1>
            <p>{perfected >= setSize ? `Every position perfected: ${data.skill.name} is mastered.` : 'Any you missed come back in your next run.'}</p>
            {#if perfected < setSize}
              <!-- Quitting early (or missing some) leaves positions: the next run is the rest. -->
              <button class="primary" type="button" on:click={start}>Continue: {setSize - perfected} left →</button>
            {/if}
          {:else}
            <h1 bind:this={heading} tabindex="-1">{solved}/{positions.length} solved</h1>
          {/if}
          {#if reward && (reward.awarded > 0 || reward.current > 0)}
            <div class="chips">
              {#if reward.awarded > 0}<span class="chip-xp">+{reward.awarded} XP</span>{/if}
              {#if reward.current > 0}<span class="chip-streak">{reward.current}-day streak</span>{/if}
            </div>
          {/if}
          {#if eloBefore !== null && eloAfter !== null}
            <p class="elo-change">
              Your level: <strong>{ratingLabel(eloBefore)} → {ratingLabel(eloAfter)}</strong>
              {#if eloAfter > eloBefore}<span class="up">▲{eloAfter - eloBefore}</span>{:else if eloAfter < eloBefore}<span class="down">▼{eloBefore - eloAfter}</span>{/if}
            </p>
          {/if}
          <!-- One concrete next skill. The Elo change above is observed from
               this test; we do not present the model's next increment as a promise. -->
          {#if justMastered}
            <!-- The way on once a course is mastered: another lesson. -->
            <a class="primary link" href={next && (next.free || $isPremium) ? next.href : '/'} on:click={() => track('course_complete_next_clicked', { skill: data.skill.id, next: next?.skillId ?? null })}>{next && (next.free || $isPremium) ? `Learn another lesson: ${next.name}` : 'Learn another lesson'} →</a>
          {:else if setSize && perfected < setSize}
            <!-- The next run comes first; another skill can wait. -->
          {:else if next && (next.free || $isPremium)}
            <a class="primary link" href={next.href} on:click={() => track('next_gain_clicked', { skill: next?.skillId, gain: next?.gain, premium: false })}>Next lesson: {next.name}&nbsp;→</a>
          {:else if next}
            <a class="primary link" href={`/pricing?from=mastery_next_gap&skill=${encodeURIComponent(next.name)}`} on:click={() => track('next_gain_clicked', { skill: next?.skillId, gain: next?.gain, premium: true })}>Train my next weak spot: {next.name}&nbsp;→</a>
            <p class="note">Unlock every gap from your test with Premium</p>
          {:else}
            <a class="primary link" href={journeyHref}>Continue journey</a>
          {/if}
          <a class="text-link" href={lessonHref}>Back to the lesson</a>
          <a class="text-link" href="/" data-sveltekit-reload>Home</a>
        {/if}
      </section>
    </main>
  {/if}
</div>

<style>
  .page { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-anchor: none; background: transparent; color: #eeeae3; font-family: 'Nunito Variable', sans-serif; }
  .wrap { display: grid; place-items: start center; padding: 28px 16px 60px; }
  .card { display: flex; flex-direction: column; gap: 12px; width: min(100%, 520px); padding: 26px; border: 1px solid #263e2f; border-radius: 20px; background: #1e3124; box-sizing: border-box; }
  .eyebrow { color: #b6eb88; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.5rem, 4.4vw, 2rem); letter-spacing: -.02em; line-height: 1.12; outline: none; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .lessons { margin: 0; padding-left: 18px; }
  .lessons a { color: #b6eb88; font-weight: 800; text-decoration: none; }
  .error { color: #f98b8b; }
  .dealing { color: #a8a49c; font-weight: 800; text-align: center; }
  .sk-arena { --stage-size: min(85vh, calc(100vw - 472px)); display: grid; grid-template-columns: var(--stage-size) 440px; width: calc(var(--stage-size) + 440px); margin: 20px auto 0; overflow: hidden; border-radius: 4px; background: #2c4234; }
  .sk-board { box-sizing: border-box; height: var(--stage-size); padding: 30px 0 30px 60px; background: #1e3225; }
  .sk-squares { width: 100%; height: 100%; max-height: 100%; aspect-ratio: 1; margin: auto; background: repeating-conic-gradient(#253c2e 0 25%, #2a4133 0 50%) 0 0 / 25% 25%; animation: sk-pulse 1.2s ease-in-out infinite alternate; }
  .sk-panel { display: flex; align-items: center; justify-content: center; height: var(--stage-size); background: #1f3326; }
  @keyframes sk-pulse { from { opacity: .55; } to { opacity: 1; } }
  @media (max-width: 1000px) {
    .sk-arena { width: min(100%, 480px); grid-template-columns: minmax(0, 1fr); margin: 0 auto; border-radius: 0; }
    .sk-panel { order: 1; height: clamp(250px, 34svh, 290px); }
    .sk-board { order: 2; height: auto; aspect-ratio: 1; padding: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .sk-squares { animation: none; } }
  .chips { display: flex; gap: 6px; }
  .chip-xp { padding: 4px 11px; border-radius: 999px; background: #b6eb88; color: #1e3225; font-weight: 950; font-size: .82rem; }
  .chip-streak { padding: 4px 11px; border-radius: 999px; background: #3a2a12; color: #ffc46b; font-weight: 900; font-size: .82rem; }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #b6eb88; color: #1e3225; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .7; cursor: progress; }
  .secondary { background: #2a4233; color: #d1cdc5; border: 1px solid #2f4736; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  .elo-change { color: #d1cdc5; font-size: 1rem; }
  .elo-change strong { color: #f5f3ee; font-variant-numeric: tabular-nums; }
  .elo-change .up { margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #263e2f; color: #b6eb88; font-size: .8rem; font-weight: 900; }
  .elo-change .down { margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #2e1414; color: #ff7b7b; font-size: .8rem; font-weight: 900; }
  .note { margin: -4px 0 0; color: #8f8b84; font-size: .82rem; text-align: center; }
  .text-link { align-self: center; padding: 4px; color: #8f8b84; font-size: .9rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
  .text-link:hover { color: #d1cdc5; }
  @media (max-width: 640px) {
    .chrome-hide { display: none; }
    .cc-page.course-chrome .sk-arena { width: 100%; }
    .cc-page.course-chrome .sk-panel { height: var(--mobile-panel-height); }
    .cc-page.course-chrome .sk-board { width: var(--mobile-arena-size); height: var(--mobile-arena-size); padding: 0; margin: 0 auto; aspect-ratio: auto; }
  }
</style>
