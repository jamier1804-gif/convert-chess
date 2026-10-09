<script lang="ts">
  // /pack — the weekly training pack. Link a Lichess or Chess.com account and
  // pick time controls; we scan the games, find the endgames that went wrong,
  // and build a fixed set of drills from them, the player's site misses and
  // their weakest endgame type. A pack lasts a week; the next one is built
  // when they come back after that.
  //
  // ?platform=&username=&speeds= (from the homepage form) builds straight away.
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { CATEGORY_LABEL } from '$lib/endgame/categories';
  import { KIND_LABEL } from '$lib/training/drills';
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from '$lib/import';
  import type { Platform } from '$lib/import/types';
  import { isPackExpired, packProgress } from '$lib/pack/build';
  import { buildPack, fetchCurrentPack, PackBuildError, type BuildStage, type PackAccount } from '$lib/pack/client';
  import { PACK_SIZE, type PackDrill, type TrainingPack } from '$lib/pack/types';
  import { describeDue } from '$lib/reviews/schedule';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'form' | 'building' | 'ready' | 'error';
  let phase: Phase = 'loading';

  let pack: TrainingPack | null = null;
  let platform: Platform = 'lichess';
  let username = '';
  let speeds: PackSpeed[] = ['blitz', 'rapid'];
  let formError = '';

  let stage: BuildStage = 'games';
  let scanDone = 0;
  let scanTotal = 0;
  let errorText = '';

  const STAGE_TEXT: Record<BuildStage, string> = {
    games: 'Getting your games',
    scan: 'Finding the endgames that went wrong',
    site: 'Adding drills you missed here',
    focus: 'Adding practice on your weakest endgame type',
    save: 'Saving your pack',
  };
  const STAGES: BuildStage[] = ['games', 'scan', 'site', 'focus', 'save'];

  function waitForAuth(): Promise<void> {
    if (!get(authLoading)) return Promise.resolve();
    return new Promise((resolve) => {
      const unsubscribe = authLoading.subscribe((loading) => {
        if (!loading) { unsubscribe(); resolve(); }
      });
    });
  }

  function toggleSpeed(speed: PackSpeed) {
    speeds = speeds.includes(speed) ? speeds.filter((s) => s !== speed) : [...speeds, speed];
  }

  function accountFromForm(): PackAccount | null {
    const name = username.trim();
    if (!USERNAME_RE.test(name)) { formError = 'That doesn’t look like a username.'; return null; }
    if (!speeds.length) { formError = 'Pick at least one time control.'; return null; }
    formError = '';
    return { platform, username: name, speeds: PACK_SPEEDS.filter((s) => speeds.includes(s)) };
  }

  function errorMessage(e: unknown, account: PackAccount | null): string {
    const code = e instanceof PackBuildError ? e.code : null;
    if (code === 'user_not_found' && account) {
      return `We couldn’t find ${account.username} on ${account.platform === 'lichess' ? 'Lichess' : 'Chess.com'}.`;
    }
    if (code === 'rate_limited') return 'Too many scans in a row. Try again in a few minutes.';
    if (code === 'empty') return 'We couldn’t find any drills to put in your pack yet.';
    return 'Something went wrong building your pack. Try again.';
  }

  async function build(account: PackAccount | null) {
    phase = 'building';
    stage = 'games';
    scanDone = 0;
    scanTotal = 0;
    track('pack_build_started', { platform: account?.platform ?? null, speeds: account?.speeds ?? [] });
    try {
      pack = await buildPack(account, pack, (s, done, total) => {
        stage = s;
        if (s === 'scan') { scanDone = done ?? 0; scanTotal = total ?? 0; }
      });
      const games = pack.drills.filter((d) => d.meta.source === 'game').length;
      track('pack_built', { drills: pack.drills.length, from_games: games, weakness: pack.weakness });
      phase = 'ready';
    } catch (e) {
      errorText = errorMessage(e, account);
      track('pack_build_failed', { code: e instanceof PackBuildError ? e.code : 'unknown' });
      phase = account ? 'form' : 'error';
      if (account) formError = errorText;
    }
  }

  function submit() {
    const account = accountFromForm();
    if (account) void build(account);
  }

  function changeAccount() {
    if (pack?.username) {
      platform = pack.platform ?? 'lichess';
      username = pack.username;
      speeds = pack.speeds.length ? [...pack.speeds] : speeds;
    }
    phase = 'form';
  }

  async function start() {
    phase = 'loading';
    await waitForAuth();
    if (!get(currentUser)) { awaitingSignIn = true; phase = 'form'; return; }

    try {
      pack = await fetchCurrentPack();
    } catch {
      errorText = 'We couldn’t load your pack. Reload the page to try again.';
      phase = 'error';
      return;
    }

    const params = get(page).url.searchParams;
    const fromHome = params.get('username');
    if (fromHome) {
      platform = params.get('platform') === 'chesscom' ? 'chesscom' : 'lichess';
      username = fromHome;
      const picked = (params.get('speeds') ?? '').split(',') as PackSpeed[];
      speeds = PACK_SPEEDS.filter((s) => picked.includes(s));
      await goto('/pack', { replaceState: true, noScroll: true, keepFocus: true });
      submit();
      return;
    }

    if (!pack) { phase = 'form'; return; }
    if (isPackExpired(pack)) {
      // A week is up: build the next one from the same account.
      const account = pack.username && pack.platform
        ? { platform: pack.platform, username: pack.username, speeds: pack.speeds.length ? pack.speeds : speeds }
        : null;
      await build(account);
      return;
    }
    phase = 'ready';
  }

  onMount(() => {
    track('pack_opened');
    void start();
  });

  // Signing in from the auth modal lands back here; pick up where we were.
  let awaitingSignIn = false;
  $: if ($currentUser && awaitingSignIn) {
    awaitingSignIn = false;
    void start();
  }

  function sourceText(d: PackDrill): string {
    if (d.meta.source === 'game') return d.meta.playedSan ? `Your game, where you played ${d.meta.playedSan}` : 'Your game';
    if (d.meta.source === 'site') return `Missed in ${d.meta.mode ?? 'training'}`;
    return CATEGORY_LABEL[d.meta.category];
  }

  $: progress = pack ? packProgress(pack) : null;
  $: fromGames = pack ? pack.drills.filter((d) => d.meta.source === 'game').length : 0;
