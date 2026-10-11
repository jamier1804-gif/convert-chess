<script lang="ts">
  // /pack — the adaptive-focus setup. Link a Lichess or Chess.com username,
  // scan recent public games, explain the clearest endgame weakness, then send
  // the player into the endless mixed-mechanic stream for that category.
  //
  // ?platform=&username=&speeds= (from the homepage form) builds straight away.
  // Signed out, the same form runs just the game scan and shows what it found;
  // signing in then saves the focus from the cached scan without rescanning.
  // The first diagnosis is free; Premium refreshes it from new games.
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
  import { CATEGORY_LABEL, type EndgameCategory } from '$lib/endgame/categories';
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from '$lib/import';
  import type { Platform } from '$lib/import/types';
  import { describeWhen, diagnoseFocus, isFreeRefreshLocked, isPackExpired } from '$lib/pack/build';
  import { cachePack } from '$lib/pack/cache';
  import { buildPack, fetchCurrentPack, scanGames, PackBuildError, type BuildStage, type PackAccount } from '$lib/pack/client';
  import { PACK_SIZE, type PackDiagnosis, type PackDrill, type TrainingPack } from '$lib/pack/types';
  import { focusModeHref } from '$lib/training/focusFlow';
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
  let previewDiagnosis: PackDiagnosis | null = null;

  const STAGE_TEXT: Record<BuildStage, string> = {
    games: 'Getting your games',
    scan: 'Finding the endgames that went wrong',
    site: 'Adding drills you missed here',
    focus: 'Building practice around the pattern',
    save: 'Saving your focus',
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
    if (code === 'empty') return 'We couldn’t find enough positions to choose a focus yet.';
    return 'Something went wrong choosing your focus. Try again.';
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
      previewDiagnosis = diagnoseFocus({ carryOver: [], games, site: [], candidates });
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
      const builder = get(currentUser);
      if (builder) cachePack(builder.id, pack);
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
      cachePack(user.id, pack);
    } catch {
      errorText = 'We couldn’t load your current focus. Reload the page to try again.';
      phase = 'error';
      return;
    }

    if (isFreeRefreshLocked(pack, get(isPremium))) {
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
      // Three days are up: rescan the same public account.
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

  const capitalise = (text: string) => text[0].toUpperCase() + text.slice(1);

  function weaknessName(category: EndgameCategory): string {
    return category === 'other' ? 'mixed-material endings' : CATEGORY_LABEL[category].toLowerCase();
  }

  function focusSummary(p: TrainingPack): string {
    const d = p.diagnosis;
    if (!d) return 'Your strongest signal from recent games and practice.';
    const signals = [
      d.carryOvers ? `${d.carryOvers} returning` : null,
      d.gameMistakes ? `${d.gameMistakes} game ${d.gameMistakes === 1 ? 'mistake' : 'mistakes'}` : null,
      d.siteMisses ? `${d.siteMisses} practice ${d.siteMisses === 1 ? 'miss' : 'misses'}` : null,
    ].filter((signal): signal is string => !!signal);
    if (signals.length) return `${signals.join(' · ')}. Let’s fix the pattern.`;
    if (d.candidateEndgames) return `Seen in ${d.candidateEndgames} recent ${d.candidateEndgames === 1 ? 'game' : 'games'}. Let’s test the pattern.`;
    return 'A short baseline to find what needs work.';
  }

  function trainHref(p: TrainingPack): string {
    return focusModeHref(p.weakness);
  }
</script>

<svelte:head>
  <title>Your endgame focus — ConvertChess</title>
  <meta name="description" content="Find the endgame weakness costing you points, then train it with an adaptive mix of practical drills." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="wrap">
  {#if phase === 'loading'}
    <p class="muted">Loading…</p>

  {:else if phase === 'form'}
    <span class="eyebrow">Personal endgame coach</span>
    <h1 class="form-title">Find your biggest endgame opportunity</h1>
    <p class="lead form-lead">Enter your public chess username. We’ll analyse the endgames costing you points, choose one focus, and keep mixing practical drills until it becomes a strength.</p>
    <p class="lead">
      {#if $isPremium}Your focus updates from your latest games every three days.{:else}Your first diagnosis is free. Premium keeps it updated from new games every three days.{/if}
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
      <button class="cta" type="submit">Find my focus →</button>
    </form>

  {:else if phase === 'building'}
    <span class="eyebrow">Analysing your endgames</span>
    <h1>{$currentUser ? 'Choosing the focus that will help most' : 'Finding the endgames that cost you points'}</h1>
    <ol class="stages">
      {#each $currentUser ? STAGES : GUEST_STAGES as s, i}
        <li class:done={STAGES.indexOf(stage) > i} class:current={stage === s}>
          <span class="stage-mark">{STAGES.indexOf(stage) > i ? '✓' : i + 1}</span>
          <span>
            {STAGE_TEXT[s]}
            {#if s === 'scan' && stage === 'scan' && scanTotal}<span class="muted"> {scanDone} of {scanTotal} endgame positions</span>{/if}
          </span>
        </li>
      {/each}
    </ol>
    <div class="scan-progress" aria-hidden="true"><span></span></div>
    <p class="scan-purpose">Looking for wins that slipped away, draws that became losses, and patterns that keep returning.</p>
    <div class="scan-note">
      <strong>Your games stay private to this scan.</strong>
      <span>The analysis runs on your device and can take up to a minute. If you leave, it carries on next time.</span>
    </div>

  {:else if phase === 'preview' && previewDiagnosis}
    <span class="eyebrow">Your biggest opportunity</span>
    <h1 class="preview-title">{capitalise(weaknessName(previewDiagnosis.category))}</h1>
    <p class="lead">{previewDiagnosis.reason}</p>
    <p class="lead">We checked {previewEndgames} recent {previewEndgames === 1 ? 'endgame' : 'endgames'} and found {previewGames.length} replayable {previewGames.length === 1 ? 'mistake' : 'mistakes'}.</p>
    <div class="plan-preview" aria-label="How training works">
      <span><strong>1</strong> One clear focus</span>
      <span><strong>2</strong> Mixed practice modes</span>
      <span><strong>3</strong> Updated every 3 days</span>
    </div>
    <p class="lead preview-signin">Sign in to save this focus and start training. It’s free.</p>
    <button class="cta" on:click={requestSignIn}>Save my focus and train →</button>

  {:else if phase === 'locked'}
    <span class="eyebrow">Focus ready to update</span>
    <h1>{pack ? capitalise(weaknessName(pack.weakness)) : 'Keep improving'}</h1>
    <p class="lead">You can keep training your current focus. Premium checks your new games every three days and changes focus only when the evidence is stronger.</p>
    {#if pack}<a class="cta" href={trainHref(pack)}>Keep training →</a>{/if}
    <a class="link" href="/pricing">Unlock automatic rescans</a>

  {:else if phase === 'error'}
    <h1>Couldn’t choose your focus</h1>
    <p class="lead">{errorText}</p>
    <button class="cta" on:click={() => location.reload()}>Try again</button>

  {:else if phase === 'ready' && pack}
    <section class="pack-hero">
      <span class="eyebrow">Your current focus</span>
      <h1>{capitalise(weaknessName(pack.weakness))}</h1>
      <p class="focus-copy">{pack.diagnosis?.reason ?? focusSummary(pack)}</p>
      <p class="lead">Train it with five positions in each of four complete modes: Safe or Blunder, Endgame Rush, Convert It, and Hold the Draw. Then see one combined summary.</p>
      <a class="cta" href={trainHref(pack)}>Start training <span aria-hidden="true">→</span></a>
      <p class="pack-meta">
        <span>{$isPremium ? `Rescans ${describeWhen(pack.expiresAt)}` : 'First diagnosis saved'}</span>
        <span aria-hidden="true">·</span>
        <button type="button" class="meta-link" on:click={changeAccount}>
          {pack.username ? `${pack.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}: ${pack.username}` : 'Add your games'}
        </button>
      </p>
      {#if !$isPremium}
        <p class="upsell">
          Keep training this focus for free.
          <a href="/pricing">Premium</a> checks your latest games and updates it every three days.
        </p>
      {/if}
    </section>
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

  .form-title { margin-top: 8px; font-size: clamp(2rem, 4vw, 2.8rem); }
  .form-lead { max-width: 700px; font-size: 1.06rem; }
  .plan-preview {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;
    max-width: 760px; margin: 24px 0 18px;
  }
  .plan-preview span {
    display: flex; align-items: center; gap: 10px; min-height: 54px; padding: 10px 14px;
    border: 1px solid #292824; border-radius: 12px; background: linear-gradient(145deg, #181714, #12110f);
    color: #cbc7be; font-size: 0.86rem; font-weight: 750;
  }
  .plan-preview strong {
    display: grid; place-items: center; width: 26px; height: 26px; flex: 0 0 26px;
    border-radius: 50%; color: #72f495; background: rgba(68, 204, 68, 0.11);
    border: 1px solid rgba(101, 245, 140, 0.3); font-size: 0.76rem;
  }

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
  .scan-progress {
    width: min(590px, 100%); height: 4px; margin-top: 22px; overflow: hidden;
    border-radius: 999px; background: #24231f;
  }
  .scan-progress span {
    display: block; width: 38%; height: 100%; border-radius: inherit;
    background: linear-gradient(90deg, #319b50, #72f495);
    box-shadow: 0 0 10px rgba(68, 204, 68, 0.4);
    animation: scan-sweep 1.7s ease-in-out infinite alternate;
  }
  .scan-purpose { max-width: 590px; margin: 10px 0 0; color: #a8a49c; font-size: 0.88rem; line-height: 1.5; }
  .scan-note {
    display: flex; flex-direction: column; gap: 4px; max-width: 590px; margin-top: 22px;
    padding: 14px 16px; border: 1px solid #292824; border-radius: 12px; background: #151412;
    color: #8f8c85; font-size: 0.88rem; line-height: 1.5;
  }
  .scan-note strong { color: #c9c5bc; font-size: 0.9rem; }
  @keyframes scan-sweep { from { transform: translateX(-15%); } to { transform: translateX(180%); } }
  @media (prefers-reduced-motion: reduce) { .scan-progress span { animation: none; width: 70%; } }

  .eyebrow {
    display: block;
    color: #65f58c;
    font-size: 0.68rem;
    font-weight: 900;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    text-shadow: 0 0 12px rgba(68, 204, 68, 0.38);
  }
  .pack-hero {
    box-sizing: border-box;
    max-width: 560px;
    margin: 0 auto;
    padding: 36px 28px 30px;
    border: 1px solid #2c2b27;
    border-radius: 20px;
    background:
      radial-gradient(circle at 50% 0%, rgba(68, 204, 68, 0.1), transparent 45%),
      linear-gradient(145deg, #191815, #11110f);
    text-align: center;
  }
  .pack-hero .eyebrow { margin-bottom: 8px; }
  .pack-hero h1 { margin: 0; font-size: 2rem; }
  .focus-copy { max-width: 430px; margin: 10px auto 0; color: #a8a49c; font-size: 0.92rem; line-height: 1.55; }
  .pack-hero .cta {
    margin: 0;
    min-width: 220px;
    padding: 15px 28px;
    font-size: 1.05rem;
    box-shadow: 0 0 18px rgba(68, 204, 68, 0.2);
  }
  .pack-meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 8px;
    margin: 20px 0 0;
    color: #77746d;
    font-size: 0.8rem;
    font-weight: 600;
  }
  .meta-link {
    padding: 0;
    border: 0;
    background: none;
    color: #a8a49c;
    font: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .meta-link:hover { color: #e6e3db; }
  .pack-hero .upsell { margin-top: 16px; }
  @media (max-width: 700px) {
    .wrap { padding: 30px 16px 56px; }
    .plan-preview { grid-template-columns: 1fr; gap: 7px; margin-top: 18px; }
    .plan-preview span { min-height: 44px; }
    .pack-hero { padding: 28px 18px 24px; }
  }
  @media (max-width: 430px) {
    .pack-hero .cta { width: 100%; box-sizing: border-box; min-width: 0; }
  }
</style>
