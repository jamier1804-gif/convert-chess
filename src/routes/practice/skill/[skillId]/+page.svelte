<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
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
  import { MASTERY_RULES } from '$lib/journey/config';
  import { SKILL_STATE_LABEL, skillStatus, type SkillStatus } from '$lib/journey/mastery';
  import type { ExamPositionResult } from '$lib/exam';

  export let data: {
    skill: { id: string; name: string; practisable: boolean };
    level: { id: number; label: string; name: string };
    lessons: { title: string; href: string }[];
  };

  // No intro card: the test is opened from the lesson's "Mastery Test" card,
  // so it deals positions straight away. 'failed' shows why it couldn't start.
  type Phase = 'starting' | 'failed' | 'playing' | 'summary' | 'unavailable';
  let phase: Phase = 'starting';
  let sessionId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let reward: ActivityResult | null = null;
  let status: SkillStatus | null = null;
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

  $: solved = results.filter((result) => result?.passed).length;
  // A perfect round right after misses (e.g. from the rating test) is still
  // 'needs review' by the recent-accuracy rule; don't scold it.
  $: cleanRound = positions.length > 0 && solved === positions.length;
  $: journeyHref = `/#chapter-${data.level.id}`;
  $: lessonHref = data.lessons[0]?.href ?? journeyHref;

  // Wait for auth so a signed-in player's session is credited to them.
  let autoStarted = false;
  onMount(() => authLoading.subscribe((loading) => {
    if (loading || autoStarted || !data.skill.practisable) return;
    autoStarted = true;
    void start();
  }));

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
        ? `You’ve used today’s ${body.limit} free Mastery Tests. Premium practises without a daily limit; or come back tomorrow.`
        : 'Practice couldn’t start just now. Please try again in a minute.';
      void show('failed');
      return;
    }
    const body = await response.json() as { sessionId: string; positions: SessionPosition[] };
    sessionId = body.sessionId;
    positions = body.positions;
    results = positions.map(() => null);
    reward = null;
    status = null;
    track('skill_practice_started', { skill: data.skill.id });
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
    track('skill_practice_finished', { skill: data.skill.id, solved, total: positions.length });
    void show('summary');
    if (sessionId) void recordActivity({ kind: 'session', sessionId }).then((result) => { reward = result; });
    const server = await fetchServerJourney();
    if (!server.partial) {
      eloAfter = estimateEndgameElo(inputsOf(server))?.elo ?? null;
      next = nextGain(inputsOf(server), [data.skill.id]);
      track('skill_practice_elo', { skill: data.skill.id, before: eloBefore, after: eloAfter, next: next?.skillId ?? null, nextGain: next?.gain ?? null });
    }
    status = skillStatus({
      lessonsTotal: 0, lessonsDone: 0, measurable: true,
      evidence: server.evidence.filter((item) => item.skillId === data.skill.id),
    });
  }
</script>

