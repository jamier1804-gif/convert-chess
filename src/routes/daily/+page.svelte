<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { unlockAudio } from '$lib/sound';
  import Icon from '$lib/components/Icon.svelte';
  import { track } from '$lib/analytics';
  import { recordActivity, type ActivityResult } from '$lib/journey/activity';
  import { dailyShareText, formatCountdown, msUntilNextDaily, type DailyStreak } from '$lib/journey/daily';
  import { skillById } from '$lib/levels';
  import { SITE_URL } from '$lib/siteUrl';
  import { celebratePerfectDaily } from '$lib/confetti';
  import { popScore } from '$lib/juice';
  import type { ExamPositionResult } from '$lib/exam';

  type Phase = 'starting' | 'playing' | 'summary' | 'failed' | 'gate';
  let phase: Phase = 'starting';
  let sessionId: string | null = null;
  let number = 0;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let streak: DailyStreak = { current: 0, longest: 0, doneToday: false };
  let community: { played: number; perfectPct: number } | null = null;
  /** Built from the player's weakest skills (they have taken a rating test). */
  let personal = false;
  let reward: ActivityResult | null = null;
  let error = '';
  let heading: HTMLHeadingElement;
  let shareMessage = '';
  let countdown = '';

  $: solvedCount = results.filter((result) => result?.passed).length;
  $: allSolved = positions.length > 0 && solvedCount === positions.length;
  /** The distinct skills missed, in play order. */
  $: missed = [...new Map(positions.flatMap((position, i) => results[i] && !results[i]!.passed ? [[position.skillId, skillById(position.skillId)?.skill] as const] : [])).values()].filter((skill): skill is NonNullable<typeof skill> => !!skill);
  $: weakSpots = [...new Set(positions.map((position) => skillById(position.skillId)?.skill.name).filter((name): name is string => !!name))];
  $: firstMissed = missed[0] ?? null;
  $: lessonHref = firstMissed?.lessons[0] ? `/courses/${firstMissed.lessons[0].courseId}/${firstMissed.lessons[0].lessonId}/learn` : '/';

  async function refreshSummary() {
    const response = await authedFetch('/api/journey/daily', { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) return;
    const body = await response.json();
    streak = body.streak;
    community = body.community;
    personal = !!body.personal;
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
    // The daily is built from a rating test, so it waits for one.
    const info = await authedFetch('/api/journey/daily', { cache: 'no-store' }).catch(() => null);
    if (info?.ok && !(await info.json()).hasTest) {
      track('daily_gate_viewed', {});
      void show('gate');
      return;
    }
    const started = await authedFetch('/api/journey/daily', { method: 'POST' }).catch(() => null);
    if (!started?.ok) {
      error = 'Today’s endgame couldn’t load just now. Please try again in a minute.';
      void show('failed');
      return;
    }
    const body = await started.json() as { sessionId: string; number: number; finished: boolean; personal: boolean };
    sessionId = body.sessionId;
    personal = body.personal;
    number = body.number;
    const exam = await authedFetch(`/api/levels/exam/${body.sessionId}`, { cache: 'no-store' }).catch(() => null);
    if (!exam?.ok) {
      error = 'Today’s endgame couldn’t load just now. Please try again in a minute.';
      void show('failed');
      return;
    }
    const loaded = await exam.json() as { positions: SessionPosition[]; results: (ExamPositionResult | null)[]; finished: boolean };
    positions = loaded.positions;
    results = loaded.results;
    track('daily_started', { number, resumed: loaded.results.some(Boolean) || loaded.finished });
    if (loaded.finished) {
      void refreshSummary();
      void show('summary');
      return;
    }
    phase = 'playing';
    void refreshSummary();
  }

  async function onDone(event: CustomEvent<{ results: (ExamPositionResult | null)[] }>) {
    results = event.detail.results;
    const solved = event.detail.results.filter((result) => result?.passed).length;
    const perfect = event.detail.results.length > 0 && solved === event.detail.results.length;
    popScore(perfect ? 'Clean sweep!' : `${solved}/${event.detail.results.length} solved`, {
      big: true,
      color: perfect ? '#f5c542' : '#62db84',
      ttl: 1250,
    });
    if (perfect) celebratePerfectDaily();
    track('daily_finished', { number, solved, total: positions.length });
    void show('summary');
    if (sessionId) void recordActivity({ kind: 'session', sessionId }).then((result) => { reward = result; });
    await refreshSummary();
  }

  async function share() {
    const text = dailyShareText({ number, results: positions.map((_, i) => !!results[i]?.passed), streak: streak.current, personal });
    const url = `${SITE_URL}/daily?utm_source=daily&utm_medium=share`;
    track('daily_shared', { number, solved: solvedCount });
    try {
      if (navigator.share) await navigator.share({ title: `Daily #${number}`, text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); shareMessage = 'Copied. Paste it anywhere.'; }
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) shareMessage = 'Sharing did not work. Please try again.';
    }
  }

  // Wait for auth so a signed-in player's streak is credited to them.
  let started = false;
  onMount(() => {
    const tickClock = () => { countdown = formatCountdown(msUntilNextDaily()); };
    tickClock();
    const timer = setInterval(tickClock, 60_000);
    const unsubscribe = authLoading.subscribe((loading) => {
      if (loading || started) return;
      started = true;
      void start();
    });
    return () => { clearInterval(timer); unsubscribe(); };
  });
