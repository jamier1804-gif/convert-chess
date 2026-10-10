<script lang="ts">
  // /pack — the weekly training pack. Link a Lichess or Chess.com account and
  // pick time controls; we scan the games, find the endgames that went wrong,
  // and build a fixed set of drills from them, the player's site misses and
  // their weakest endgame type. A pack lasts a week; the next one is built
  // when they come back after that.
  //
  // ?platform=&username=&speeds= (from the homepage form) builds straight away.
  // Signed out, the same form runs just the game scan and shows what it found;
  // signing in then saves the pack from the cached scan without rescanning.
  // Free accounts get one free week (their first pack); after it ends, a
  // new pack needs Premium and this page shows the upgrade screen instead.
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import SpeedIcon from '$lib/components/SpeedIcon.svelte';
  import { currentUser, authLoading, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { track } from '$lib/analytics';
  import { CATEGORY_LABEL } from '$lib/endgame/categories';
  import { KIND_LABEL } from '$lib/training/drills';
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from '$lib/import';
  import type { Platform } from '$lib/import/types';
  import { describeWhen, isFreeWeekOver, isPackExpired, packProgress } from '$lib/pack/build';
  import { nextPackHref } from '$lib/pack/play';
  import { buildPack, fetchCurrentPack, scanGames, PackBuildError, type BuildStage, type PackAccount } from '$lib/pack/client';
  import { PACK_GAME_SLOTS, PACK_SIZE, type PackDrill, type TrainingPack } from '$lib/pack/types';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'form' | 'building' | 'preview' | 'ready' | 'locked' | 'error';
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
  // Signed-out scan result: the game drills it found and how many endgames it checked.
  let previewGames: PackDrill[] = [];
  let previewEndgames = 0;

  const STAGE_TEXT: Record<BuildStage, string> = {
    games: 'Getting your games',
    scan: 'Finding the endgames that went wrong',
    site: 'Adding drills you missed here',
    focus: 'Adding practice on your weakest endgame type',
    save: 'Saving your training pack',
  };
  const STAGES: BuildStage[] = ['games', 'scan', 'site', 'focus', 'save'];
  const GUEST_STAGES: BuildStage[] = ['games', 'scan'];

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
    if (code === 'empty') return 'We couldn’t find any drills to put in your training pack yet.';
    return 'Something went wrong building your training pack. Try again.';
  }

  function onBuildProgress(s: BuildStage, done?: number, total?: number) {
    stage = s;
    if (s === 'scan') { scanDone = done ?? 0; scanTotal = total ?? 0; }
  }

  async function preview(account: PackAccount) {
    phase = 'building';
    stage = 'games';
    scanDone = 0;
    scanTotal = 0;
    track('pack_preview_started', { platform: account.platform, speeds: account.speeds });
    try {
      const { candidates, games } = await scanGames(account, onBuildProgress);
      previewGames = games;
      previewEndgames = candidates.length;
      track('pack_preview_shown', { endgames: candidates.length, from_games: games.length });
      phase = 'preview';
    } catch (e) {
      formError = errorMessage(e, account);
      track('pack_preview_failed', { code: e instanceof PackBuildError ? e.code : 'unknown' });
      phase = 'form';
    }
  }

  function requestSignIn() {
    awaitingSignIn = true;
    track('authentication_prompted', { trigger: 'pack_preview' });
    showSignInModal();
  }

  async function build(account: PackAccount | null) {
    phase = 'building';
    stage = 'games';
    scanDone = 0;
    scanTotal = 0;
    track('pack_build_started', { platform: account?.platform ?? null, speeds: account?.speeds ?? [] });
    try {
      pack = await buildPack(account, pack, onBuildProgress, PACK_SIZE);
      const games = pack.drills.filter((d) => d.meta.source === 'game').length;
      track('pack_built', { drills: pack.drills.length, from_games: games, weakness: pack.weakness });
      phase = 'ready';
    } catch (e) {
      if (e instanceof PackBuildError && e.code === 'premium_required') {
        track('pack_free_week_over', { trigger: 'build' });
        phase = 'locked';
        return;
      }
      errorText = errorMessage(e, account);
      track('pack_build_failed', { code: e instanceof PackBuildError ? e.code : 'unknown' });
      phase = account ? 'form' : 'error';
      if (account) formError = errorText;
    }
  }

  function submit() {
    const account = accountFromForm();
    if (!account) return;
    if (get(currentUser)) { void build(account); return; }
    // Keep the account in the URL so signing in (including a Google
    // redirect) comes back here and builds from the cached scan.
    const params = new URLSearchParams({ platform: account.platform, username: account.username, speeds: account.speeds.join(',') });
    void goto(`/pack?${params}`, { replaceState: true, noScroll: true, keepFocus: true });
    void preview(account);
  }

  function buildWithoutGames() {
    if (get(currentUser)) void build(null);
    else requestSignIn();
  }

  /** Fill the form from ?platform=&username=&speeds=; true if a username was given. */
  function fillFormFromParams(params: URLSearchParams): boolean {
    const name = params.get('username');
    if (!name) return false;
    platform = params.get('platform') === 'chesscom' ? 'chesscom' : 'lichess';
    username = name;
    const picked = (params.get('speeds') ?? '').split(',') as PackSpeed[];
    speeds = PACK_SPEEDS.filter((s) => picked.includes(s));
    return true;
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
    const params = get(page).url.searchParams;
    const user = get(currentUser);
    if (!user) {
      if (fillFormFromParams(params)) {
        const account = accountFromForm();
        if (account) { await preview(account); return; }
      }
      phase = 'form';
      return;
    }
    if (!get(tierState).loaded) await loadUserTier(user.id);

    try {
      pack = await fetchCurrentPack();
    } catch {
      errorText = 'We couldn’t load your training pack. Reload the page to try again.';
      phase = 'error';
      return;
    }

    if (isFreeWeekOver(pack, get(isPremium))) {
      track('pack_free_week_over', { trigger: 'open' });
      phase = 'locked';
      return;
    }
    if (params.get('change') === '1') {
      changeAccount();
      await goto('/pack', { replaceState: true, noScroll: true, keepFocus: true });
      return;
    }
    if (fillFormFromParams(params)) {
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
    if (d.meta.source === 'game') {
      const speed = d.meta.speed
        ? `${d.meta.speed[0].toUpperCase()}${d.meta.speed.slice(1)} `
        : '';
      const date = formatGameDate(d.meta.playedAt);
      let detail = `Your ${speed}game`;
      if (date) detail += ` on ${date}`;
      if (d.meta.opponent) detail += ` against ${d.meta.opponent}`;
      return detail;
    }
    if (d.meta.source === 'site') return `Missed in ${d.meta.mode ?? 'training'}`;
    return `${CATEGORY_LABEL[d.meta.category]} practice`;
  }

  function formatGameDate(value: string | null | undefined): string | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const day = date.getUTCDate();
    const mod100 = day % 100;
    const suffix = mod100 >= 11 && mod100 <= 13
      ? 'th'
      : day % 10 === 1
        ? 'st'
        : day % 10 === 2
          ? 'nd'
          : day % 10 === 3
            ? 'rd'
            : 'th';
    const month = date.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
    return `${month} ${day}${suffix}`;
  }

  function sourceLabel(d: PackDrill): string {
    if (d.meta.source === 'game') return 'From your game';
    if (d.meta.source === 'site') return 'Retry';
    return 'Focus drill';
  }

  $: progress = pack ? packProgress(pack) : null;
  $: fromGames = pack ? pack.drills.filter((d) => d.meta.source === 'game').length : 0;
  $: fromSite = pack ? pack.drills.filter((d) => d.meta.source === 'site').length : 0;
  $: focusCount = pack ? pack.drills.filter((d) => d.meta.source === 'focus').length : 0;
  // "1 from your games, 4 you missed here and 15 on rook endings."
  $: mixParts = pack
    ? [
        fromGames ? `${fromGames} from your own games` : null,
        fromSite ? `${fromSite} you missed here` : null,
        focusCount ? `${focusCount} on ${CATEGORY_LABEL[pack.weakness].toLowerCase()}, your weakest endgame type` : null,
      ].filter((p): p is string => !!p)
    : [];
  $: mixText = mixParts.length > 1
    ? `${mixParts.slice(0, -1).join(', ')} and ${mixParts[mixParts.length - 1]}`
    : mixParts[0] ?? '';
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
    <p class="lead">
      {#if $isPremium}You get a fresh {PACK_SIZE}-drill pack every week.{:else}Your first week is free. Premium builds you a fresh {PACK_SIZE}-drill pack every week after that.{/if}
    </p>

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
            <span class="speed-checkbox" aria-hidden="true">
              <svg viewBox="0 0 16 16"><path d="m3.2 8.2 3 3 6.6-6.7" /></svg>
            </span>
            <SpeedIcon {speed} />
            <span>{speed[0].toUpperCase() + speed.slice(1)}</span>
          </label>
        {/each}
      </fieldset>
      {#if formError}<p class="form-error">{formError}</p>{/if}
      <button class="cta" type="submit">Build my training pack</button>
    </form>
    <button class="link" on:click={buildWithoutGames}>Build a training pack without my games</button>

  {:else if phase === 'building'}
    <h1>{$currentUser ? 'Building your training pack' : 'Scanning your games'}</h1>
    <ol class="stages">
      {#each $currentUser ? STAGES : GUEST_STAGES as s, i}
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

  {:else if phase === 'preview'}
    <span class="eyebrow">Scan complete</span>
    {#if previewGames.length}
      <h1 class="preview-title">
        {previewGames.length} {previewGames.length === 1 ? 'endgame' : 'endgames'} you could have played better
      </h1>
      <p class="lead">Each one becomes a drill: you replay the position against the engine and go for the result you missed.</p>
      <ol class="drills preview-drills">
        {#each previewGames.slice(0, PACK_GAME_SLOTS) as d, i (d.id)}
          <li data-kind={d.kind}>
            <span class="drill-num">{i + 1}</span>
            <span class="drill-text">
              <span class="drill-topline">
                <strong>{KIND_LABEL[d.kind]}</strong>
                <span class="source-pill game-source">{CATEGORY_LABEL[d.meta.category]}</span>
              </span>
              <span class="muted">{sourceText(d)}</span>
            </span>
          </li>
        {/each}
      </ol>
    {:else}
      <h1 class="preview-title">No clear endgame mistakes in your recent games</h1>
      <p class="lead">
        {previewEndgames
          ? `We checked ${previewEndgames} ${previewEndgames === 1 ? 'endgame' : 'endgames'} from games you didn’t win and didn’t find one move that threw it away.`
          : 'None of your recent games that you didn’t win reached an endgame.'}
      </p>
      <p class="lead">Your training pack will focus on your weakest endgame type instead.</p>
    {/if}
    <p class="lead preview-signin">Sign in to save your training pack and start the drills. It’s free.</p>
    <button class="cta" on:click={requestSignIn}>Sign in to start training →</button>

  {:else if phase === 'locked'}
    <span class="eyebrow">Weekly training pack</span>
    <h1>Your free training week is over</h1>
    {#if pack}
      {@const last = packProgress(pack)}
      <p class="lead">Last week you got {last.correct} of {last.total} drills right.</p>
    {/if}
    <p class="lead">Premium builds a fresh {PACK_SIZE}-drill pack from your latest games every week, so you keep working on the endgames you actually get wrong.</p>
    <a class="cta" href="/pricing">Start 7-day free trial →</a>

  {:else if phase === 'error'}
    <h1>Couldn’t build your training pack</h1>
    <p class="lead">{errorText}</p>
    <button class="cta" on:click={() => location.reload()}>Try again</button>

  {:else if phase === 'ready' && pack && progress}
    <section class="pack-hero">
      <span class="eyebrow">Weekly training pack</span>
      <div class="pack-title-row">
        <div>
          <h1>This week’s training pack</h1>
          <p class="pack-summary">{progress.total} drills picked for you: {mixText}.</p>
        </div>
        <div class="progress-count">
          <strong>{progress.done}</strong><span>/ {progress.total}</span>
          <small>complete</small>
        </div>
      </div>
      <div class="progress-track" aria-label={`${progress.done} of ${progress.total} drills complete`}>
        <span style={`width: ${progress.total ? (progress.done / progress.total) * 100 : 0}%`}></span>
      </div>
      <div class="pack-actions">
        {#if !progress.finished}
          <a class="cta" href={nextPackHref(pack)}>{progress.done ? 'Continue' : 'Start'} drill {progress.done + 1} <span aria-hidden="true">→</span></a>
        {:else}
          <span class="pack-complete">✓ Training pack complete · {progress.correct} of {progress.total} correct</span>
        {/if}
        <span class="pack-refresh">{$isPremium ? 'New pack' : 'Free week ends'} {describeWhen(pack.expiresAt)}</span>
        <button type="button" class="account-link" on:click={changeAccount}>
          {pack.username ? `${pack.platform === 'chesscom' ? 'Chess.com' : 'Lichess'} · ${pack.username}` : 'Add your games'}
          <span>{pack.username ? 'Change username' : 'Connect username'}</span>
        </button>
      </div>
      {#if !$isPremium}
        <p class="upsell">
          This is your free week.
          <a href="/pricing">Premium</a> builds a fresh pack from your latest games every week.
        </p>
      {/if}
    </section>

    <details class="drill-details">
      <summary>
        <span>
          <strong>Your {progress.total}-drill lineup</strong>
          <small>See the modes and where each position came from</small>
        </span>
        <span class="details-action">View all <span aria-hidden="true">↓</span></span>
      </summary>
      <ol class="drills">
        {#each pack.drills as d, i (d.id)}
          {@const result = pack.results[d.id]}
          <li data-kind={d.kind} class:completed={!!result}>
            <span class="drill-num">{i + 1}</span>
            <span class="drill-text">
              <span class="drill-topline">
                <strong>{KIND_LABEL[d.kind]}</strong>
                <span class="source-pill" class:game-source={d.meta.source === 'game'}>{sourceLabel(d)}</span>
              </span>
              <span class="muted">{sourceText(d)}</span>
            </span>
            <span class="drill-mark" class:ok={result?.correct} class:bad={result && !result.correct}>
              {result ? (result.correct ? '✓' : '✕') : ''}
            </span>
          </li>
        {/each}
      </ol>
    </details>
  {/if}
</main>

<Footer />

<style>
  .wrap {
    max-width: 920px; margin: 0 auto; padding: 48px 24px 72px;
    font-family: 'Inter', sans-serif; color: #e6e3db;
  }
  h1 { font-size: 1.9rem; font-weight: 900; letter-spacing: -0.03em; color: #f2f0ec; margin: 0 0 14px; }
  .lead { color: #b1aea6; font-size: 1rem; line-height: 1.55; margin: 0 0 8px; }
  .muted { color: #8f8c85; }

  .form { max-width: 560px; display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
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
  .speed input {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
  .speed-checkbox {
    width: 18px;
    height: 18px;
    flex: 0 0 18px;
    display: grid;
    place-items: center;
    border: 1px solid #4a4842;
    border-radius: 5px;
    background: #11110f;
    transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  }
  .speed-checkbox svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: #72f495;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0;
    transform: scale(0.65);
    transition: opacity 0.15s ease, transform 0.15s ease;
  }
  .speed input:checked + .speed-checkbox {
    border-color: #65f58c;
    background: rgba(68, 204, 68, 0.1);
    box-shadow: inset 0 0 7px rgba(68, 204, 68, 0.1), 0 0 7px rgba(68, 204, 68, 0.48);
  }
  .speed input:checked + .speed-checkbox svg {
    opacity: 1;
    transform: scale(1);
    filter: drop-shadow(0 0 3px rgba(101, 245, 140, 0.9));
  }
  .speed input:focus-visible + .speed-checkbox { outline: 2px solid #65f58c; outline-offset: 2px; }
  .form-error { color: #f87171; font-size: 0.9rem; margin: 0; }

  .preview-title { margin-top: 9px; }
  .drills.preview-drills { margin: 22px 0; padding: 0; }
  .preview-signin { margin-top: 20px; color: #e6e3db; }
  .upsell { margin: 18px 0 0; color: #a8a49c; font-size: 0.88rem; line-height: 1.5; }
  .upsell a { color: #72f495; font-weight: 800; }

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

  .pack-hero {
    position: relative;
    overflow: hidden;
    padding: 28px;
    border: 1px solid #2c2b27;
    border-radius: 20px;
    background:
      radial-gradient(circle at 92% 0%, rgba(68, 204, 68, 0.11), transparent 33%),
      linear-gradient(145deg, #191815, #11110f);
    box-shadow:
      0 22px 60px rgba(0, 0, 0, 0.24),
      inset 0 1px rgba(255, 255, 255, 0.025);
  }
  .eyebrow {
    display: block;
    color: #65f58c;
    font-size: 0.68rem;
    font-weight: 900;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    text-shadow: 0 0 12px rgba(68, 204, 68, 0.38);
  }
  .pack-title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    margin-top: 9px;
  }
  .pack-title-row h1 { margin-bottom: 7px; font-size: clamp(2rem, 5vw, 2.7rem); }
  .pack-summary { max-width: 54ch; margin: 0; color: #a8a49c; font-size: 0.95rem; line-height: 1.5; }
  .progress-count {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: auto auto;
    align-items: baseline;
    column-gap: 4px;
    text-align: right;
  }
  .progress-count strong { color: #f5f3ee; font-size: 2rem; line-height: 1; }
  .progress-count > span { color: #77746d; font-size: 0.9rem; font-weight: 800; }
  .progress-count small {
    grid-column: 1 / -1;
    margin-top: 4px;
    color: #77746d;
    font-size: 0.63rem;
    font-weight: 800;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }
  .progress-track {
    height: 7px;
    margin-top: 24px;
    overflow: hidden;
    border-radius: 999px;
    background: #292823;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
  }
  .progress-track span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #43c76a, #72f495);
    box-shadow: 0 0 12px rgba(68, 204, 68, 0.7);
    transition: width 0.3s ease;
  }
  .pack-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-start;
    gap: 16px;
    margin-top: 22px;
  }
  .pack-actions .cta {
    margin: 0;
    border: 1px solid #65f58c;
    background: #57e07c;
    box-shadow: 0 0 18px rgba(68, 204, 68, 0.2);
  }
  .pack-actions .cta:hover {
    background: #72f495;
    box-shadow: 0 0 22px rgba(68, 204, 68, 0.34);
  }
  .pack-complete { color: #72f495; font-size: 0.88rem; font-weight: 800; }
  .pack-refresh { color: #77746d; font-size: 0.8rem; font-weight: 700; }
  .account-link {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 8px 10px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: #85827a;
    font: inherit;
    font-size: 0.75rem;
    cursor: pointer;
  }
  .account-link span { color: #b8b5ae; font-weight: 800; }
  .account-link:hover { background: #22211e; color: #aaa79f; }
  .drill-details {
    margin-top: 24px;
    border: 1px solid #292824;
    border-radius: 14px;
    background: #131210;
    overflow: hidden;
  }
  .drill-details summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 16px 18px;
    cursor: pointer;
    list-style: none;
  }
  .drill-details summary::-webkit-details-marker { display: none; }
  .drill-details summary > span:first-child { display: flex; flex-direction: column; gap: 3px; }
  .drill-details summary strong { color: #e6e3db; font-size: 0.9rem; }
  .drill-details summary small { color: #77746d; font-size: 0.72rem; }
  .details-action {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: #72f495;
    font-size: 0.75rem;
    font-weight: 850;
    white-space: nowrap;
  }
  .details-action span { display: inline-block; transition: transform 0.16s ease; }
  .drill-details[open] .details-action span { transform: rotate(180deg); }
  .drills {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 0 12px 12px;
    list-style: none;
    margin: 0;
  }
  .drills li {
    --drill-accent: #8f8c85;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 68px;
    padding: 14px;
    border: 1px solid #292824;
    border-radius: 14px;
    background: linear-gradient(145deg, #181714, #12110f);
    box-shadow: inset 3px 0 var(--drill-accent);
  }
  .drills li[data-kind='judge'] { --drill-accent: #f5c542; }
  .drills li[data-kind='solve'] { --drill-accent: #44cc44; }
  .drills li[data-kind='convert'] { --drill-accent: #fb923c; }
  .drills li[data-kind='hold'] { --drill-accent: #60a5fa; }
  .drills li.completed { opacity: 0.72; }
  .drill-num {
    width: 30px;
    height: 30px;
    flex: 0 0 30px;
    display: grid;
    place-items: center;
    border: 1px solid #34322e;
    border-radius: 9px;
    color: #77746d;
    font-size: 0.74rem;
    font-weight: 900;
  }
  .drill-text { display: flex; flex: 1; flex-direction: column; gap: 5px; min-width: 0; font-size: 0.9rem; }
  .drill-topline { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
  .drill-text strong { color: #ece9e2; }
  .drill-text .muted { color: #88857d; font-size: 0.78rem; line-height: 1.35; overflow-wrap: anywhere; }
  .source-pill {
    padding: 3px 6px;
    border-radius: 999px;
    background: #292824;
    color: #8f8c85;
    font-size: 0.58rem;
    font-weight: 850;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .source-pill.game-source { background: rgba(68, 204, 68, 0.1); color: #72f495; }
  .drill-mark {
    margin-left: auto;
    width: 24px;
    height: 24px;
    flex: 0 0 24px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    font-size: 0.75rem;
    font-weight: 900;
  }
  .drill-mark.ok { border: 1px solid #62db84; color: #62db84; box-shadow: 0 0 8px rgba(68, 204, 68, 0.2); }
  .drill-mark.bad { border: 1px solid #f87171; color: #f87171; }

  @media (max-width: 700px) {
    .wrap { padding: 30px 16px 56px; }
    .pack-hero { padding: 21px; }
    .pack-title-row { gap: 14px; }
    .pack-actions { align-items: flex-start; flex-direction: column; }
    .drills { grid-template-columns: 1fr; }
  }
  @media (max-width: 430px) {
    .pack-title-row { flex-direction: column; }
    .progress-count { text-align: left; }
    .pack-actions .cta { width: 100%; box-sizing: border-box; text-align: center; }
  }
</style>
