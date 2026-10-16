<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { currentUser, signInWithEmail, signInWithGoogle } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { unlockAudio } from '$lib/sound';
  import { track } from '$lib/analytics';
  import { USERNAME_RE } from '$lib/import';
  import { ONBOARDING_STORAGE_KEY } from '$lib/onboarding';
  import { RATING_BANDS, RATING_SOURCES, recommendedStartLevel, type RatingSource, type RatingType } from '$lib/journey/startLevel';
  import { placementOutcome, type PlacementLevelResult, type PlacementOutcome } from '$lib/journey/placement';
  import { updateJourneyProfile } from '$lib/journey/profileStore';
  import { recordActivity } from '$lib/journey/activity';
  import type { PlacementSummary } from '$lib/journey/profile';
  import { LEVEL_DISCLAIMER, levelById, levelsWithContent, skillById, topContentLevel, type LevelId } from '$lib/levels';
  import type { ExamPositionResult } from '$lib/exam';
  import '$lib/styles/theme.css';

  type Step = 'rating' | 'recommend' | 'placing' | 'result' | 'choose' | 'account';

  const TYPES: { id: RatingType; label: string }[] = [
    { id: 'rapid', label: 'Rapid' },
    { id: 'blitz', label: 'Blitz' },
    { id: 'classical', label: 'Classical' },
  ];
  const contentLevels = levelsWithContent();
  const top = topContentLevel();

  let step: Step = 'rating';
  let heading: HTMLHeadingElement;
  let source: RatingSource | null = null;
  let ratingType: RatingType | null = null;
  let band: number | null = null;
  let exact = '';
  /** Arrived to create an account (from a scan report or the pricing page). */
  let accountIntent = false;

  // Placement
  let sessionId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let placementLevelIds: LevelId[] = [];
  let outcome: PlacementOutcome | null = null;
  let placementError = '';
  let placementLoading = false;

  // Account step (scan / pricing arrivals only)
  let email = '';
  let emailError = '';
  let emailSent = false;
  let authBusy = false;

  $: exactNumber = /^\d{3,4}$/.test(exact.trim()) ? Number(exact.trim()) : null;
  $: exactInvalid = exact.trim() !== '' && (exactNumber === null || exactNumber < 100 || exactNumber > 3500);
  $: rating = source === 'unknown' ? null : (exactNumber && !exactInvalid ? exactNumber : band);
  $: canContinue = source === 'unknown' || rating !== null;
  $: suggested = recommendedStartLevel(rating);
  $: suggestedLevel = levelById(suggested)!;
  $: highRating = rating !== null && rating >= 2000;

  async function go(next: Step) {
    step = next;
    await tick();
    heading?.focus();
  }

  function chooseSource(id: RatingSource) {
    source = id;
    if (id === 'unknown') { band = null; exact = ''; ratingType = null; }
    if (id === 'fide' && !ratingType) ratingType = 'classical';
  }

  function continueFromRating() {
    track('onboarding_step_completed', { step: 'rating', source, rating_type: ratingType, rating, exact: exactNumber !== null });
    void go('recommend');
  }

  async function finish(level: LevelId, how: 'suggested' | 'placement' | 'chosen', placement: PlacementSummary | null = null) {
    await updateJourneyProfile({
      ratingValue: rating,
      ratingSource: source ?? 'unknown',
      ratingType: source === 'unknown' ? null : ratingType,
      startLevel: level,
      focusLevel: level,
      ...(placement ? { placement } : {}),
      onboardedAt: new Date().toISOString(),
    }, !!$currentUser);
    track('onboarding_completed', { start_level: level, how, rating, source });
    if (accountIntent && !$currentUser) { void go('account'); return; }
    await goto(accountIntent ? '/onboarding/complete' : `/journey#chapter-${level}`);
  }

  async function startPlacement() {
    unlockAudio();
    placementLoading = true;
    placementError = '';
    const response = await authedFetch('/api/journey/placement', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ level: suggested }),
    }).catch(() => null);
    placementLoading = false;
    if (!response?.ok) {
      placementError = response?.status === 429
        ? 'You’ve taken a few placement checks today. Choose a level for now; you can always switch later.'
        : 'The placement check isn’t available right now. Choose a level for now; you can always switch later.';
      return;
    }
    const body = await response.json() as { sessionId: string; levels: LevelId[]; positions: SessionPosition[] };
    sessionId = body.sessionId;
    positions = body.positions;
    placementLevelIds = body.levels;
    results = positions.map(() => null);
    track('placement_started', { levels: body.levels.join(',') });
    void go('placing');
  }

  function levelOf(skillId: string): LevelId | null {
    return skillById(skillId)?.level.id ?? null;
  }

  function onPlacementDone(event: CustomEvent<{ results: (ExamPositionResult | null)[] }>) {
    results = event.detail.results;
    const perLevel: PlacementLevelResult[] = placementLevelIds.map((level) => {
      const mine = positions.filter((position) => levelOf(position.skillId) === level);
      return { level, total: mine.length, passed: mine.filter((position) => results[position.index]?.passed).length };
    });
    outcome = placementOutcome(perLevel);
    if (sessionId) void recordActivity({ kind: 'session', sessionId });
    track('placement_finished', { recommended: outcome.recommended, results: perLevel.map((r) => `${r.level}:${r.passed}/${r.total}`).join(',') });
    void go('result');
  }

  function placementSummary(): PlacementSummary | null {
    if (!outcome) return null;
    return {
      levels: placementLevelIds.map((level) => {
        const mine = positions.filter((position) => levelOf(position.skillId) === level);
        return { level, total: mine.length, passed: mine.filter((position) => results[position.index]?.passed).length };
      }),
      recommended: outcome.recommended,
      at: new Date().toISOString(),
    };
  }

  async function google() {
    authBusy = true;
    track('authentication_prompted', { trigger: 'onboarding_plan', provider: 'google' });
    const { error } = await signInWithGoogle();
    if (error) emailError = 'Couldn’t reach Google sign-in. Try again or use email.';
    authBusy = false;
  }

  async function submitEmail() {
    if (!email.includes('@')) { emailError = 'Enter a valid email address.'; return; }
    authBusy = true;
    emailError = '';
    track('authentication_prompted', { trigger: 'onboarding_plan', provider: 'email' });
    const { error } = await signInWithEmail(email.trim());
    authBusy = false;
    if (error) emailError = error;
    else emailSent = true;
  }

  // Signing in from the account step returns here; carry on to save everything.
  $: if ($currentUser && step === 'account') void goto('/onboarding/complete');

  onMount(() => {
    const params = new URLSearchParams(location.search);
    const from = params.get('source');
    accountIntent = from === 'scan' || from === 'pricing';
    if (from === 'scan') {
      const reportId = params.get('report') ?? '';
      if (/^[0-9a-f-]{36}$/i.test(reportId)) {
        try { sessionStorage.setItem('cc_pending_scan_report', reportId); } catch { /* storage unavailable */ }
      }
      const username = params.get('username') ?? '';
      const platform = params.get('platform');
      if (USERNAME_RE.test(username) && (platform === 'lichess' || platform === 'chesscom')) {
        try { localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({ version: 2, platform, username })); } catch { /* optional */ }
        source = platform;
      }
    }
    track('onboarding_started', { source: from ?? 'direct' });
  });
