<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import type { ExamPositionResult } from '$lib/exam';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser } from '$lib/stores/auth';
  import { unlockAudio } from '$lib/sound';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { promptSignup } from '$lib/signupPrompt';
  import { celebrateLessonComplete } from '$lib/confetti';
  import { countdownText, squaresOf } from '$lib/dailyEndgame';
  import { dailyShareImage } from '$lib/dailyShareImage';
  import type { DailyResult } from '$lib/server/dailyEndgame';

  type Phase = 'loading' | 'ready' | 'starting' | 'playing' | 'done' | 'unavailable';
  interface State {
    number: number;
    status: 'ready' | 'playing' | 'done';
    msToNext: number;
    sessionId?: string;
    positions?: SessionPosition[];
    result?: DailyResult;
  }

  let phase: Phase = 'loading';
  let number = 0;
  let sessionId: string | null = null;
  let positions: SessionPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let result: DailyResult | null = null;
  let heading: HTMLHeadingElement;
  let error = '';
  let copied = false;
  // When tomorrow's position opens, and a clock that counts down to it.
  let opensAt = Date.now();
  let now = Date.now();
  $: remaining = Math.max(0, opensAt - now);

  const hasWon = () => !!result?.outcome.won;

  function apply(state: State) {
    number = state.number;
    opensAt = Date.now() + state.msToNext;
    if (state.status === 'playing' && state.sessionId && state.positions) {
      sessionId = state.sessionId;
      positions = state.positions;
      results = state.positions.map(() => null);
      phase = 'playing';
    } else if (state.status === 'done' && state.result) {
      result = state.result;
      phase = 'done';
    } else {
      phase = 'ready';
    }
  }

  async function load() {
    const response = await authedFetch('/api/daily').catch(() => null);
    if (!response?.ok) { phase = 'unavailable'; return; }
    const state = (await response.json()) as State;
    apply(state);
    if (phase === 'ready') countStepOnce('daily_viewed');
    await tick();
    heading?.focus({ preventScroll: true });
  }

  async function start() {
    unlockAudio();
    error = '';
    phase = 'starting';
    const response = await authedFetch('/api/daily', { method: 'POST' }).catch(() => null);
    if (!response?.ok) {
      error = response?.status === 429 ? 'Too many tries just now. Give it a minute.' : 'Today’s endgame couldn’t start. Please try again in a minute.';
      phase = 'ready';
      return;
    }
    countStep('daily_started');
    track('daily_started', { number });
    apply((await response.json()) as State);
  }

  async function onDone() {
    // The server has graded it; its result card carries the ranking and the share text.
    const response = await authedFetch('/api/daily').catch(() => null);
    if (!response?.ok) { phase = 'unavailable'; return; }
    apply((await response.json()) as State);
    if (phase !== 'done' || !result) return;
    countStep('daily_finished');
    track('daily_finished', { number, won: result.outcome.won, moves: result.outcome.moves, best: result.outcome.best });
    if (result.outcome.won) celebrateLessonComplete();
    if (!$currentUser) promptSignup('daily-streak', 'daily_finished', { delayMs: 2200 });
    await tick();
    heading?.focus({ preventScroll: true });
  }

  async function share() {
    if (!result) return;
    countStep('daily_shared');
    track('daily_shared', { number });
    try {
      // A phone shares the neon picture (and the plain text beside it); elsewhere, the text.
      const blob = await dailyShareImage({ number, outcome: result.outcome, beat: result.beat, streak: result.streak });
      const file = blob ? new File([blob], `convertchess-daily-${number}.png`, { type: 'image/png' }) : null;
      if (file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: result.share });
        return;
      }
      if (typeof navigator.share === 'function') { await navigator.share({ text: result.share }); return; }
    } catch (cause) {
      if ((cause as { name?: string })?.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(result.share);
      copied = true;
      setTimeout(() => (copied = false), 2200);
    } catch {
      error = 'Couldn’t copy. Select the result and copy it by hand.';
    }
  }

  $: squares = result ? squaresOf(result.outcome) : [];

  onMount(() => {
    const tick = setInterval(() => (now = Date.now()), 30_000);
    const stop = authLoading.subscribe((loading) => {
      if (loading) return;
      queueMicrotask(() => stop());
      void load();
    });
    return () => clearInterval(tick);
  });