</script>

<svelte:head>
  <title>Your training pack — ConvertChess</title>
  <meta name="description" content="A weekly set of drills built from the endgames you misplayed in your own games." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="wrap">
  {#if phase === 'loading'}
    <p class="muted">Loading…</p>

  {:else if phase === 'form'}
    <h1>Your weekly training pack</h1>
    <p class="lead">We look through your recent games for endgames you should have won or held.</p>
    <p class="lead">Each one becomes a drill, along with positions you missed here and practice on your weakest endgame type.</p>
    <p class="lead">You get {PACK_SIZE} drills a week.</p>

    <form class="form" on:submit|preventDefault={submit}>
      <div class="seg" role="radiogroup" aria-label="Site">
        <button type="button" class="seg-btn" class:active={platform === 'lichess'} on:click={() => (platform = 'lichess')}>Lichess</button>
        <button type="button" class="seg-btn" class:active={platform === 'chesscom'} on:click={() => (platform = 'chesscom')}>Chess.com</button>
      </div>
      <input
        class="input"
        type="text"
        placeholder="Your username"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        bind:value={username}
      />
      <fieldset class="speeds">
        <legend>Games to scan</legend>
        {#each PACK_SPEEDS as speed}
          <label class="speed">
            <input type="checkbox" checked={speeds.includes(speed)} on:change={() => toggleSpeed(speed)} />
            <span>{speed[0].toUpperCase() + speed.slice(1)}</span>
          </label>
        {/each}
      </fieldset>
      {#if formError}<p class="form-error">{formError}</p>{/if}
      <button class="cta" type="submit">Build my pack</button>
    </form>
    <button class="link" on:click={() => build(null)}>Build one without my games</button>

  {:else if phase === 'building'}
    <h1>Building your pack</h1>
    <ol class="stages">
      {#each STAGES as s, i}
        <li class:done={STAGES.indexOf(stage) > i} class:current={stage === s}>
          <span class="stage-mark">{STAGES.indexOf(stage) > i ? '✓' : i + 1}</span>
          <span>
            {STAGE_TEXT[s]}
            {#if s === 'scan' && stage === 'scan' && scanTotal}<span class="muted"> {scanDone} of {scanTotal} games</span>{/if}
          </span>
        </li>
      {/each}
    </ol>
    <p class="muted">The scan runs on your device and can take up to a minute.</p>
    <p class="muted">If you leave, it carries on from here next time.</p>

  {:else if phase === 'error'}
    <h1>Couldn’t build your pack</h1>
    <p class="lead">{errorText}</p>
    <button class="cta" on:click={() => location.reload()}>Try again</button>

  {:else if phase === 'ready' && pack && progress}
    <h1>This week’s pack</h1>
    <p class="lead">
      {#if fromGames}{fromGames} of these come from your own games.{:else}No misplayed endgames turned up in your recent games, so this week is practice on {CATEGORY_LABEL[pack.weakness].toLowerCase()}.{/if}
    </p>
    <p class="lead">
      {#if progress.finished}
        Done. {progress.correct} of {progress.total} right. Your next pack is ready {describeDue(pack.expiresAt)}.
      {:else}
        {progress.done} of {progress.total} done. Your next pack is ready {describeDue(pack.expiresAt)}.
      {/if}
    </p>

    {#if !progress.finished}
      <a class="cta" href="/train?pack=current">{progress.done ? 'Continue' : 'Start'} →</a>
    {/if}

    <ol class="drills">
      {#each pack.drills as d, i (d.id)}
        {@const result = pack.results[d.id]}
        <li>
          <span class="drill-num">{i + 1}</span>
          <span class="drill-text">
            <strong>{KIND_LABEL[d.kind]}</strong>
            <span class="muted">{sourceText(d)}</span>
          </span>
          <span class="drill-mark" class:ok={result?.correct} class:bad={result && !result.correct}>
            {result ? (result.correct ? '✓' : '✕') : ''}
          </span>
        </li>
      {/each}
    </ol>

    <button class="link" on:click={changeAccount}>
      {pack.username ? `Scanning ${pack.username} on ${pack.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}. Change` : 'Add your games'}
    </button>
  {/if}
</main>

<style>
  .wrap {
    max-width: 560px; margin: 0 auto; padding: 48px 16px 64px;
    font-family: 'Inter', sans-serif; color: #e6e3db;
  }
  h1 { font-size: 1.9rem; font-weight: 900; letter-spacing: -0.03em; color: #f2f0ec; margin: 0 0 14px; }
  .lead { color: #b1aea6; font-size: 1rem; line-height: 1.55; margin: 0 0 8px; }
  .muted { color: #8f8c85; }

  .form { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
  .seg { display: inline-flex; align-self: flex-start; background: #151412; border: 1px solid #2a2928; border-radius: 12px; padding: 3px; }
  .seg-btn {
    border: none; background: none; color: #9a978f; font: inherit; font-size: 0.9rem; font-weight: 800;
    padding: 8px 14px; border-radius: 9px; cursor: pointer;
  }
  .seg-btn.active { background: #262421; color: #f2f0ec; }
  .input {
    width: 100%; box-sizing: border-box; padding: 13px 14px; border-radius: 12px;
    border: 1px solid #2a2928; background: #151412; color: #f2f0ec; font: inherit; font-size: 1rem;
  }
  .input:focus { outline: none; border-color: #43c76a; }
  .speeds { display: flex; flex-wrap: wrap; gap: 8px 18px; border: none; padding: 0; margin: 4px 0 0; }
  .speeds legend { width: 100%; padding: 0; margin-bottom: 8px; color: #8f8c85; font-size: 0.85rem; font-weight: 700; }
  .speed { display: flex; align-items: center; gap: 8px; color: #d8d4cb; font-size: 0.95rem; cursor: pointer; }
  .speed input { width: 18px; height: 18px; accent-color: #43c76a; }
  .form-error { color: #f87171; font-size: 0.9rem; margin: 0; }

  .cta {
    display: inline-block; align-self: flex-start; margin-top: 8px; padding: 13px 20px; border-radius: 12px;
    border: none; background: #43c76a; color: #06140a; font: inherit; font-size: 0.95rem; font-weight: 850;
    text-decoration: none; cursor: pointer;
  }
  .cta:hover { background: #56d67d; }
  .link {
    display: block; margin-top: 18px; padding: 0; border: none; background: none;
    color: #8f8c85; font: inherit; font-size: 0.88rem; text-decoration: underline; cursor: pointer;
  }
  .link:hover { color: #d8d4cb; }

  .stages { list-style: none; padding: 0; margin: 20px 0; display: flex; flex-direction: column; gap: 12px; }
  .stages li { display: flex; align-items: center; gap: 12px; color: #6f6c66; font-size: 0.95rem; }
  .stages li.current { color: #f2f0ec; }
  .stages li.done { color: #b1aea6; }
  .stage-mark {
    width: 24px; height: 24px; flex: 0 0 24px; border-radius: 50%; border: 1px solid #3a3833;
    display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800;
  }
  .stages li.done .stage-mark { border-color: #43c76a; color: #43c76a; }
  .stages li.current .stage-mark { border-color: #f2f0ec; }

  .drills { list-style: none; padding: 0; margin: 24px 0 0; border-top: 1px solid #1e1e1c; }
  .drills li { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid #1e1e1c; }
  .drill-num { width: 22px; flex: 0 0 22px; color: #6f6c66; font-size: 0.82rem; font-weight: 800; text-align: right; }
  .drill-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 0.9rem; }
  .drill-text strong { color: #e6e3db; }
  .drill-text .muted { font-size: 0.82rem; overflow-wrap: anywhere; }
  .drill-mark { margin-left: auto; width: 18px; text-align: center; font-weight: 900; }
  .drill-mark.ok { color: #62db84; }
  .drill-mark.bad { color: #f87171; }
</style>