<svelte:head>
  <title>Practise {data.skill.name} — ConvertChess</title>
  <meta name="description" content={`Prove your ${data.skill.name.toLowerCase()} technique on positions checked against the tablebase.`} />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle={data.skill.name} mobileBackHref={journeyHref} />

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      {positions}
      {results}
      title={`Mastery Test · ${data.skill.name}`}
      skillName={() => data.skill.name}
      on:done={onDone}
      on:unavailable={() => (phase = 'unavailable')}
    />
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
          <h1 bind:this={heading} tabindex="-1">{solved}/{positions.length} solved</h1>
          {#if reward && (reward.awarded > 0 || reward.current > 0)}
            <div class="chips">
              {#if reward.awarded > 0}<span class="chip-xp">+{reward.awarded} XP</span>{/if}
              {#if reward.current > 0}<span class="chip-streak">{reward.current}-day streak</span>{/if}
            </div>
          {/if}
          {#if eloBefore !== null && eloAfter !== null}
            <p class="elo-change">
              Your endgame Elo: <strong>{ratingLabel(eloBefore)} → {ratingLabel(eloAfter)}</strong>
              {#if eloAfter > eloBefore}<span class="up">▲{eloAfter - eloBefore}</span>{:else if eloAfter < eloBefore}<span class="down">▼{eloBefore - eloAfter}</span>{/if}
            </p>
          {/if}
          {#if next}
            {#if next.free || $isPremium}
              <a class="next-gain" href={next.href} on:click={() => track('next_gain_clicked', { skill: next?.skillId, gain: next?.gain, premium: false })}>Next: <strong>+{next.gain}</strong> from {next.name}&nbsp;→</a>
            {:else}
              <p class="next-gain">Your next <strong>+{next.gain}</strong> is {next.name}, a Premium lesson. <a href="/pricing?from=mastery_next_gain" on:click={() => track('next_gain_clicked', { skill: next?.skillId, gain: next?.gain, premium: true })}>Try it free for 7 days&nbsp;→</a></p>
            {/if}
          {/if}
          {#if status}
            <div class="mastery" class:mastered={status.state === 'mastered'} class:review={status.state === 'needs_review'}>
              <strong>{data.skill.name} · {cleanRound && status.state === 'needs_review' ? 'Almost mastered' : SKILL_STATE_LABEL[status.state]}</strong>
              <div class="bar" role="progressbar" aria-label="Positions proved towards mastery" aria-valuemin="0" aria-valuemax={MASTERY_RULES.distinctPositionsToMaster} aria-valuenow={Math.min(status.distinctSolved, MASTERY_RULES.distinctPositionsToMaster)}>
                <span style:width={`${Math.min(1, status.distinctSolved / MASTERY_RULES.distinctPositionsToMaster) * 100}%`}></span>
              </div>
              <span class="sub">
                {#if status.state === 'mastered'}Proved on {status.distinctSolved} different positions.
                {:else if status.state === 'needs_review' && cleanRound}Clean round. One more like it and it’s mastered.
                {:else if status.state === 'needs_review'}Recent attempts slipped. Another round will bring it back.
                {:else}{Math.min(status.distinctSolved, MASTERY_RULES.distinctPositionsToMaster)} of {MASTERY_RULES.distinctPositionsToMaster} different positions proved.{/if}
              </span>
            </div>
          {/if}
          <a class="primary link" href={journeyHref}>Continue journey</a>
          <button class="secondary" on:click={start}>Practise again</button>
          <a class="secondary link" href={lessonHref}>Back to the lesson</a>
        {/if}
      </section>
    </main>
  {/if}
</div>

<style>
  .page { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-anchor: none; background: #0b0b09; color: #eeeae3; font-family: Inter, sans-serif; }
  .wrap { display: grid; place-items: start center; padding: 28px 16px 60px; }
  .card { display: flex; flex-direction: column; gap: 12px; width: min(100%, 520px); padding: 26px; border: 1px solid #2c2a25; border-radius: 20px; background: #151410; box-sizing: border-box; }
  .eyebrow { color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.5rem, 4.4vw, 2rem); letter-spacing: -.02em; line-height: 1.12; outline: none; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .lessons { margin: 0; padding-left: 18px; }
  .lessons a { color: #62db84; font-weight: 800; text-decoration: none; }
  .error { color: #f98b8b; }
  .dealing { color: #a8a49c; font-weight: 800; text-align: center; }
  .chips { display: flex; gap: 6px; }
  .chip-xp { padding: 4px 11px; border-radius: 999px; background: #62db84; color: #07150a; font-weight: 950; font-size: .82rem; }
  .chip-streak { padding: 4px 11px; border-radius: 999px; background: #3a2a12; color: #ffc46b; font-weight: 900; font-size: .82rem; }
  .mastery { display: flex; flex-direction: column; gap: 8px; padding: 14px; border: 1px solid #2d6b3d; border-radius: 14px; background: #111a13; }
  .mastery.mastered { border-color: #5c4a17; background: #1c170b; }
  .mastery.review { border-color: #5a4520; }
  .mastery strong { color: #f5f3ee; }
  .bar { height: 8px; border-radius: 999px; background: #1f1e1a; overflow: hidden; }
  .bar span { display: block; height: 100%; background: #62db84; transition: width .6s cubic-bezier(.2, .8, .2, 1); }
  .mastered .bar span { background: #f2c94c; }
  .sub { color: #a8a49c; font-size: .84rem; }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .primary:disabled { opacity: .7; cursor: progress; }
  .secondary { background: #24221e; color: #d1cdc5; border: 1px solid #39362f; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  @media (prefers-reduced-motion: reduce) { .bar span { transition: none; } }
  .elo-change { color: #d1cdc5; font-size: 1rem; }
  .elo-change strong { color: #f5f3ee; font-variant-numeric: tabular-nums; }
  .elo-change .up { margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #132a19; color: #7fdc84; font-size: .8rem; font-weight: 900; }
  .elo-change .down { margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #2e1414; color: #ff7b7b; font-size: .8rem; font-weight: 900; }
  .next-gain { display: block; padding: 12px 14px; border: 1px solid rgba(98,219,132,.35); border-radius: 12px; background: #122018; color: #cfe8d3; font-size: .92rem; line-height: 1.45; text-decoration: none; }
  .next-gain strong { color: #62db84; }
  .next-gain a { color: #62db84; font-weight: 800; text-decoration: none; white-space: nowrap; }
</style>