</script>

<svelte:head>
  <title>Daily Endgame — ConvertChess</title>
  <meta name="description" content="One winning endgame a day, the same for everyone. Convert it against Maia in as few moves as you can, then share your result." />
  <meta property="og:title" content="ConvertChess Daily Endgame" />
  <meta property="og:description" content="One winning endgame a day. One attempt. Can you convert it?" />
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle="Daily Endgame" mobileBackHref="/arcade" />

  {#if phase === 'playing' && sessionId}
    <SessionPlayer
      {sessionId}
      {positions}
      {results}
      title={`Daily Endgame #${number}`}
      showScore={false}
      themeMode="after"
      dailyChallenge={{ number }}
      on:done={onDone}
      on:unavailable={() => (phase = 'unavailable')}
    />
  {:else if phase === 'loading' || phase === 'starting'}
    <div class="dl-arena" aria-busy="true">
      <div class="dl-board"><div class="dl-squares"></div></div>
      <div class="dl-panel"><p class="dealing" role="status">{phase === 'starting' ? 'Setting up today’s endgame…' : 'Loading…'}</p></div>
    </div>
  {:else}
    <main class="wrap">
      <section class="card">
        {#if phase === 'ready'}
          <span class="eyebrow">Daily Endgame #{number}</span>
          <h1 bind:this={heading} tabindex="-1">You’re winning. Can you convert it?</h1>
          <p>One position, the same for everyone today. You get one attempt against Maia, so make it count. Fewer moves is better.</p>
          {#if error}<p class="error" role="alert">{error}</p>{/if}
          <button class="primary" type="button" on:click={start}>Play today’s endgame</button>
          <p class="note">New endgame in {countdownText(remaining)}{#if !$currentUser} · <a href="/onboarding?source=daily&intent=free">Make a free account</a> to keep your streak{/if}</p>
        {:else if phase === 'done' && result}
          <span class="eyebrow">Daily Endgame #{number}</span>
          <h1 bind:this={heading} tabindex="-1">
            {#if !hasWon()}The win slipped away{:else if result.outcome.moves <= result.outcome.best}Perfect conversion{:else}Converted in {result.outcome.moves} moves{/if}
          </h1>
          {#if hasWon()}
            <p>{result.outcome.moves <= result.outcome.best ? `${result.outcome.moves} moves is the fastest way to win it.` : `The fastest win takes ${result.outcome.best} moves.`}</p>
          {:else}
            <p>It happens to everyone. A new endgame arrives in {countdownText(remaining)}.</p>
          {/if}

          <div class="squares" role="img" aria-label={`${result.outcome.moves} moves`}>
            {#each squares as square}<i class={square}></i>{/each}
          </div>

          <div class="stats">
            {#if result.beat !== null}
              <div class="stat"><strong>{result.beat}%</strong><span>of players beaten</span></div>
            {:else}
              <div class="stat"><strong>{result.players}</strong><span>{result.players === 1 ? 'player so far' : 'players so far'}</span></div>
            {/if}
            {#if result.streak !== null}
              <div class="stat"><strong><Icon name="flame" size={18} /> {result.streak}</strong><span>{result.streak === 1 ? 'day streak' : 'day streak'}</span></div>
            {/if}
          </div>

          {#if error}<p class="error" role="alert">{error}</p>{/if}
          <button class="primary" type="button" on:click={share}>{copied ? 'Copied. Paste it anywhere' : 'Share my result'}</button>
          {#if !$currentUser}
            <button class="secondary" type="button" on:click={() => promptSignup('daily-streak', 'daily_save', { urgent: true })}>Make a free account to keep your streak</button>
          {/if}
          <a class="secondary link" href="/arcade">Play the Arcade while you wait</a>
          <p class="note">{remaining > 0 ? `New endgame in ${countdownText(remaining)}` : 'A new endgame is ready'}</p>
        {:else}
          <h1 bind:this={heading} tabindex="-1">The daily endgame isn’t available</h1>
          <p>We couldn’t reach the server just now. Nothing was lost; try again in a minute.</p>
          <button class="primary" type="button" on:click={() => { phase = 'loading'; void load(); }}>Try again</button>
        {/if}
      </section>
    </main>
    <Footer />
  {/if}
</div>

<style>
  .page { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-anchor: none; background: #0b0b09; color: #eeeae3; font-family: Inter, sans-serif; }
  .wrap { display: grid; place-items: start center; padding: 28px 16px 40px; }
  .card { display: flex; flex-direction: column; gap: 14px; width: min(100%, 520px); padding: 28px; border: 1px solid #2c2a25; border-radius: 20px; background: #151410; box-sizing: border-box; animation: cc-rise .5s ease both; }
  .eyebrow { color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; font-size: clamp(1.6rem, 5vw, 2.2rem); letter-spacing: -.02em; line-height: 1.1; outline: none; }
  p { margin: 0; color: #b7b2a9; line-height: 1.55; }
  .note { color: #8f8b84; font-size: .85rem; text-align: center; }
  .note a { color: #8ce88f; }
  .error { color: #f98b8b; }
  .dealing { color: #a8a49c; font-weight: 800; text-align: center; }

  .squares { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 4px 0; }
  .squares i { width: 30px; height: 30px; border-radius: 7px; animation: pop .35s ease both; }
  .squares i:nth-child(2) { animation-delay: .05s; } .squares i:nth-child(3) { animation-delay: .1s; } .squares i:nth-child(4) { animation-delay: .15s; }
  .squares i:nth-child(5) { animation-delay: .2s; } .squares i:nth-child(6) { animation-delay: .25s; } .squares i:nth-child(n+7) { animation-delay: .3s; }
  .squares .perfect { background: #62db84; box-shadow: 0 0 14px rgba(98, 219, 132, .35); }
  .squares .extra { background: #f8c24a; box-shadow: 0 0 14px rgba(248, 194, 74, .3); }
  .squares .miss { background: #ff4d5e; box-shadow: 0 0 14px rgba(255, 77, 94, .3); }
  @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }

  .stats { display: flex; justify-content: center; gap: 12px; }
  .stat { display: grid; flex: 1; gap: 2px; padding: 12px; border: 1px solid #2c2a25; border-radius: 14px; background: #10100d; text-align: center; }
  .stat strong { display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: #fff; font-size: 1.7rem; font-weight: 950; font-variant-numeric: tabular-nums; }
  .stat span { color: #8f8b84; font-size: .78rem; font-weight: 700; }

  .primary, .secondary { box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; padding: 14px 16px; font: inherit; font-weight: 900; cursor: pointer; text-align: center; }
  .primary { background: #62db84; color: #07150a; box-shadow: 0 4px 0 #2b7a45; }
  .primary:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .secondary { background: #24221e; color: #d1cdc5; border: 1px solid #39362f; }
  .primary:focus-visible, .secondary:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .link { display: block; text-decoration: none; }

  .dl-arena { --stage-size: min(85vh, calc(100vw - 472px)); display: grid; grid-template-columns: var(--stage-size) 440px; width: calc(var(--stage-size) + 440px); margin: 20px auto 0; overflow: hidden; border-radius: 4px; background: #262421; }
  .dl-board { box-sizing: border-box; height: var(--stage-size); padding: 30px 0 30px 60px; background: #161512; }
  .dl-squares { width: 100%; height: 100%; max-height: 100%; aspect-ratio: 1; margin: auto; background: repeating-conic-gradient(#2a2925 0 25%, #222120 0 50%) 0 0 / 25% 25%; animation: dl-pulse 1.2s ease-in-out infinite alternate; }
  .dl-panel { display: flex; align-items: center; justify-content: center; height: var(--stage-size); background: #181714; }
  @keyframes dl-pulse { from { opacity: .55; } to { opacity: 1; } }
  @media (max-width: 1000px) {
    .dl-arena { width: min(100%, 480px); grid-template-columns: minmax(0, 1fr); margin: 0 auto; border-radius: 0; }
    .dl-panel { order: 1; height: clamp(200px, 30svh, 250px); }
    .dl-board { order: 2; height: auto; aspect-ratio: 1; padding: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .dl-squares, .card, .squares i { animation: none; } }
</style>