</script>

<svelte:head>
  <title>Find your starting level — ConvertChess</title>
  <meta name="description" content="Tell us roughly how you play and ConvertChess recommends where to start your endgame journey. Optional quick placement check." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

{#if step === 'placing' && sessionId}
  <div class="placing-head">
    <h1 bind:this={heading} tabindex="-1">Placement check</h1>
    <p>{positions.length} positions from Levels {placementLevelIds.map((id) => levelById(id)?.label).join(' and ')}. Do your best; there’s no score to keep.</p>
    <button type="button" class="text-btn" on:click={() => go('choose')}>Stop and choose my own level</button>
  </div>
  <SessionPlayer
    {sessionId}
    {positions}
    {results}
    title="Placement"
    showScore={false}
    skillName={(id) => skillById(id)?.skill.name ?? ''}
    on:done={onPlacementDone}
    on:unavailable={() => { placementError = 'The placement check stopped working. Choose a level for now; you can always switch later.'; void go('choose'); }}
  />
{:else}
  <main class="shell">
    <section class="card">
      {#if step === 'rating'}
        <span class="eyebrow">Welcome to ConvertChess</span>
        <h1 bind:this={heading} tabindex="-1">Learn the endgames that matter at your level.</h1>
        <p class="lead">Roughly how strong are you? We’ll suggest where to start. You can go anywhere later.</p>

        <fieldset>
          <legend>Where’s your rating from?</legend>
          <div class="chips">
            {#each RATING_SOURCES as option}
              <button type="button" class:selected={source === option.id} aria-pressed={source === option.id} on:click={() => chooseSource(option.id)}>{option.label}</button>
            {/each}
          </div>
        </fieldset>

        {#if source && source !== 'unknown'}
          <fieldset>
            <legend>Which rating? <span class="optional">optional</span></legend>
            <div class="chips">
              {#each TYPES as option}
                <button type="button" class:selected={ratingType === option.id} aria-pressed={ratingType === option.id} on:click={() => (ratingType = ratingType === option.id ? null : option.id)}>{option.label}</button>
              {/each}
            </div>
          </fieldset>

          <fieldset>
            <legend>Your rating</legend>
            <div class="bands">
              {#each RATING_BANDS as option}
                <button type="button" class:selected={band === option.value && !exactNumber} aria-pressed={band === option.value && !exactNumber} on:click={() => { band = option.value; exact = ''; }}>{option.label}</button>
              {/each}
            </div>
            <label class="exact" for="exact-rating">Or type it exactly
              <input id="exact-rating" inputmode="numeric" autocomplete="off" placeholder="e.g. 1450" maxlength="4" bind:value={exact} aria-invalid={exactInvalid} />
            </label>
            {#if exactInvalid}<p class="error" role="alert">Enter a rating between 100 and 3500.</p>{/if}
          </fieldset>
        {/if}

        <button class="primary" disabled={!canContinue} on:click={continueFromRating}>Continue</button>
      {:else if step === 'recommend'}
        <span class="eyebrow">Suggested starting point</span>
        <h1 bind:this={heading} tabindex="-1">Level {suggestedLevel.label} · {suggestedLevel.name}</h1>
        <p class="lead">
          {#if rating === null}
            Without a rating we start at the beginning. A quick check can place you higher.
          {:else}
            A guess from your {RATING_SOURCES.find((s) => s.id === source)?.label} rating. Ratings vary between sites and time controls, so treat it as a starting point, not a verdict.
          {/if}
        </p>
        {#if highRating}
          <p class="note">Level {top.label} is our most advanced chapter so far. Expert technique is being written.</p>
        {/if}

        <div class="choice-stack">
          <button class="option primary-option" disabled={placementLoading} on:click={startPlacement}>
            <strong>{placementLoading ? 'Dealing positions…' : 'Find my endgame level'}</strong>
            <span>A few quick positions to find the right starting point.</span>
          </button>
          <button class="option" on:click={() => finish(suggested, 'suggested')}>
            <strong>Start at Level {suggestedLevel.label}</strong>
            <span>Go straight to the suggested chapter.</span>
          </button>
          <button class="option" on:click={() => go('choose')}>
            <strong>Skip — I’ll choose my own level</strong>
            <span>See every chapter and pick one.</span>
          </button>
        </div>
        {#if placementError}<p class="error" role="alert">{placementError}</p>{/if}
        <p class="aside">Want a more personalised starting point? <a href="/#scan">Check your recent games</a>.</p>
        <button type="button" class="text-btn" on:click={() => go('rating')}>Back</button>
      {:else if step === 'result' && outcome}
        {@const recommended = levelById(outcome.recommended)!}
        <span class="eyebrow">Placement result</span>
        <h1 bind:this={heading} tabindex="-1">Recommended: Level {recommended.label}</h1>
        <p class="lead">{outcome.reason}</p>
        <ul class="scores">
          {#each placementSummary()?.levels ?? [] as entry}
            <li><span>Level {levelById(entry.level)?.label} · {levelById(entry.level)?.name}</span><strong>{entry.passed}/{entry.total}</strong></li>
          {/each}
        </ul>
        <p class="note">A short check, not a rating. Nothing here counts as passing a level; only exams do that.</p>
        <button class="primary" on:click={() => finish(outcome!.recommended, 'placement', placementSummary())}>Start my journey</button>
        <button type="button" class="secondary" on:click={() => go('choose')}>Explore other levels</button>
      {:else if step === 'choose'}
        <span class="eyebrow">Choose your level</span>
        <h1 bind:this={heading} tabindex="-1">Where do you want to start?</h1>
        <p class="lead">Every chapter is open. You can switch any time from the journey.</p>
        {#if placementError}<p class="error" role="alert">{placementError}</p>{/if}
        <div class="levels">
          {#each contentLevels as level (level.id)}
            <button class="level" class:suggested={level.id === (outcome?.recommended ?? suggested)} on:click={() => finish(level.id, 'chosen', placementSummary())}>
              <span class="num">{level.label}</span>
              <span class="body"><strong>{level.name}</strong><span>{level.tagline}</span></span>
              {#if level.id === (outcome?.recommended ?? suggested)}<span class="tag">Suggested</span>{/if}
            </button>
          {/each}
        </div>
        <p class="note">Level 2000+ is being written. {LEVEL_DISCLAIMER}</p>
      {:else if step === 'account'}
        <span class="eyebrow">Almost there</span>
        <h1 bind:this={heading} tabindex="-1">Save your journey to an account.</h1>
        <p class="lead">Keep your progress on every device. Free, no card required.</p>
        {#if emailSent}
          <p class="sent">Check your inbox — we sent a sign-in link to <strong>{email}</strong>.</p>
        {:else}
          <button class="google" disabled={authBusy} on:click={google}>Continue with Google</button>
          <div class="divider"><span>or</span></div>
          <div class="email-row">
            <input type="email" autocomplete="email" placeholder="you@example.com" aria-label="Email" bind:value={email} />
            <button disabled={authBusy} on:click={submitEmail}>Send me a sign-in link</button>
          </div>
          {#if emailError}<p class="error" role="alert">{emailError}</p>{/if}
        {/if}
        <p class="legal">By continuing you agree to the <a href="/terms">Terms</a> and acknowledge the <a href="/privacy">Privacy Policy</a>. We’ll send a welcome email and at most one practice reminder; unsubscribe anytime.</p>
        <a class="text-btn link" href="/journey">Skip for now — go to my journey</a>
      {/if}
    </section>
  </main>
{/if}

<style>
  .shell { min-height: calc(100vh - 58px); padding: 28px 16px 64px; background: #0a0a09; color: #eeeae3; font-family: Inter, sans-serif; }
  .card { display: flex; flex-direction: column; gap: 14px; max-width: 560px; margin: 0 auto; }
  .eyebrow { color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; color: #f5f3ee; font-size: clamp(1.8rem, 6vw, 2.6rem); line-height: 1.06; letter-spacing: -.03em; outline: none; }
  .lead { margin: 0; color: #b5b1a8; font-size: 1rem; line-height: 1.55; }
  fieldset { margin: 6px 0 0; padding: 0; border: 0; }
  legend { margin-bottom: 9px; padding: 0; color: #d6d2ca; font-size: .86rem; font-weight: 800; }
  .optional { color: #6f6b64; font-weight: 700; }
  .chips, .bands { display: flex; flex-wrap: wrap; gap: 8px; }
  .bands { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); }
  .chips button, .bands button {
    padding: 11px 14px; border: 1px solid #302e29; border-radius: 12px; background: #151410; color: #eeeae3;
    font: inherit; font-size: .92rem; font-weight: 800; cursor: pointer; font-variant-numeric: tabular-nums;
  }
  .chips button:hover, .bands button:hover { border-color: #46433b; }
  .chips button.selected, .bands button.selected { border-color: #62db84; background: #142018; color: #f5f3ee; box-shadow: inset 0 0 0 1px #62db84; }
  .exact { display: flex; align-items: center; gap: 10px; margin-top: 10px; color: #8f8b84; font-size: .84rem; font-weight: 700; }
  .exact input { width: 110px; padding: 10px 12px; border: 1px solid #34322d; border-radius: 10px; background: #151410; color: #fff; font: inherit; font-variant-numeric: tabular-nums; }
  input:focus-visible { outline: 2px solid #62db84; outline-offset: 1px; }
  .error { margin: 0; color: #f98b8b; font-size: .86rem; line-height: 1.45; }
  .note { margin: 0; color: #8f8b84; font-size: .82rem; line-height: 1.5; }
  .aside { margin: 4px 0 0; color: #a8a49c; font-size: .88rem; }
  .aside a { color: #62db84; font-weight: 800; }

  .primary, .secondary, .google { box-sizing: border-box; width: 100%; padding: 15px; border: 0; border-radius: 14px; font: inherit; font-size: 1rem; font-weight: 950; cursor: pointer; text-align: center; }
  .primary { margin-top: 8px; background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; transform: none; }
  .secondary { background: #1d1c18; color: #d6d2ca; border: 1px solid #34322d; }
  .google { background: #f5f4f0; color: #181714; }
  .primary:focus-visible, .secondary:focus-visible, .google:focus-visible, .option:focus-visible, .level:focus-visible, .chips button:focus-visible, .bands button:focus-visible, .text-btn:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .text-btn { align-self: center; padding: 8px; border: 0; background: none; color: #8f8b84; font: inherit; font-size: .88rem; font-weight: 800; cursor: pointer; }
  .text-btn.link { text-decoration: none; text-align: center; }

  .choice-stack { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
  .option { display: flex; flex-direction: column; gap: 3px; padding: 16px 18px; border: 1px solid #302e29; border-radius: 16px; background: #151410; color: #eeeae3; font: inherit; text-align: left; cursor: pointer; }
  .option:hover { border-color: #46433b; }
  .option strong { font-size: 1.02rem; }
  .option span { color: #8f8b84; font-size: .86rem; }
  .primary-option { border-color: #2d6b3d; background: #111a13; box-shadow: 0 4px 0 #1b3a24; }
  .primary-option strong { color: #8ce8a6; }
  .option:disabled { opacity: .7; cursor: progress; }

  .scores { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .scores li { display: flex; justify-content: space-between; gap: 10px; padding: 11px 14px; border-radius: 12px; background: #151410; border: 1px solid #24221e; color: #d6d2ca; font-size: .9rem; }
  .scores strong { color: #f5f3ee; font-variant-numeric: tabular-nums; }

  .levels { display: flex; flex-direction: column; gap: 8px; }
  .level { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border: 1px solid #302e29; border-radius: 16px; background: #151410; color: #eeeae3; font: inherit; text-align: left; cursor: pointer; }
  .level:hover { border-color: #46433b; }
  .level.suggested { border-color: #2d6b3d; background: #111a13; }
  .num { min-width: 52px; color: #62db84; font-size: 1.2rem; font-weight: 950; font-variant-numeric: tabular-nums; }
  .body { display: flex; flex: 1; flex-direction: column; gap: 2px; }
  .body span { color: #8f8b84; font-size: .84rem; line-height: 1.4; }
  .tag { padding: 3px 9px; border-radius: 999px; background: #62db84; color: #07150a; font-size: .66rem; font-weight: 950; text-transform: uppercase; letter-spacing: .06em; }

  .divider { display: flex; align-items: center; gap: 12px; color: #6f6b64; }
  .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: #34322d; }
  .email-row { display: flex; gap: 9px; }
  .email-row input { flex: 1; box-sizing: border-box; padding: 13px; border: 1px solid #34322d; border-radius: 11px; background: #151410; color: #fff; font: inherit; }
  .email-row button { padding: 0 15px; border: 0; border-radius: 11px; background: #62db84; color: #07140a; font: inherit; font-weight: 850; cursor: pointer; }
  .sent { margin: 0; padding: 13px; border-radius: 10px; background: #1a2b1e; color: #ccebd4; }
  .legal { margin: 0; color: #77736c; font-size: .78rem; line-height: 1.5; }
  .legal a { color: #aaa69e; }

  .placing-head { max-width: 1080px; margin: 0 auto; padding: 20px 16px 0; color: #eeeae3; font-family: Inter, sans-serif; }
  .placing-head h1 { font-size: 1.5rem; }
  .placing-head p { margin: 6px 0 0; color: #a8a49c; font-size: .9rem; }
  .placing-head .text-btn { padding: 6px 0; }

  @media (max-width: 560px) {
    .email-row { flex-direction: column; }
    .email-row button { padding: 13px; }
  }
</style>
