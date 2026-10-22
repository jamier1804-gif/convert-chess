<script lang="ts">
  import { FREE_WORKOUTS_PER_DAY } from '$lib/limits';
  import { tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser, authLoading, showSignInModal } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { unlockAudio } from '$lib/sound';
  import { track } from '$lib/analytics';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { recordActivity, type ActivityResult } from '$lib/journey/activity';
  import { localYmd } from '$lib/journey/rewards';
  import { REASON_LABEL, VERDICT_LABEL, WORKOUT_MINUTES, verdictFor, type WorkoutPlan } from '$lib/journey/workout';
  import { skillBreakdown, type ExamPositionResult, type SkillScore } from '$lib/exam';
  import { skillById, type LevelId } from '$lib/levels';

  type Phase = 'loading' | 'intro' | 'starting' | 'playing' | 'summary' | 'unavailable';

  let phase: Phase = 'loading';
  let focusLevel: LevelId | null = null;
  let plan: WorkoutPlan | null = null;
  let remaining: number | null = null;
  let sessionId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let skills: SkillScore[] = [];
  let reward: ActivityResult | null = null;
  let error = '';
  let heading: HTMLHeadingElement;
  let loadedFor: string | null | undefined = undefined;

  const skillName = (id: string) => skillById(id)?.skill.name ?? id;
  $: solved = results.filter((result) => result?.passed).length;
  $: doneToday = remaining === 0;

  async function load() {
    phase = 'loading';
    const profile = await loadJourneyProfile(!!$currentUser);
    focusLevel = profile.focusLevel ?? profile.startLevel;
    const response = await authedFetch(`/api/journey/workout?focus=${focusLevel ?? ''}&today=${localYmd()}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) { phase = 'unavailable'; return; }
    const body = await response.json();
    plan = body.plan;
    remaining = body.remaining;
    await show('intro');
  }

  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    void load();
  }

  async function show(next: Phase) {
    phase = next;
    await tick();
    heading?.focus();
  }

  async function start() {
    unlockAudio();
    phase = 'starting';
    error = '';
    const response = await authedFetch('/api/journey/workout', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ focus: focusLevel, today: localYmd() }),
    }).catch(() => null);
    if (!response?.ok) {
      const body = await response?.json().catch(() => null);
      // A 429 also opens the upgrade sheet (via authedFetch).
      const limited = body?.error === 'quota_exceeded';
      error = limited
        ? `You’ve done today’s ${body.limit} free workouts. Premium has no daily limit; or come back tomorrow.`
        : 'The workout couldn’t start just now. Please try again in a minute.';
      if (limited) remaining = 0;
      phase = 'intro';
      return;
    }
    const body = await response.json() as { sessionId: string; plan: WorkoutPlan; positions: SessionPosition[] };
    sessionId = body.sessionId;
    plan = body.plan;
    positions = body.positions;
    results = positions.map(() => null);
    track('workout_started', { total: positions.length, focus: focusLevel });
    phase = 'playing';
  }

  function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[] }>) {
    results = event.detail.results;
    skills = skillBreakdown(positions, results);
    if (remaining !== null) remaining = Math.max(0, remaining - 1);
    track('workout_finished', { solved, total: positions.length });
    if (sessionId) void recordActivity({ kind: 'session', sessionId }).then((result) => { reward = result; });
    void show('summary');
  }
</script>

<svelte:head>
  <title>Today’s workout — ConvertChess</title>
  <meta name="description" content="A five-minute endgame workout picked from your own results: the skills that slipped, the ones due for review, and your current level." />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle="Today’s workout" mobileBackHref="/practice" />

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      {positions}
      {results}
      title="Today’s workout"
      {skillName}
      on:done={onDone}
      on:unavailable={() => (phase = 'unavailable')}
    />
  {:else}
    <main class="wrap">
      <section class="card">
        {#if phase === 'loading'}
          <div class="skeleton" aria-busy="true" aria-label="Loading today’s workout"></div>
        {:else if phase === 'unavailable'}
          <h1 bind:this={heading} tabindex="-1">The workout isn’t available right now</h1>
          <p>We couldn’t reach the server. Nothing was lost; try again in a minute.</p>
          <a class="primary link" href="/">Back to the journey</a>
        {:else if (phase === 'intro' || phase === 'starting') && plan}
          <span class="eyebrow">Today’s endgame workout</span>
          <h1 bind:this={heading} tabindex="-1">{plan.total} positions · about {WORKOUT_MINUTES} minutes</h1>
          <ul class="cats">
            {#each plan.categories as cat}<li><strong>{cat.count}</strong> {cat.label}</li>{/each}
          </ul>
          <ul class="picks" aria-label="Why these skills">
            {#each plan.picks as pick (pick.skillId)}
              <li><span>{skillName(pick.skillId)}</span><em>{REASON_LABEL[pick.reason]}</em></li>
            {/each}
          </ul>
          <p class="small">Picked from your own results: anything that slipped comes back sooner, and skills you’ve proved come back less often.</p>
          {#if error}<p class="error" role="alert">{error}</p>{/if}
          {#if doneToday && !$isPremium}
            <!-- The note above already says it when a start was just refused. -->
            {#if !error}<p class="done">You’ve done today’s {FREE_WORKOUTS_PER_DAY} free workouts. Fresh positions tomorrow, or go unlimited with <a href="/pricing">Premium</a>.</p>{/if}
            <a class="primary link" href="/">Back to the journey</a>
            <a class="secondary link" href="/arcade">Back to Arcade</a>
          {:else}
            <button class="primary" on:click={start} disabled={phase === 'starting'}>{phase === 'starting' ? 'Dealing positions…' : 'Start workout'}</button>
          {/if}
          {#if !$currentUser}<p class="guest">Sign in to earn XP and keep a training streak. <button class="inline" on:click={() => showSignInModal()}>Sign in</button></p>{/if}
        {:else if phase === 'summary'}
          <span class="eyebrow">Workout complete</span>
          <h1 bind:this={heading} tabindex="-1">{solved}/{positions.length} correct</h1>
          {#if reward && (reward.awarded > 0 || reward.current > 0)}
            <div class="chips">
              {#if reward.awarded > 0}<span class="chip-xp">+{reward.awarded} XP</span>{/if}
              {#if reward.current > 0}<span class="chip-streak">{reward.current}-day streak</span>{/if}
            </div>
          {/if}
          <ul class="verdicts">
            {#each skills as entry (entry.skillId)}
              {@const verdict = verdictFor(entry.passed, entry.total)}
              <li class="v-{verdict}"><span>{skillName(entry.skillId)}</span><strong>{VERDICT_LABEL[verdict]}</strong></li>
            {/each}
          </ul>
          <p class="small">Skills that slipped come back sooner in your next workouts.</p>
          <a class="primary link" href="/">Continue journey</a>
          <a class="secondary link" href="/arcade">Back to Arcade</a>
        {/if}
      </section>
    </main>
  {/if}
</div>

<style>
  .page { min-height: 100vh; background: #0b0b09; color: #eeeae3; font-family: Inter, sans-serif; }
  .wrap { display: grid; place-items: start center; padding: 28px 16px 60px; }
  .card { display: flex; flex-direction: column; gap: 12px; width: min(100%, 520px); padding: 26px; border: 1px solid #2c2a25; border-radius: 20px; background: #151410; box-sizing: border-box; }
  .skeleton { height: 260px; border-radius: 14px; background: #1b1a17; }
  .eyebrow { color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.5rem, 4.4vw, 2rem); letter-spacing: -.02em; line-height: 1.12; outline: none; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .small { color: #7f7b74; font-size: .82rem; }
  .cats { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .cats li { padding: 6px 12px; border-radius: 999px; background: #1c3a26; color: #cfeedd; font-size: .84rem; font-weight: 800; }
  .cats strong { color: #fff; }
  .picks, .verdicts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .picks li, .verdicts li { display: flex; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #1d1c18; border: 1px solid #2a2823; font-size: .9rem; }
  .picks em { color: #8f8b84; font-style: normal; font-size: .78rem; font-weight: 800; white-space: nowrap; }
  .v-strong strong { color: #62db84; }
  .v-improving strong { color: #d6d2ca; }
  .v-review strong { color: #f2c94c; }
  .chips { display: flex; gap: 6px; }
  .chip-xp { padding: 4px 11px; border-radius: 999px; background: #62db84; color: #07150a; font-weight: 950; font-size: .82rem; animation: xp-pop .5s .2s cubic-bezier(.2, 1.6, .4, 1) both; }
  .chip-streak { padding: 4px 11px; border-radius: 999px; background: #3a2a12; color: #ffc46b; font-weight: 900; font-size: .82rem; }
  .error { color: #f98b8b; }
  .done { color: #8ce8a6; font-weight: 800; }
  .done a { color: inherit; text-decoration: underline; }
  .guest { color: #82d99a; font-size: .86rem; }
  .inline { padding: 0; border: 0; background: none; color: #62db84; font: inherit; font-weight: 900; text-decoration: underline; cursor: pointer; }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .7; cursor: progress; }
  .secondary { background: #24221e; color: #d1cdc5; border: 1px solid #39362f; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  @keyframes xp-pop { from { opacity: 0; transform: scale(.6); } }
  @media (prefers-reduced-motion: reduce) { .chip-xp { animation: none; } }
</style>
