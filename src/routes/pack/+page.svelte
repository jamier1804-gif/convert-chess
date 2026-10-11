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
  import GameIntro from '$lib/components/GameIntro.svelte';
  import { currentUser, authLoading, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { track } from '$lib/analytics';
  import { CATEGORY_LABEL, type EndgameCategory } from '$lib/endgame/categories';
  import { KIND_LABEL } from '$lib/training/drills';
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from '$lib/import';
  import type { Platform } from '$lib/import/types';
  import { describeWhen, isFreeWeekOver, isPackExpired, packProgress } from '$lib/pack/build';
  import { nextPackHref } from '$lib/pack/play';
  import { cachePack } from '$lib/pack/cache';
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
    focus: 'Building practice around the pattern',
    save: 'Saving this week’s plan',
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
    if (code === 'empty') return 'We couldn’t find enough positions to build your plan yet.';
    return 'Something went wrong building your plan. Try again.';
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
      cachePack(user.id, pack);
    } catch {
      errorText = 'We couldn’t load this week’s plan. Reload the page to try again.';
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

  $: progress = pack ? packProgress(pack) : null;
  // The start screen shown each time the pack opens, like a practice mode's.
  let showIntro = true;
  const PACK_INTRO = {
    name: 'This Week’s Plan',
    accent: '#43c76a',
    icon: '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    objective: `Three short sessions built around the endgames costing you points.`,
  };

  const capitalise = (text: string) => text[0].toUpperCase() + text.slice(1);

  function weaknessName(category: EndgameCategory): string {
    return category === 'other' ? 'mixed-material endings' : CATEGORY_LABEL[category].toLowerCase();
  }

  function introRules(p: TrainingPack, premium: boolean): string[] {
    const onWeakness = p.drills.filter((d) => d.meta.category === p.weakness).length;
    const games = p.drills.filter((d) => d.meta.source === 'game').length;
    const site = p.drills.filter((d) => d.meta.source === 'site').length;
    const total = p.drills.length;
    const share = onWeakness === total ? ' Every drill here works on it.' : onWeakness ? ` ${onWeakness} of these ${total} drills work on it.` : '';
    const rules = [p.diagnosis?.reason
      ? `${p.diagnosis.reason}${share}`
      : `Your main focus this week is ${weaknessName(p.weakness)}, based on the problems that appeared most often in your games and practice.${share}`];
    const mix = [
      games ? `${games} ${games === 1 ? 'comes' : 'come'} from your own games, where a win or draw slipped away.` : null,
      site ? `${site} ${site === 1 ? 'is a position' : 'are positions'} you missed in the practice modes.` : null,
    ].filter((line): line is string => !!line);
    if (mix.length) rules.push(mix.join(' '));
    rules.push(
      games
        ? 'Only your first try counts. Miss one from your games and it comes back next week.'
        : 'Only your first try counts.',
    );
    const when = describeWhen(p.expiresAt);
    rules.push(
      premium
        ? `${capitalise(when)} we rescan your games and practice-mode runs and build next week’s pack around what’s costing you most.`
        : `Your free week ends ${when}. Premium rescans your games and practice-mode runs every week for a fresh plan.`,
    );
    return rules;
  }

  function startFromIntro() {
    if (!pack || !progress) return;
    if (progress.finished) {
      showIntro = false;
      showDrills = true;
      return;
    }
    track('pack_intro_started', { done: progress.done });
    void goto(nextPackHref(pack));
  }

  function seeDrills() {
    showIntro = false;
    showDrills = true;
  }

  $: nextIndex = pack ? pack.drills.findIndex((d) => !pack?.results[d.id]) : -1;

  type PlanSession = {
    name: string;
    description: string;
    start: number;
    end: number;
    done: number;
    correct: number;
    total: number;
    finished: boolean;
  };

  const SESSION_COPY = [
    ['Replay the evidence', 'Start with the positions that exposed the problem.'],
    ['Build the pattern', 'Repeat the key decisions until they feel familiar.'],
    ['Prove it sticks', 'Finish with a mixed test under pressure.'],
  ] as const;

  function planSessions(p: TrainingPack): PlanSession[] {
    const base = Math.floor(p.drills.length / SESSION_COPY.length);
    const extra = p.drills.length % SESSION_COPY.length;
    let start = 0;
    return SESSION_COPY.map(([name, description], index) => {
      const total = base + (index < extra ? 1 : 0);
      const end = start + total;
      const slice = p.drills.slice(start, end);
      const done = slice.filter((d) => p.results[d.id]).length;
      const correct = slice.filter((d) => p.results[d.id]?.correct).length;
      const session = { name, description, start, end, done, correct, total, finished: total > 0 && done >= total };
      start = end;
      return session;
    }).filter((session) => session.total > 0);
  }

  function confidenceLabel(p: TrainingPack): string {
    if (p.diagnosis?.confidence === 'high') return 'Strong signal';
    if (p.diagnosis?.confidence === 'medium') return 'Clear signal';
    return 'Early signal';
  }

  function evidenceLabels(p: TrainingPack): string[] {
    const d = p.diagnosis;
    if (!d) return [];
    return [
      d.carryOvers ? `${d.carryOvers} returning` : null,
      d.gameMistakes ? `${d.gameMistakes} from your games` : null,
      d.siteMisses ? `${d.siteMisses} practice ${d.siteMisses === 1 ? 'miss' : 'misses'}` : null,
      !d.carryOvers && !d.gameMistakes && !d.siteMisses && d.candidateEndgames
        ? `Seen in ${d.candidateEndgames} recent ${d.candidateEndgames === 1 ? 'game' : 'games'}`
        : null,
    ].filter((label): label is string => !!label);
  }

  $: sessions = pack ? planSessions(pack) : [];
  $: activeSessionIndex = Math.max(0, sessions.findIndex((session) => !session.finished));
  $: completedSessions = sessions.filter((session) => session.finished).length;
  let showDrills = false;
</script>

<svelte:head>
  <title>This week’s plan — ConvertChess</title>
  <meta name="description" content="A weekly set of drills built from the endgames you misplayed in your own games." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="wrap">
  {#if phase === 'loading'}
    <p class="muted">Loading…</p>

  {:else if phase === 'form'}
    <span class="eyebrow">Personal training</span>
    <h1 class="form-title">Build this week’s plan</h1>
    <p class="lead form-lead">We find the endgames that cost you points, turn them into playable positions, and organise the work into three short sessions.</p>
    <div class="plan-preview" aria-label="What your plan includes">
      <span><strong>1</strong> Replay your mistakes</span>
      <span><strong>2</strong> Repair the pattern</span>
      <span><strong>3</strong> Prove it sticks</span>
    </div>
    <p class="lead">
      {#if $isPremium}Your plan refreshes from your latest games every week.{:else}Your first plan is free. Premium rebuilds it from your latest games every week after that.{/if}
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
      <button class="cta" type="submit">Find what’s costing me points →</button>
    </form>
    <button class="link" on:click={buildWithoutGames}>Create a plan without scanning my games</button>

  {:else if phase === 'building'}
    <span class="eyebrow">Building your plan</span>
    <h1>{$currentUser ? 'Turning your mistakes into training' : 'Finding the endgames that cost you points'}</h1>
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
    <div class="scan-progress" aria-hidden="true"><span></span></div>
    <p class="scan-purpose">Looking for wins that slipped away, draws that became losses, and patterns that keep returning.</p>
    <div class="scan-note">
      <strong>Your games stay private to this scan.</strong>
      <span>The analysis runs on your device and can take up to a minute. If you leave, it carries on next time.</span>
    </div>

  {:else if phase === 'preview'}
    <span class="eyebrow">Scan complete</span>
    {#if previewGames.length}
      <h1 class="preview-title">
        We found {previewGames.length} {previewGames.length === 1 ? 'endgame' : 'endgames'} worth replaying
      </h1>
      <p class="lead">These are real positions where a win or draw slipped away. Your plan starts by giving you another chance against the engine.</p>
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
      <p class="lead">Your plan will establish a baseline across the endgame types instead.</p>
    {/if}
    <p class="lead preview-signin">Sign in to save your three-session plan and start with the first position. It’s free.</p>
    <button class="cta" on:click={requestSignIn}>Save my plan and start →</button>

  {:else if phase === 'locked'}
    <span class="eyebrow">This week’s plan</span>
    <h1>Your first training plan is complete</h1>
    {#if pack}
      {@const last = packProgress(pack)}
      <p class="lead">Last week you got {last.correct} of {last.total} drills right.</p>
    {/if}
    <p class="lead">Premium checks your latest games every week and builds the next three-session plan around the problems that keep returning.</p>
    <a class="cta" href="/pricing">Start 7-day free trial →</a>

  {:else if phase === 'error'}
    <h1>Couldn’t build your plan</h1>
    <p class="lead">{errorText}</p>
    <button class="cta" on:click={() => location.reload()}>Try again</button>

  {:else if phase === 'ready' && pack && progress}
    {#if showIntro}
      <GameIntro
        game={PACK_INTRO}
        rules={introRules(pack, $isPremium)}
        rulesTitle="This week"
        playLabel={progress.finished ? 'See your drills' : progress.done ? 'Continue' : 'Start'}
        backHref="/"
        backLabel="Back to home"
        on:start={startFromIntro}
      >
        <p class="intro-count">
          {#if progress.finished}<strong>{progress.correct}/{progress.total}</strong> correct
          {:else}<strong>{progress.done}/{progress.total}</strong> done{/if}
        </p>
        <ol class="dots intro-dots" style={`--n: ${pack.drills.length}`} aria-hidden="true">
          {#each pack.drills as d, i (d.id)}
            {@const result = pack.results[d.id]}
            <li class:ok={result?.correct} class:bad={result && !result.correct} class:next={!result && i === nextIndex}></li>
          {/each}
        </ol>
        <p class="pack-meta intro-meta">
          <button type="button" class="meta-link" on:click={changeAccount}>
            {pack.username ? `${pack.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}: ${pack.username}` : 'Add your games'}
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" class="meta-link" on:click={seeDrills}>See all drills</button>
        </p>
      </GameIntro>
    {/if}
    <section class="pack-hero">
      <span class="eyebrow">This week’s focus</span>
      <h1>{capitalise(weaknessName(pack.weakness))}</h1>
      <p class="focus-copy">{pack.diagnosis?.reason ?? 'This pattern appeared most often across your recent games and practice.'}</p>
      <div class="diagnosis-evidence" aria-label="Evidence behind this focus">
        <span class="confidence" data-confidence={pack.diagnosis?.confidence ?? 'low'}>{confidenceLabel(pack)}</span>
        {#each evidenceLabels(pack) as label}<span>{label}</span>{/each}
      </div>
      <div class="session-summary"><strong>{completedSessions}/{sessions.length}</strong> sessions complete</div>
      {#if !progress.finished}
        <a class="cta" href={nextPackHref(pack)}>{progress.done ? `Continue session ${activeSessionIndex + 1}` : 'Start session 1'} <span aria-hidden="true">→</span></a>
      {:else}
        <p class="pack-complete">Plan complete · {progress.correct} of {progress.total} correct</p>
      {/if}
      <p class="pack-meta">
        <span>{$isPremium ? 'New pack' : 'Free week ends'} {describeWhen(pack.expiresAt)}</span>
        <span aria-hidden="true">·</span>
        <button type="button" class="meta-link" on:click={changeAccount}>
          {pack.username ? `${pack.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}: ${pack.username}` : 'Add your games'}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" class="meta-link" aria-expanded={showDrills} on:click={() => (showDrills = !showDrills)}>
          {showDrills ? 'Hide positions' : 'See all positions'}
        </button>
      </p>
      {#if !$isPremium}
        <p class="upsell">
          This is your free week.
          <a href="/pricing">Premium</a> builds a fresh plan from your latest games every week.
        </p>
      {/if}
    </section>

    <ol class="sessions" aria-label="This week's sessions">
      {#each sessions as session, i}
        <li class:finished={session.finished} class:active={!progress.finished && i === activeSessionIndex}>
          <span class="session-number">{session.finished ? '✓' : i + 1}</span>
          <span class="session-copy">
            <strong>{session.name}</strong>
            <span>{session.description}</span>
          </span>
          <span class="session-progress">
            {#if session.finished}{session.correct}/{session.total} correct{:else}{session.done}/{session.total}{/if}
          </span>
        </li>
      {/each}
    </ol>

    {#if showDrills}
      <ol class="drills drill-list">
        {#each pack.drills as d, i (d.id)}
          {@const result = pack.results[d.id]}
          <li data-kind={d.kind} class:completed={!!result}>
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
  .diagnosis-evidence { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 14px; }
  .diagnosis-evidence span {
    padding: 5px 9px; border: 1px solid #34322e; border-radius: 999px;
    background: rgba(255, 255, 255, 0.025); color: #9e9a92; font-size: 0.68rem; font-weight: 800;
  }
  .diagnosis-evidence .confidence[data-confidence='medium'],
  .diagnosis-evidence .confidence[data-confidence='high'] {
    border-color: rgba(101, 245, 140, 0.3); background: rgba(68, 204, 68, 0.09); color: #72f495;
  }
  .session-summary { margin: 22px 0 18px; color: #8f8c85; font-size: 0.86rem; font-weight: 700; }
  .session-summary strong { color: #72f495; font-size: 1.25rem; font-weight: 900; }
  .dots {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 14px));
    justify-content: center;
    gap: 6px;
    margin: 22px 0 26px;
    padding: 0;
    list-style: none;
  }
  .dots li { aspect-ratio: 1; border-radius: 50%; background: #2e2d29; }
  .dots li.ok { background: #57e07c; box-shadow: 0 0 8px rgba(68, 204, 68, 0.45); }
  .dots li.bad { background: #f87171; }
  .dots li.next { background: transparent; box-shadow: inset 0 0 0 2px #e6e3db; }
  .pack-hero .cta {
    margin: 0;
    min-width: 220px;
    padding: 15px 28px;
    font-size: 1.05rem;
    box-shadow: 0 0 18px rgba(68, 204, 68, 0.2);
  }
  .pack-complete { margin: 0; color: #72f495; font-size: 1rem; font-weight: 800; }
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
  .intro-count { margin: 0 0 10px; color: #8f8c85; font-size: 0.85rem; font-weight: 700; }
  .intro-count strong { color: #72f495; font-size: 1.15rem; font-weight: 900; }
  .intro-dots { margin: 0 0 12px; grid-template-columns: repeat(var(--n), minmax(0, 12px)); gap: 5px; }
  .intro-meta { margin: 0; }
  .sessions {
    display: flex; flex-direction: column; gap: 8px; max-width: 560px;
    margin: 14px auto 0; padding: 0; list-style: none;
  }
  .sessions li {
    display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; gap: 12px; align-items: center;
    padding: 14px 16px; border: 1px solid #292824; border-radius: 14px;
    background: linear-gradient(145deg, #181714, #12110f); color: #8f8c85;
  }
  .sessions li.active { border-color: rgba(101, 245, 140, 0.38); box-shadow: inset 3px 0 #43c76a; }
  .sessions li.finished { opacity: 0.72; }
  .session-number {
    display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%;
    background: #22211e; color: #b8b4ab; font-size: 0.78rem; font-weight: 900;
  }
  .sessions li.active .session-number, .sessions li.finished .session-number {
    background: rgba(68, 204, 68, 0.12); color: #72f495;
  }
  .session-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .session-copy strong { color: #e6e3db; font-size: 0.92rem; }
  .session-copy span { font-size: 0.8rem; line-height: 1.35; }
  .session-progress { white-space: nowrap; color: #77746d; font-size: 0.75rem; font-weight: 800; }
  .drills.drill-list { max-width: 560px; margin: 16px auto 0; padding: 0; }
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
    .plan-preview { grid-template-columns: 1fr; gap: 7px; margin-top: 18px; }
    .plan-preview span { min-height: 44px; }
    .pack-hero { padding: 28px 18px 24px; }
    .sessions li { grid-template-columns: 34px minmax(0, 1fr); padding: 12px; }
    .session-progress { grid-column: 2; }
    .drills { grid-template-columns: 1fr; }
  }
  @media (max-width: 430px) {
    .pack-hero .cta { width: 100%; box-sizing: border-box; min-width: 0; }
  }
</style>
