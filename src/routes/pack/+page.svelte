<script lang="ts">
  // /pack — "win back your points". Link a Lichess or Chess.com username,
  // scan recent public games for endgames that slipped (wins that became
  // draws or losses, draws that became losses), and queue each one as a
  // rematch from the moment it went wrong. The running total of points lost
  // vs. won back is the headline; the diagnosed focus category drives the
  // four-mode practice session underneath.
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
  import { describeAgo, describeWhen, diagnoseFocus, formatPoints, isFreeRefreshLocked, isPackExpired, isRematch, ledgerFor, pointsAtStake, rematchStatus, selectRematches, type RematchStatus } from '$lib/pack/build';
  import { cachePack } from '$lib/pack/cache';
  import { buildPack, fetchFocus, scanGames, PackBuildError, type BuildStage, type PackAccount } from '$lib/pack/client';
  import { packDrillHref, rematchWarmupHref } from '$lib/pack/play';
  import { checkNewGames, freshRematch } from '$lib/pack/fresh';
  import type { PackDiagnosis, PackDrill, PointsLedger, TrainingPack } from '$lib/pack/types';
  import { focusModeHref } from '$lib/training/focusFlow';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'form' | 'building' | 'preview' | 'ready' | 'error';
  let phase: Phase = 'loading';

  let pack: TrainingPack | null = null;
  /** Lifetime points across every scan; null until loaded. */
  let ledger: PointsLedger | null = null;
  /** A free account's rescan has run out: the rematches stay playable. */
  let refreshLocked = false;
  /** Looking through games played since the scan for new rematches. */
  let checkingGames = false;

  /** Premium: turn slips from games played since the scan into rematches now. */
  async function lookForNewRematches() {
    const user = get(currentUser);
    if (!pack || !user || !get(isPremium)) return;
    checkingGames = true;
    const updated = await checkNewGames(pack, user.id);
    checkingGames = false;
    if (!updated || updated.id !== pack?.id) return;
    pack = updated;
    track('rematch_fresh_found', { rematches: updated.drills.filter(isRematch).length });
    void fetchFocus().then((f) => { ledger = f.ledger; }).catch(() => undefined);
  }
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
    focus: 'Lining up your rematches',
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
      pack = await buildPack(account, pack, onBuildProgress);
      const builder = get(currentUser);
      if (builder) cachePack(builder.id, pack);
      track('pack_built', { drills: pack.drills.length, from_games: pack.drills.filter(isRematch).length, weakness: pack.weakness });
      ledger = null;
      freshChecked = true; // just scanned: nothing newer to look for
      void fetchFocus().then((f) => { ledger = f.ledger; }).catch(() => undefined);
      phase = 'ready';
    } catch (e) {
      if (e instanceof PackBuildError && e.code === 'premium_required') {
        track('pack_free_week_over', { trigger: 'build' });
        refreshLocked = true;
        phase = pack ? 'ready' : 'form';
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
      ({ pack, ledger } = await fetchFocus());
      cachePack(user.id, pack);
    } catch {
      errorText = 'We couldn’t load your current focus. Reload the page to try again.';
      phase = 'error';
      return;
    }

    refreshLocked = isFreeRefreshLocked(pack, get(isPremium));
    if (refreshLocked) track('pack_free_week_over', { trigger: 'open' });
    if (params.get('change') === '1' && !refreshLocked) {
      changeAccount();
      await goto('/pack', { replaceState: true, noScroll: true, keepFocus: true });
      return;
    }
    if (!refreshLocked && fillFormFromParams(params)) {
      await goto('/pack', { replaceState: true, noScroll: true, keepFocus: true });
      submit();
      return;
    }

    if (!pack) { phase = 'form'; return; }
    if (!refreshLocked && isPackExpired(pack)) {
      // Three days are up: rescan the same public account.
      const account = pack.username && pack.platform
        ? { platform: pack.platform, username: pack.username, speeds: pack.speeds.length ? pack.speeds : speeds }
        : null;
      await build(account);
      return;
    }
    phase = 'ready';
  }

  // Premium: once the focus is showing and the tier is known, look for new
  // rematches in games played since the scan.
  let freshChecked = false;
  $: if (!freshChecked && phase === 'ready' && pack && $isPremium) {
    freshChecked = true;
    void lookForNewRematches();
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

  function trainHref(p: TrainingPack): string {
    return focusModeHref(p.weakness);
  }

  interface RematchRow {
    drill: PackDrill;
    points: number;
    status: RematchStatus;
  }

  $: rematches = pack
    ? pack.drills.filter(isRematch).map((drill): RematchRow => ({
      drill, points: pointsAtStake(drill), status: rematchStatus(pack?.results[drill.id]),
    }))
    : [];
  $: fresh = pack ? freshRematch(pack) : null;
  // A slip from a game played in the last two days leads; then the queue order.
  $: nextRematch = rematches.find((r) => r.drill.id === fresh?.id)
    ?? rematches.find((r) => r.status.state === 'open') ?? null;
  $: resting = rematches.filter((r) => r.status.state === 'resting');
  $: soonest = resting
    .map((r) => (r.status.state === 'resting' ? r.status.availableAt : ''))
    .sort()[0] ?? null;
  // Lifetime numbers when loaded; this focus alone until then.
  $: shown = ledger && ledger.lost > 0 ? ledger : pack ? ledgerFor(pack) : { lost: 0, reclaimed: 0 };
  $: reclaimedPct = shown.lost ? Math.round((shown.reclaimed / shown.lost) * 100) : 0;

  $: previewRematches = selectRematches([], previewGames);
  $: previewPoints = previewRematches.reduce((sum, d) => sum + pointsAtStake(d), 0);

  function rematchTitle(drill: PackDrill): string {
    const lost = drill.meta.originalResult === 'loss' ? 'lost' : drill.meta.originalResult === 'draw' ? 'drew' : null;
    const start = drill.kind === 'convert' ? 'Winning' : 'Drawn';
    return lost ? `${start}, then you ${lost}` : `${start} position`;
  }

  function rematchDetail(drill: PackDrill): string {
    const m = drill.meta;
    return [
      m.opponent ? `vs ${m.opponent}` : null,
      m.speed ? capitalise(m.speed) : null,
      m.playedAt ? describeAgo(m.playedAt) : null,
    ].filter(Boolean).join(' · ');
  }

  const pointsLabel = (points: number) => `${formatPoints(points)} ${points === 1 ? 'point' : 'points'}`;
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
    <span class="eyebrow">Win back your points</span>
    <h1 class="form-title">How many points did your endgames cost you?</h1>
    <p class="lead form-lead">Enter your public chess username. We’ll find every endgame where you had a win or a draw and let it slip, and turn each one into a rematch from the moment it went wrong.</p>
    <p class="lead">
      {#if $isPremium}New rematches arrive from your latest games every three days.{:else}Your first scan is free. Premium adds new rematches from your latest games every three days.{/if}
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
      <button class="cta" type="submit">Count my points →</button>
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
    {#if previewPoints > 0}
      <span class="eyebrow">What your endgames cost you</span>
      <h1 class="preview-title">You threw away {pointsLabel(previewPoints)}</h1>
      <p class="lead">We checked {previewEndgames} recent {previewEndgames === 1 ? 'endgame' : 'endgames'}. In {previewRematches.length} of them you had a win or a draw and let it slip.</p>
      <p class="lead">Each one becomes a rematch: the same position, the same moment, against Stockfish. Get it right this time and you win the points back.</p>
    {:else}
      <span class="eyebrow">Your biggest opportunity</span>
      <h1 class="preview-title">{capitalise(weaknessName(previewDiagnosis.category))}</h1>
      <p class="lead">{previewDiagnosis.reason}</p>
    {/if}
    <p class="lead preview-signin">Sign in to save your rematches. It’s free.</p>
    <button class="cta" on:click={requestSignIn}>{previewPoints > 0 ? 'Win them back →' : 'Save my focus and train →'}</button>

  {:else if phase === 'error'}
    <h1>Couldn’t choose your focus</h1>
    <p class="lead">{errorText}</p>
    <button class="cta" on:click={() => location.reload()}>Try again</button>

  {:else if phase === 'ready' && pack}
    {#if rematches.length || shown.lost > 0}
      {#if fresh && nextRematch}
        <a class="fresh-banner" href={rematchWarmupHref(nextRematch.drill)}>
          <span class="fresh-dot" aria-hidden="true"></span>
          <span>
            <strong>Rematch ready.</strong>
            {fresh.kind === 'convert' ? 'You let a win slip' : 'You let a draw slip'}{fresh.meta.opponent ? ` vs ${fresh.meta.opponent}` : ''} {fresh.meta.playedAt ? describeAgo(fresh.meta.playedAt) : 'recently'}. Win it back while it still stings.
          </span>
        </a>
      {/if}
      <section class="pack-hero">
        <span class="eyebrow">Endgame points</span>
        <h1 class="ledger">
          <span class="ledger-won">{formatPoints(shown.reclaimed)}</span>
          <span class="ledger-of">/ {formatPoints(shown.lost)}</span>
        </h1>
        <p class="ledger-caption">won back of the points you threw away in endgames</p>
        <div class="ledger-bar" role="progressbar" aria-valuenow={reclaimedPct} aria-valuemin={0} aria-valuemax={100} aria-label="Points won back">
          <span style="width: {reclaimedPct}%"></span>
        </div>
        {#if nextRematch}
          <a class="cta" href={rematchWarmupHref(nextRematch.drill)}>
            Rematch{nextRematch.drill.meta.opponent ? ` vs ${nextRematch.drill.meta.opponent}` : ''} <span aria-hidden="true">→</span>
          </a>
          <p class="cta-note">
            Worth {pointsLabel(nextRematch.points)}. A quick warm-up, then the same position, same moment.
            <a class="skip" href={packDrillHref(nextRematch.drill)}>Skip the warm-up</a>
          </p>
        {:else if soonest}
          <p class="cta-note rest-note">Your next rematch is back {describeWhen(soonest)}.</p>
          <a class="cta" href={trainHref(pack)}>Practise {weaknessName(pack.weakness)} <span aria-hidden="true">→</span></a>
        {:else}
          <p class="cta-note rest-note">Every rematch won back. New ones arrive as you play.</p>
          <a class="cta" href={trainHref(pack)}>Practise {weaknessName(pack.weakness)} <span aria-hidden="true">→</span></a>
        {/if}
      </section>

      {#if rematches.length}
        <section class="rematches" aria-label="Your rematches">
          <h2>Your rematches</h2>
          <ul>
            {#each rematches as row (row.drill.id)}
              <li class="rematch" class:won={row.status.state === 'reclaimed'}>
                <span class="rematch-points">{row.status.state === 'reclaimed' ? '✓' : `+${formatPoints(row.points)}`}</span>
                <span class="rematch-text">
                  <strong>{rematchTitle(row.drill)}</strong>
                  <span>{rematchDetail(row.drill)}</span>
                </span>
                {#if row.status.state === 'reclaimed'}
                  <span class="rematch-state won-state">Won back</span>
                {:else if row.status.state === 'resting'}
                  <span class="rematch-state">Back {describeWhen(row.status.availableAt)}</span>
                {:else}
                  <a class="rematch-go" href={packDrillHref(row.drill)}>Rematch</a>
                {/if}
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      <section class="practice">
        <span class="eyebrow">Your weakest ending</span>
        <h2>{capitalise(weaknessName(pack.weakness))}</h2>
        {#if pack.diagnosis?.reason}<p class="focus-copy">{pack.diagnosis.reason}</p>{/if}
        <p class="practice-copy">Practise the pattern: five positions in each of Safe or Blunder, Endgame Rush, Convert It and Hold the Draw.</p>
        <a class="secondary-cta" href={trainHref(pack)}>Practise {weaknessName(pack.weakness)} →</a>
      </section>
    {:else}
      <section class="pack-hero">
        <span class="eyebrow">Your current focus</span>
        <h1>{capitalise(weaknessName(pack.weakness))}</h1>
        {#if pack.diagnosis?.reason}<p class="focus-copy">{pack.diagnosis.reason}</p>{/if}
        <p class="focus-copy">No slipped endgames in your recent games, so there's nothing to win back yet. When a win or a draw gets away from you, it shows up here as a rematch.</p>
        <a class="cta" href={trainHref(pack)}>Practise {weaknessName(pack.weakness)} <span aria-hidden="true">→</span></a>
      </section>
    {/if}

    <p class="pack-meta">
      {#if refreshLocked}
        <span><a href="/pricing">Premium</a> rescans your new games every three days for fresh rematches.</span>
      {:else}
        <span>{checkingGames ? 'Checking your latest games…' : $isPremium ? 'New games are checked each visit' : 'First scan saved'}</span>
        <span aria-hidden="true">·</span>
        <button type="button" class="meta-link" on:click={changeAccount}>
          {pack.username ? `${pack.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}: ${pack.username}` : 'Add your games'}
        </button>
      {/if}
    </p>
    {#if !$isPremium && !refreshLocked}
      <p class="upsell">Your rematches stay free. <a href="/pricing">Premium</a> rescans your latest games every three days for new ones.</p>
    {/if}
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
  .ledger { display: flex; align-items: baseline; justify-content: center; gap: 10px; margin: 4px 0 0; }
  .ledger-won { font-size: 3.6rem; line-height: 1; color: #72f495; text-shadow: 0 0 22px rgba(68, 204, 68, 0.35); }
  .ledger-of { font-size: 1.7rem; color: #77746d; }
  .ledger-caption { margin: 8px 0 0; color: #a8a49c; font-size: 0.9rem; }
  .ledger-bar { height: 8px; margin: 16px auto 24px; max-width: 360px; border-radius: 999px; background: #24231f; overflow: hidden; }
  .ledger-bar span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #319b50, #72f495); transition: width 0.6s ease; }
  .cta-note { margin: 10px 0 0; color: #8f8c85; font-size: 0.82rem; line-height: 1.5; }
  .cta-note .skip { margin-left: 4px; color: #a8a49c; text-underline-offset: 3px; }
  .fresh-banner {
    box-sizing: border-box; display: flex; align-items: flex-start; gap: 12px; max-width: 560px;
    margin: 0 auto 14px; padding: 14px 16px; border-radius: 14px; text-decoration: none;
    border: 1px solid rgba(248, 113, 113, 0.4); background: rgba(248, 113, 113, 0.08);
    color: #e6e3db; font-size: 0.9rem; line-height: 1.45;
  }
  .fresh-banner strong { color: #fca5a5; }
  .fresh-banner:hover { border-color: rgba(248, 113, 113, 0.7); }
  .fresh-dot {
    flex: 0 0 10px; height: 10px; margin-top: 5px; border-radius: 50%; background: #f87171;
    box-shadow: 0 0 10px rgba(248, 113, 113, 0.8); animation: fresh-pulse 1.6s ease-in-out infinite;
  }
  @keyframes fresh-pulse { 50% { opacity: 0.35; } }
  @media (prefers-reduced-motion: reduce) { .fresh-dot { animation: none; } }
  .rest-note { margin: 0 0 14px; color: #c9c5bc; font-size: 0.92rem; }

  .rematches, .practice { max-width: 560px; margin: 22px auto 0; }
  .rematches h2 { margin: 0 0 10px; color: #c9c5bc; font-size: 0.8rem; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; }
  .rematches ul { list-style: none; margin: 0; padding: 0; border: 1px solid #2a2928; border-radius: 14px; overflow: hidden; }
  .rematch { display: flex; align-items: center; gap: 14px; padding: 13px 16px; background: #151412; }
  .rematch + .rematch { border-top: 1px solid #262521; }
  .rematch.won { opacity: 0.6; }
  .rematch-points {
    flex: 0 0 44px; height: 44px; display: grid; place-items: center; border-radius: 12px;
    color: #72f495; background: rgba(68, 204, 68, 0.1); border: 1px solid rgba(101, 245, 140, 0.25);
    font-size: 0.95rem; font-weight: 900;
  }
  .rematch-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .rematch-text strong { color: #f2f0ec; font-size: 0.93rem; }
  .rematch-text span { color: #8f8c85; font-size: 0.8rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rematch-go {
    flex: 0 0 auto; padding: 9px 14px; border-radius: 10px; background: #43c76a; color: #06140a;
    font-size: 0.85rem; font-weight: 850; text-decoration: none;
  }
  .rematch-go:hover { background: #56d67d; }
  .rematch-state { flex: 0 0 auto; color: #8f8c85; font-size: 0.8rem; font-weight: 700; }
  .won-state { color: #72f495; }

  .practice {
    box-sizing: border-box; padding: 22px 22px 20px; border: 1px solid #2a2928; border-radius: 16px;
    background: #131210; text-align: left;
  }
  .practice h2 { margin: 6px 0 0; color: #f2f0ec; font-size: 1.3rem; font-weight: 900; }
  .practice .focus-copy { margin: 8px 0 0; max-width: none; }
  .practice-copy { margin: 8px 0 14px; color: #8f8c85; font-size: 0.86rem; line-height: 1.5; }
  .secondary-cta {
    display: inline-block; padding: 11px 16px; border-radius: 11px; border: 1px solid #3a3833;
    background: #1d1c19; color: #e6e3db; font-size: 0.9rem; font-weight: 800; text-decoration: none;
  }
  .secondary-cta:hover { border-color: #43c76a; }
  .wrap > .pack-meta, .wrap > .upsell { max-width: 560px; margin-left: auto; margin-right: auto; text-align: center; justify-content: center; }
  .pack-meta a { color: #72f495; font-weight: 800; }

  @media (max-width: 700px) {
    .wrap { padding: 30px 16px 56px; }
    .ledger-won { font-size: 3rem; }
    .rematch { padding: 12px; gap: 10px; }
    .pack-hero { padding: 28px 18px 24px; }
  }
  @media (max-width: 430px) {
    .pack-hero .cta { width: 100%; box-sizing: border-box; min-width: 0; }
  }
</style>