</script>

<svelte:head>
  <title>Daily Endgame — ConvertChess</title>
  <meta name="description" content="One endgame position a day, the same for everyone. Solve it, keep your streak, and see how many others got it." />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle="Daily Endgame" mobileBackHref="/" />

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      {positions}
      {results}
      total={positions.length}
      themeMode="always"
      title={personal ? `Daily #${number} · your weak spots` : `Daily Endgame #${number}`}
      on:done={onDone}
      on:unavailable={() => { error = 'The connection dropped. Nothing was lost; reload to carry on.'; void show('failed'); }}
    />
  {:else if phase === 'starting'}
    <div class="arena" aria-busy="true">
      <div class="board"><div class="board-skeleton"></div></div>
      <div class="panel"><p class="dealing" role="status">Loading today’s endgame…</p></div>
    </div>
  {:else}
    <main class="wrap">
      <section class="card" class:perfect={phase === 'summary' && allSolved}>
        {#if phase === 'gate'}
          <span class="eyebrow">Daily puzzles</span>
          <h1 bind:this={heading} tabindex="-1">Take the Elo test first</h1>
          <p>Your daily puzzles are built from the endgames the test finds you weakest at.</p>
          <a class="primary link" href="/rating-test" on:click={() => track('daily_gate_test_clicked', {})}>Take the Elo test&nbsp;→</a>
          <a class="text-link" href="/">Back to courses</a>
        {:else if phase === 'failed'}
          <h1 bind:this={heading} tabindex="-1">Daily Endgame</h1>
          <p class="error" role="alert">{error}</p>
          <button class="primary" on:click={start}>Try again</button>
        {:else}
          <span class="eyebrow">Daily Endgame #{number}</span>
          <h1 bind:this={heading} tabindex="-1">{allSolved ? 'Clean sweep.' : `${solvedCount} of ${positions.length} solved`}</h1>
          <div class="squares" aria-hidden="true">{#each positions as _, i}<span class:ok={results[i]?.passed}></span>{/each}</div>
          <div class="chips">
            {#if streak.current > 0}<span class="chip-streak"><Icon name="flame" size={14} />{streak.current}-day streak</span>{/if}
            {#if reward && reward.awarded > 0}<span class="chip-xp">+{reward.awarded} XP</span>{/if}
          </div>
          {#if personal}
            <p>Built from your weak spots: <strong>{weakSpots.join(', ')}</strong>. Tomorrow’s adjusts as you improve.</p>
          {:else}
            <p>Everyone gets this set. <a class="inline" href="/rating-test" on:click={() => track('daily_test_nudge_clicked', { number })}>Take the Elo test</a> and your daily will target your weakest endgames.</p>
          {/if}
          {#if community}
            <p class="stat"><strong>{community.perfectPct}%</strong> of {community.played.toLocaleString('en-GB')} players got all three today.</p>
          {/if}
          {#if missed.length}
            <p>You missed <strong>{missed.map((skill) => skill.name).join(', ')}</strong>. The lesson shows the technique in a couple of minutes.</p>
          {/if}
          <button class="primary" type="button" on:click={share}>Share your result</button>
          {#if shareMessage}<p class="note" aria-live="polite">{shareMessage}</p>{/if}
          {#if firstMissed}
            <a class="secondary link" href={lessonHref} on:click={() => track('daily_lesson_clicked', { number, skill: firstMissed?.id })}>Learn {firstMissed.name}</a>
          {/if}
          {#if !$currentUser}
            <button class="secondary" type="button" on:click={() => showSignInModal('daily-streak')}>Create a free account · keep your streak</button>
          {/if}
          <p class="next">Next endgame in {countdown}</p>
          <a class="text-link" href="/">Back to courses</a>
        {/if}
      </section>
    </main>
  {/if}
</div>

<style>
  .page { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-anchor: none; background: #0b0b09; color: #eeeae3; font-family: Inter, sans-serif; }
  .wrap { position:relative;display: grid; place-items: start center; padding: 36px 16px 60px; }
  .wrap::before{content:'';position:absolute;top:-130px;left:50%;width:min(760px,100vw);height:430px;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(245,197,66,.075),transparent 68%);pointer-events:none}
  .card { position:relative;display: flex; flex-direction: column; gap: 12px; width: min(100%, 480px); padding: 28px; overflow:hidden;border: 1px solid #2e2d27; border-radius: 22px; background: linear-gradient(155deg,#181714,#12130f); box-sizing: border-box;box-shadow:0 24px 65px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.025); }
  .card.perfect{border-color:rgba(245,197,66,.4);background:radial-gradient(90% 70% at 0% 0%,rgba(245,197,66,.1),transparent 62%),linear-gradient(155deg,#1b1913,#12130f);box-shadow:0 24px 65px rgba(0,0,0,.34),0 0 42px rgba(245,197,66,.06)}
  .card.perfect::before{content:'';position:absolute;top:0;left:28px;width:84px;height:2px;border-radius:0 0 999px 999px;background:#f5c542;box-shadow:0 0 18px rgba(245,197,66,.7)}
  .eyebrow { color: #f5c542; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.8rem, 5vw, 2.4rem); letter-spacing: -.02em; line-height: 1.1; outline: none; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  p strong { color: #fff; }
  .squares { display: flex; gap: 8px; }
  .squares span { width: 44px; height: 14px; border-radius: 7px; background: #5a2a2a;box-shadow:inset 0 1px 0 rgba(255,255,255,.06);animation:result-pop .35s cubic-bezier(.2,.9,.3,1.3) both }
  .squares span:nth-child(2){animation-delay:.07s}.squares span:nth-child(3){animation-delay:.14s}
  .squares span.ok { background:linear-gradient(180deg,#77e594,#4fc875);box-shadow:0 0 12px rgba(98,219,132,.22),inset 0 1px 0 rgba(255,255,255,.18); }
  .inline { color: #62db84; font-weight: 800; }
  .stat strong { color: #62db84; font-size: 1.15rem; }
  .error { color: #f98b8b; }
  .dealing { color: #a8a49c; font-weight: 800; text-align: center; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip-xp { padding: 5px 12px; border-radius: 999px; background:linear-gradient(180deg,#72e293,#55c879); color: #07150a; font-weight: 950; font-size: .82rem;box-shadow:0 5px 16px rgba(98,219,132,.13) }
  .chip-streak { display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px; border:1px solid rgba(245,197,66,.18);border-radius: 999px; background: #3a2a12; color: #ffc46b; font-weight: 900; font-size: .82rem;box-shadow:0 5px 16px rgba(245,197,66,.08) }
  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { position:relative;overflow:hidden;background:linear-gradient(180deg,#72e293,#55c879); color: #07150a; box-shadow: 0 4px 0 #2b7a45,0 12px 24px rgba(68,204,68,.1);transition:transform .15s,filter .15s,box-shadow .15s }
  .primary:hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:0 5px 0 #2b7a45,0 15px 28px rgba(68,204,68,.16)}
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .secondary { background: transparent; color: #eeeae3; border: 1px solid #39362f; }
  .secondary:hover { border-color: #62db84; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }
  .note { margin: -4px 0 0; color: #8f8b84; font-size: .82rem; text-align: center; }
  .next { color: #8f8b84; font-size: .86rem; text-align: center; }
  .text-link { align-self: center; padding: 4px; color: #8f8b84; font-size: .9rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
  .arena { --stage-size: min(85vh, calc(100vw - 472px)); display: grid; grid-template-columns: var(--stage-size) 440px; width: calc(var(--stage-size) + 440px); margin: 20px auto 0; overflow: hidden; border-radius: 4px; background: #262421; }
  .board { box-sizing: border-box; height: var(--stage-size); padding: 30px 0 30px 60px; background: #161512; }
  .board-skeleton { width: 100%; height: 100%; max-height: 100%; aspect-ratio: 1; margin: auto; background: repeating-conic-gradient(#2a2925 0 25%, #222120 0 50%) 0 0 / 25% 25%; animation: pulse 1.2s ease-in-out infinite alternate; }
  .panel { display: flex; align-items: center; justify-content: center; height: var(--stage-size); background: #181714; }
  @keyframes result-pop{from{opacity:0;transform:scale(.55)}to{opacity:1;transform:scale(1)}}
  @keyframes pulse { from { opacity: .55; } to { opacity: 1; } }
  @media (max-width: 1000px) {
    .arena { width: min(100%, 480px); grid-template-columns: minmax(0, 1fr); margin: 0 auto; border-radius: 0; }
    .panel { order: 1; height: clamp(250px, 34svh, 290px); }
    .board { order: 2; height: auto; aspect-ratio: 1; padding: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .board-skeleton,.squares span { animation: none; }.primary:hover{transform:none} }
</style>
