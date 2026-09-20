<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import ProfileCropModal from '$lib/components/ProfileCropModal.svelte';
  import SubscriptionSection from '$lib/components/SubscriptionSection.svelte';
  import { loginDates, memberSince, pieceSet, boardTheme, userName, avatarPiece, customAvatarUrl } from '$lib/stores/progress';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { loadUserTier, isPremium } from '$lib/stores/tier';
  import { onMount } from 'svelte';
  import { authedFetch } from '$lib/authedFetch';
  import { GAMES } from '$lib/data/skills';
  import { readGameStats, type StatTile } from '$lib/skill/gameStats';
  import { diagnosis } from '$lib/import/diagnosisStore';
  import { diagnosisHistory, previousCategoryStat } from '$lib/import/diagnosisHistory';
  import { diagnosisOutcome } from '$lib/import/diagnosisOutcome';
  import { CATEGORY_LABEL } from '$lib/endgame/categories';
  import { repairPlan, completedSessionCount, currentSessionNumber, REPAIR_PLAN_SESSIONS } from '$lib/training/repairPlan';
  import '$lib/styles/theme.css';

  onMount(() => {
    const unsub = currentUser.subscribe(u => {
      // Refresh tier on every visit so a webhook-driven upgrade lands
      // without requiring a hard reload.
      if (u?.id) loadUserTier(u.id);
      gameCards = buildGameCards(); // refresh arcade stats from localStorage
      if (u?.id) void loadEndgameStats();
    });
    return unsub;
  });

  // ── ENDGAME ACCURACY BY TYPE ─────────────────────────────────────────────
  // Server-side, cross-mode: first-exposure accuracy bucketed by endgame
  // category (pawn / rook / minor / queen / other), from /api/skill-attempts.
  interface CategoryStat {
    category: string; label: string; attempts: number; correct: number;
    accuracy: number | null; trend: 'up' | 'down' | 'flat' | null;
    enoughData: boolean; lastAttemptAt: string | null;
  }
  let endgameStats: CategoryStat[] = [];
  let endgameWeakest: string | null = null;
  let endgameMinAttempts = 8;
  let endgameLoaded = false;

  $: storedDiagnosis = $diagnosis;
  $: diagnosedCategory = storedDiagnosis?.diagnosis.weakest ?? null;
  $: profileOutcome = storedDiagnosis && diagnosedCategory
    ? diagnosisOutcome(storedDiagnosis.positions, storedDiagnosis.unexplained, CATEGORY_LABEL[diagnosedCategory])
    : null;
  $: diagnosedStat = diagnosedCategory
    ? storedDiagnosis?.diagnosis.categories.find((c) => c.category === diagnosedCategory) ?? null
    : null;
  $: previousDiagnosisStat = storedDiagnosis && diagnosedCategory
    ? previousCategoryStat($diagnosisHistory, storedDiagnosis.username, diagnosedCategory, storedDiagnosis.storedAt)
    : null;
  $: diagnosisDelta = diagnosedStat?.lossRate != null && previousDiagnosisStat?.stat.lossRate != null
    ? diagnosedStat.lossRate - previousDiagnosisStat.stat.lossRate
    : null;
  $: diagnosisDays = previousDiagnosisStat && storedDiagnosis
    ? Math.max(1, Math.round((Date.parse(storedDiagnosis.storedAt) - Date.parse(previousDiagnosisStat.storedAt)) / 86_400_000))
    : 0;
  $: activePlan = $repairPlan?.diagnosisAt === storedDiagnosis?.storedAt ? $repairPlan : null;
  $: planComplete = completedSessionCount(activePlan);
  $: nextPlanSession = currentSessionNumber(activePlan);

  $: endgameWeakestStat = endgameStats.find((c) => c.category === endgameWeakest) ?? null;

  async function loadEndgameStats() {
    try {
      const res = await authedFetch('/api/skill-attempts?range=all');
      if (!res.ok) { endgameLoaded = true; return; }
      const d = await res.json();
      endgameStats = Array.isArray(d?.categories) ? d.categories : [];
      endgameWeakest = d?.weakestCategory ?? null;
      endgameMinAttempts = d?.minAttempts ?? 8;
    } catch { /* offline — leave empty */ }
    endgameLoaded = true;
  }

  $: endgamePlayed = endgameStats.some((c) => c.attempts > 0);

  // ── PER-GAME ARCADE STATS ─────────────────────────────────────────────────
  // One uniform stat card per minigame, built from each game's localStorage
  // blob. Order follows the taxonomy; empty games show a "not played yet" state.
  interface GameStatCard {
    key: string; name: string; route: string; accent: string; icon: string;
    played: boolean; tiles: StatTile[];
  }

  // The preview card shows only the basic tiles; the full trend graph +
  // breakdowns live on the per-mode detail page (/profile/stats/[game]),
  // both fed by the shared readGameStats() reader.
  function buildGameCards(): GameStatCard[] {
    return GAMES.map((g) => {
      const d = readGameStats(g.key);
      return { key: g.key, name: g.name, route: g.route, accent: g.accent, icon: g.icon, played: d.played, tiles: d.tiles };
    });
  }

  // Empty on SSR/first render (avoids hydration mismatch); filled on mount.
  let gameCards: GameStatCard[] = GAMES.map((g) => ({
    key: g.key, name: g.name, route: g.route, accent: g.accent, icon: g.icon, played: false, tiles: [],
  }));


  // ── PROFILE EDIT STATE ────────────────────────────────────────────────────
  let editingName = false;
  let nameInput = '';
  let showPiecePicker = false;
  let fileInput: HTMLInputElement;

  // ── CROP MODAL STATE ──────────────────────────────────────────────────────
  // Open the modal by setting cropImageSrc; ProfileCropModal handles drag /
  // zoom / output and emits the cropped JPEG back via the `apply` event.
  let cropImageSrc = '';

  function onCropApply(e: CustomEvent<string>) {
    customAvatarUrl.set(e.detail);
    cropImageSrc = '';
    showPiecePicker = false;
  }

  function onCropCancel() {
    cropImageSrc = '';
  }

  const PIECE_OPTIONS = [
    { symbol: '♔', label: 'White King' },
    { symbol: '♕', label: 'White Queen' },
    { symbol: '♖', label: 'White Rook' },
    { symbol: '♗', label: 'White Bishop' },
    { symbol: '♘', label: 'White Knight' },
    { symbol: '♙', label: 'White Pawn' },
    { symbol: '♚', label: 'Black King' },
    { symbol: '♛', label: 'Black Queen' },
    { symbol: '♜', label: 'Black Rook' },
    { symbol: '♝', label: 'Black Bishop' },
    { symbol: '♞', label: 'Black Knight' },
    { symbol: '♟', label: 'Black Pawn' },
  ];

  function startEditName() {
    nameInput = $userName;
    editingName = true;
  }

  function saveName() {
    const trimmed = nameInput.trim();
    if (trimmed) userName.set(trimmed);
    editingName = false;
  }

  function handleNameKey(e: KeyboardEvent) {
    if (e.key === 'Enter') saveName();
    if (e.key === 'Escape') editingName = false;
  }

  function selectPiece(symbol: string) {
    avatarPiece.set(symbol);
    customAvatarUrl.set(null);
    showPiecePicker = false;
  }

  function triggerUpload() {
    fileInput.click();
  }

  function handlePhotoUpload(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      // Setting cropImageSrc both mounts ProfileCropModal and provides its
      // source image. The component resets its own drag / zoom state on mount.
      cropImageSrc = ev.target?.result as string;
      showPiecePicker = false;
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-selected
    (e.target as HTMLInputElement).value = '';
  }

  function removePhoto() {
    customAvatarUrl.set(null);
    showPiecePicker = false;
  }

  // ── STREAK CALENDAR ───────────────────────────────────────────────────────
  const DAY_NAMES = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  $: last7 = (() => {
    const dates = $loginDates;
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { label: DAY_NAMES[d.getDay()], active: dates.includes(d.toDateString()) };
    });
  })();

  // Consecutive login days ending today (or yesterday if today not yet logged).
  $: loginStreakCount = (() => {
    const set = new Set($loginDates);
    let count = 0;
    const d = new Date();
    // If today isn't logged yet, start from yesterday so a streak isn't reset before logging.
    if (!set.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (set.has(d.toDateString())) {
      count++;
      d.setDate(d.getDate() - 1);
    }
    return count;
  })();
</script>

<svelte:head>
  <title>Your Progress — ConvertChess</title>
  <meta name="description" content="Track your stats, streaks, and best runs across every ConvertChess mode." />
</svelte:head>

<div class="page">

  <Navbar showStreakAndProfile={true} sticky={true} />

  <main class="content">

    <!-- ── SUBSCRIPTION ───────────────────────────────────────────────────────
         Free users still see the upgrade pitch here (primary conversion
         surface). Premium users get their management strip on /account
         instead, so the profile stays clean for happy paying customers. -->
    {#if !$isPremium}
      <SubscriptionSection />
    {/if}

    <!-- ── HERO ─────────────────────────────────────────────────────────────── -->
    <div class="hero-grid">

      <!-- Identity -->
      <div class="identity-card card">
        {#if !$currentUser}
          <button class="guest-banner" on:click={showSignInModal}>
            <div class="guest-banner-text">
              <strong>Save your progress</strong>
              <span>Create a free account to sync this diagnosis, plan and streak across devices.</span>
            </div>
            <span class="guest-banner-cta">Create free account →</span>
          </button>
        {/if}
        <div class="id-top-row">
          <!-- Avatar with piece picker -->
          <div class="id-avatar-wrap">
            <button class="id-avatar" on:click={() => showPiecePicker = !showPiecePicker} title="Change avatar" aria-label="Change avatar">
              {#if $customAvatarUrl}
                <img src={$customAvatarUrl} alt="Profile" class="avatar-photo" />
              {:else}
                <span class="avatar-piece">{$avatarPiece}</span>
              {/if}
            </button>
            <span class="avatar-edit-hint" aria-hidden="true">✎</span>

            <!-- Hidden file input -->
            <input
              bind:this={fileInput}
              type="file"
              accept="image/*"
              style="display:none"
              on:change={handlePhotoUpload}
            />

            {#if showPiecePicker}
              <div class="piece-picker-popover">
                <div class="pp-title">Chess pieces</div>
                <div class="pp-grid">
                  {#each PIECE_OPTIONS as opt}
                    <button
                      class="pp-btn"
                      class:pp-active={!$customAvatarUrl && $avatarPiece === opt.symbol}
                      title={opt.label}
                      on:click={() => selectPiece(opt.symbol)}
                    >{opt.symbol}</button>
                  {/each}
                </div>
                <div class="pp-divider"></div>
                <button class="pp-upload-btn" on:click={triggerUpload}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload photo
                </button>
                {#if $customAvatarUrl}
                  <button class="pp-remove-btn" on:click={removePhoto}>Remove photo</button>
                {/if}
              </div>
            {/if}
          </div>

          <!-- Name + since -->
          <div class="id-info">
            {#if editingName}
              <div class="id-name-edit-row">
                <input
                  class="id-name-input"
                  bind:value={nameInput}
                  on:keydown={handleNameKey}
                  on:blur={saveName}
                  maxlength={24}
                />
              </div>
            {:else}
              <div class="id-name-row">
                <h1 class="id-name">{$currentUser ? $userName : 'Local player'}</h1>
                <button class="id-edit-btn" on:click={startEditName} title="Edit name" aria-label="Edit name">✎</button>
              </div>
            {/if}
            <p class="id-since">{$currentUser ? `Member since ${$memberSince || 'recently'}` : 'Progress stored on this device'}</p>
            {#if $currentUser}
              <div class="auth-row">
                <a class="account-link" href="/account">Account settings →</a>
              </div>
            {/if}
          </div>
        </div>

        <div class="id-streak">
          <svg viewBox="0 0 24 24" fill="none" class="fire-svg">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.2-2.2.6-3.3.7.3 1.2.9 1.9 1.8z" fill="#FF8800" stroke="#FF8800"/>
          </svg>
          <span class="streak-big">{loginStreakCount}</span>
          <div class="streak-text">
            <span class="streak-label">LOGIN STREAK</span>
            <span class="streak-sub">{loginStreakCount === 0 ? 'Log in today to start a streak' : 'Come back tomorrow to keep it alive'}</span>
          </div>
        </div>

        <div class="cal-row">
          {#each last7 as day}
            <div class="cal-col">
              <div class="cal-dot" class:active={day.active}></div>
              <span class="cal-label">{day.label}</span>
            </div>
          {/each}
        </div>

        <!-- Appearance is useful, but secondary to diagnosis and training. -->
        <details class="preferences">
          <summary><span>Appearance preferences</span><small>Pieces and board theme</small></summary>
          <div class="appearance-inline">
          <div class="settings-row">
            <div class="settings-label">Piece Style</div>
            <div class="piece-toggle">
              <button
                class="piece-btn"
                class:active={$pieceSet === 'cburnett'}
                on:click={() => pieceSet.set('cburnett')}
              >
                <img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMi41IDExLjYzVjZNMjAgOGg1IiBzdHJva2UtbGluZWpvaW49Im1pdGVyIi8+PHBhdGggZD0iTTIyLjUgMjVzNC41LTcuNSAzLTEwLjVjMCAwLTEtMi41LTMtMi41cy0zIDIuNS0zIDIuNWMtMS41IDMgMyAxMC41IDMgMTAuNSIgZmlsbD0iI2ZmZiIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0ibWl0ZXIiLz48cGF0aCBkPSJNMTEuNSAzN2M1LjUgMy41IDE1LjUgMy41IDIxIDB2LTdzOS00LjUgNi0xMC41Yy00LTYuNS0xMy41LTMuNS0xNiA0VjI3di0zLjVjLTMuNS03LjUtMTMtMTAuNS0xNi00LTMgNiA1IDEwIDUgMTBWMzd6IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTExLjUgMzBjNS41LTMgMTUuNS0zIDIxIDBtLTIxIDMuNWM1LjUtMyAxNS41LTMgMjEgMG0tMjEgMy41YzUuNS0zIDE1LjUtMyAyMSAwIi8+PC9nPjwvc3ZnPg==" alt="cburnett king" class="piece-preview" />
                <span>Lichess</span>
              </button>
              <button
                class="piece-btn"
                class:active={$pieceSet === 'custom'}
                on:click={() => pieceSet.set('custom')}
              >
                <img src="/pieces/cburnett/wK.svg" alt="custom king" class="piece-preview" />
                <span>Default</span>
              </button>
            </div>
          </div>

          <div class="settings-row">
            <div class="settings-label">Board Theme</div>
            <div class="piece-toggle">
              <button
                class="piece-btn"
                class:active={$boardTheme === 'green'}
                on:click={() => boardTheme.set('green')}
              >
                <span class="board-swatch board-swatch-green"></span>
                <span>Green</span>
              </button>
              <button
                class="piece-btn"
                class:active={$boardTheme === 'brown'}
                on:click={() => boardTheme.set('brown')}
              >
                <span class="board-swatch board-swatch-brown"></span>
                <span>Brown</span>
              </button>
              <button
                class="piece-btn"
                class:active={$boardTheme === 'blue'}
                on:click={() => boardTheme.set('blue')}
              >
                <span class="board-swatch board-swatch-blue"></span>
                <span>Blue</span>
              </button>
              <button
                class="piece-btn"
                class:active={$boardTheme === 'pink'}
                on:click={() => boardTheme.set('pink')}
              >
                <span class="board-swatch board-swatch-pink"></span>
                <span>Pink</span>
              </button>
            </div>
          </div>
          </div>
        </details>
      </div>

      <section class="diagnosis-card card">
        {#if storedDiagnosis && diagnosedCategory && profileOutcome}
          <span class="profile-kicker">Latest game diagnosis</span>
          <h2>{profileOutcome.headline}</h2>
          <p>{profileOutcome.explanation}</p>
          {#if diagnosisDelta != null}
            <div class="diagnosis-trend" class:improving={diagnosisDelta < 0} class:worsening={diagnosisDelta > 0}>
              <strong>
                {diagnosisDelta < 0 ? '↓' : diagnosisDelta > 0 ? '↑' : '→'}
                {Math.abs(Math.round(diagnosisDelta))} percentage points
              </strong>
              <span>{diagnosisDelta < 0 ? 'fewer losses' : diagnosisDelta > 0 ? 'more losses' : 'no change'} than your analysis {diagnosisDays} {diagnosisDays === 1 ? 'day' : 'days'} ago</span>
            </div>
          {:else}
            <div class="diagnosis-trend baseline">
              <strong>Your baseline</strong>
              <span>Re-analyse after more games to measure whether this leak improves.</span>
            </div>
          {/if}
          <div class="diagnosis-meta">
            <span><strong>{storedDiagnosis.gamesPulled}</strong> games read</span>
            <span><strong>{storedDiagnosis.reachedEndgame}</strong> endings reached</span>
            <span><strong>{storedDiagnosis.positions.length}</strong> verified turns</span>
          </div>
          {#if profileOutcome.canPrescribe}
            <a class="diagnosis-action" href="/plan">
              <span>
                <small>{planComplete ? `Session ${nextPlanSession}` : 'Your prescribed work'}</small>
                <strong>{planComplete ? 'Continue your repair plan' : 'Start your repair plan'}</strong>
              </span>
              <span>{planComplete}/{REPAIR_PLAN_SESSIONS} →</span>
            </a>
          {:else}
            <div class="no-plan-note"><strong>No programme prescribed</strong><span>Your evidence does not support selling you endgame repair yet.</span></div>
            <a class="text-action" href="/">Re-analyse after more games →</a>
          {/if}
        {:else}
          <span class="profile-kicker">Personal diagnosis</span>
          <h2>Find the decision you repeat.</h2>
          <p>Connect a Lichess or Chess.com username. We will compare verified turning points and tell you whether there is enough evidence for a plan.</p>
          <a class="diagnosis-action empty-action" href="/">
            <span><small>No sign-up required</small><strong>Analyse my games</strong></span><span>→</span>
          </a>
        {/if}
      </section>

    </div>

    <!-- ── ENDGAME ACCURACY BY TYPE ───────────────────────────────────────── -->
    {#if endgameLoaded && endgamePlayed}
      <section class="eg-stats">
        <h2 class="gs-title">Endgame strengths &amp; weaknesses</h2>
        <p class="eg-sub">
          First-try accuracy by ending type, pooled across Safe or Blunder, Puzzle Rush,
          Convert It and Hold the Draw. A type needs {endgameMinAttempts} first-time attempts
          before it shows a real number.
        </p>

        {#if endgameWeakestStat}
          <div class="eg-callout">
            <span class="eg-callout-k">Weakest area</span>
            <span class="eg-callout-v">
              {endgameWeakestStat.label} — {endgameWeakestStat.accuracy}% first try
            </span>
          </div>
        {:else}
          <div class="eg-callout eg-callout-muted">
            <span class="eg-callout-k">Weakest area</span>
            <span class="eg-callout-v">
              Not enough data yet — no type has {endgameMinAttempts} first-time attempts.
            </span>
          </div>
        {/if}

        <div class="eg-rows">
          {#each endgameStats as c (c.category)}
            <div class="eg-row" class:eg-weak={c.enoughData && c.category === endgameWeakest} class:eg-thin={!c.enoughData}>
              <span class="eg-label">
                {c.label}
                {#if c.enoughData && c.category === endgameWeakest}<span class="eg-flag">weakest</span>{/if}
              </span>
              <div class="eg-bar-bg">
                {#if c.accuracy != null}
                  <div class="eg-bar" style="width: {c.accuracy}%"></div>
                {/if}
              </div>
              {#if c.enoughData}
                <span class="eg-val">
                  {#if c.trend === 'up'}<span class="eg-trend up" title="improving">▲</span>
                  {:else if c.trend === 'down'}<span class="eg-trend down" title="slipping">▼</span>
                  {:else}<span class="eg-trend flat" title="steady">–</span>{/if}
                  {c.accuracy}%
                  <span class="eg-n">{c.correct}/{c.attempts}</span>
                </span>
              {:else}
                <span class="eg-val eg-val-thin">
                  {#if c.attempts === 0}
                    no attempts yet
                  {:else}
                    {endgameMinAttempts - c.attempts} more to go
                  {/if}
                  <span class="eg-n">{c.attempts}/{endgameMinAttempts}</span>
                </span>
              {/if}
            </div>
          {/each}
        </div>
      </section>
    {/if}

    <!-- ── REPLAY YOUR ENDGAMES ─────────────────────────────────────────────
         The analysis + replay flow lives on the homepage now (it needs the
         browser engine for the blunder sweep, which this page can't run).
         Pointing there beats a second, weaker import path that produced
         replay positions with no "you were winning, then blundered" gate. -->
    <a class="replay-band" href={storedDiagnosis?.positions.length ? '/plan' : '/'}>
      <div class="rb-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" />
        </svg>
      </div>
      <div class="rb-text">
        <span class="rb-title">{storedDiagnosis?.positions.length ? 'Replay your verified turning points' : 'Analyse your recent games'}</span>
        <span class="rb-desc">
          {storedDiagnosis?.positions.length
            ? `${storedDiagnosis.positions.length} position${storedDiagnosis.positions.length === 1 ? '' : 's'} ready from immediately before the result changed.`
            : 'Find out whether your losses contain a repeatable endgame decision — and only get a programme when the evidence supports one.'}
        </span>
      </div>
      <span class="rb-cta">{storedDiagnosis?.positions.length ? 'Open evidence →' : 'Go to analysis →'}</span>
    </a>

    <!-- ── GAME STATS ──────────────────────────────────────────────────────── -->
    <section class="game-stats">
      <h2 class="gs-title">Game Stats</h2>
      <div class="gs-grid">
        {#each gameCards as g (g.key)}
          <a class="gs-card" href="/profile/stats/{g.key}" style="--accent: {g.accent}">
            <div class="gs-head">
              <div class="gs-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html g.icon}</svg>
              </div>
              <span class="gs-name">{g.name}</span>
              <span class="gs-play">Details →</span>
            </div>
            {#if g.played}
              <div class="gs-tiles">
                {#each g.tiles as t}
                  <div class="gs-tile">
                    <span class="gs-val">{t.value}</span>
                    <span class="gs-label">{t.label}</span>
                  </div>
                {/each}
              </div>
            {:else}
              <div class="gs-empty">
                <span class="gs-empty-text">Not played yet</span>
                <span class="gs-empty-cta">Play now →</span>
              </div>
            {/if}
          </a>
        {/each}
      </div>
    </section>

  </main>

  {#if cropImageSrc}
    <ProfileCropModal
      imageSrc={cropImageSrc}
      on:apply={onCropApply}
      on:cancel={onCropCancel}
    />
  {/if}

</div>

<style>
  .guest-banner {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    background: rgba(68, 204, 68, 0.07);
    border: 1px solid rgba(68, 204, 68, 0.2);
    border-radius: 12px;
    padding: 12px 16px;
    cursor: pointer;
    margin-bottom: 20px;
    text-align: left;
    transition: border-color 0.2s, background 0.2s;
  }
  .guest-banner:hover { border-color: rgba(68, 204, 68, 0.5); background: rgba(68, 204, 68, 0.11); }
  .guest-banner-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
  }
  .guest-banner-text strong {
    color: #ddd;
    font-size: 0.85rem;
  }
  .guest-banner-text span {
    color: #8f8c85;
    font-size: 0.78rem;
  }
  .guest-banner-cta { color: #44cc44; font-weight: 800; font-size: 0.85rem; white-space: nowrap; }

  .auth-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 6px;
    flex-wrap: wrap;
  }
  .account-link {
    font-size: 0.78rem;
    color: #666;
    text-decoration: none;
    padding: 4px 0;
    transition: color 0.15s;
  }
  .account-link:hover { color: #44cc44; }

  .page {
    min-height: 100vh;
    background: #0a0a09;
    font-family: 'Inter', sans-serif;
    color: #fff;
  }

  /* ── CONTENT ─────────────────────────────────────────────────────────────── */
  .content {
    max-width: 1240px;
    margin: 0 auto;
    padding: 48px 48px 80px;
    display: flex;
    flex-direction: column;
    gap: 32px;
  }

  /* ── CARDS ───────────────────────────────────────────────────────────────── */
  .card {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 20px;
    padding: 32px;
  }

  /* ── HERO GRID ───────────────────────────────────────────────────────────── */
  .hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
    gap: 24px;
    align-items: stretch;
  }

  /* Identity card */
  .identity-card {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .diagnosis-card { display: flex; flex-direction: column; justify-content: center; background: radial-gradient(circle at 100% 0%, rgba(67,199,106,0.1), transparent 43%), linear-gradient(150deg, #151712, #0d0e0c); border-color: rgba(67,199,106,0.22); }
  .profile-kicker { color: #62db84; font-size: 0.68rem; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; }
  .diagnosis-card h2 { margin: 10px 0; color: #f3f1eb; font-size: clamp(1.6rem, 3vw, 2.3rem); line-height: 1.1; letter-spacing: -0.035em; }
  .diagnosis-card > p { margin: 0; color: #aaa79f; line-height: 1.62; }
  .diagnosis-trend { display: flex; flex-direction: column; gap: 3px; margin-top: 17px; padding: 12px 13px; color: #a8a49c; background: rgba(255,255,255,0.025); border: 1px solid #292923; border-radius: 10px; }
  .diagnosis-trend strong { color: #d8d5ce; font-size: 0.84rem; }
  .diagnosis-trend span { font-size: 0.7rem; line-height: 1.4; }
  .diagnosis-trend.improving { border-color: rgba(67,199,106,0.27); background: rgba(67,199,106,0.06); }
  .diagnosis-trend.improving strong { color: #62db84; }
  .diagnosis-trend.worsening { border-color: rgba(224,113,92,0.27); background: rgba(224,113,92,0.055); }
  .diagnosis-trend.worsening strong { color: #ee8a75; }
  .diagnosis-trend.baseline strong { color: #bfdbfe; }
  .diagnosis-meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 22px; }
  .diagnosis-meta span { display: flex; flex-direction: column; gap: 3px; padding: 11px; color: #77746d; background: rgba(0,0,0,0.2); border: 1px solid #272821; border-radius: 10px; font-size: 0.67rem; }
  .diagnosis-meta strong { color: #dedbd4; font-size: 1.05rem; font-variant-numeric: tabular-nums; }
  .diagnosis-action { display: flex; align-items: center; justify-content: space-between; gap: 18px; margin-top: 18px; padding: 15px 16px; color: #62db84; text-decoration: none; background: rgba(67,199,106,0.08); border: 1px solid rgba(67,199,106,0.28); border-radius: 12px; font-weight: 900; }
  .diagnosis-action > span:first-child { display: flex; flex-direction: column; gap: 3px; }
  .diagnosis-action small { color: #78a881; font-size: 0.62rem; letter-spacing: 0.08em; text-transform: uppercase; }
  .diagnosis-action strong { color: #e9e6df; font-size: 0.9rem; }
  .diagnosis-action:hover { border-color: rgba(67,199,106,0.55); background: rgba(67,199,106,0.12); }
  .empty-action { margin-top: 25px; }
  .no-plan-note { display: flex; flex-direction: column; gap: 3px; margin-top: 20px; padding: 13px 14px; background: rgba(96,165,250,0.06); border: 1px solid rgba(96,165,250,0.24); border-radius: 11px; }
  .no-plan-note strong { color: #bfdbfe; font-size: 0.82rem; }
  .no-plan-note span { color: #8f969b; font-size: 0.72rem; line-height: 1.4; }
  .text-action { display: inline-block; margin-top: 14px; color: #b7b4ac; font-size: 0.8rem; font-weight: 800; text-decoration: none; }
  .text-action:hover { color: #fff; }
  .id-top-row {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .id-avatar-wrap {
    position: relative;
    flex-shrink: 0;
  }
  .id-avatar {
    width: 110px; height: 110px;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #2e2e2a, #111);
    border: 3px solid #44cc44;
    box-shadow: 0 0 32px rgba(68,204,68,0.25);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    position: relative;
    transition: border-color 0.2s, box-shadow 0.2s;
    padding: 0;
    overflow: hidden;
  }
  .id-avatar:hover {
    border-color: #66ee66;
    box-shadow: 0 0 44px rgba(68,204,68,0.4);
  }
  .avatar-piece {
    font-size: 62px;
    line-height: 1;
    user-select: none;
    color: #f0f0ec;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.9)) drop-shadow(0 0 12px rgba(255,255,255,0.15));
  }
  .avatar-photo {
    width: 100%; height: 100%;
    object-fit: cover;
    border-radius: 50%;
    display: block;
  }
  .avatar-edit-hint {
    position: absolute;
    bottom: 2px; right: 2px;
    width: 24px; height: 24px;
    background: #44cc44;
    color: #000;
    border-radius: 50%;
    font-size: 12px;
    display: flex; align-items: center; justify-content: center;
    font-weight: 900;
    pointer-events: none;
    box-shadow: 0 2px 8px rgba(0,0,0,0.6);
    z-index: 1;
  }

  /* Piece picker popover */
  .piece-picker-popover {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    background: #151513;
    border: 1px solid #2a2a28;
    border-radius: 14px;
    padding: 12px;
    z-index: 200;
    width: 252px;
    box-shadow: 0 8px 40px rgba(0,0,0,0.7);
  }
  .pp-title {
    font-size: 0.65rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    color: #555;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  .pp-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 4px;
  }
  .pp-btn {
    width: 100%; aspect-ratio: 1;
    display: flex; align-items: center; justify-content: center;
    font-size: 22px;
    background: #222220;
    border: 2px solid transparent;
    border-radius: 7px;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
    color: #f0f0ec;
    filter: drop-shadow(0 1px 3px rgba(0,0,0,0.9));
    padding: 0;
  }
  .pp-btn:hover { background: #2c2c28; border-color: #444; }
  .pp-btn.pp-active { border-color: #44cc44; background: rgba(68,204,68,0.12); }
  .pp-divider {
    height: 1px;
    background: #222;
    margin: 10px 0;
  }
  .pp-upload-btn {
    width: 100%;
    display: flex; align-items: center; justify-content: center;
    gap: 7px;
    background: #1a1917;
    border: 1px solid #2a2a28;
    border-radius: 8px;
    color: #ccc;
    font-size: 0.82rem;
    font-weight: 700;
    padding: 8px 12px;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s, color 0.15s;
    font-family: inherit;
  }
  .pp-upload-btn:hover { background: #252523; border-color: #44cc44; color: #44cc44; }
  .pp-remove-btn {
    width: 100%;
    display: flex; align-items: center; justify-content: center;
    background: none;
    border: none;
    color: #555;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 6px;
    cursor: pointer;
    transition: color 0.15s;
    font-family: inherit;
    margin-top: 4px;
  }
  .pp-remove-btn:hover { color: #ef4444; }

  /* Name edit */
  .id-name-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .id-name { font-size: 1.8rem; font-weight: 900; margin: 0 0 4px; letter-spacing: -1px; }
  .id-edit-btn {
    background: none;
    border: none;
    color: #444;
    font-size: 14px;
    cursor: pointer;
    padding: 4px;
    border-radius: 6px;
    transition: color 0.15s, background 0.15s;
    line-height: 1;
    margin-bottom: 4px;
  }
  .id-edit-btn:hover { color: #44cc44; background: rgba(68,204,68,0.08); }
  .id-name-edit-row { margin-bottom: 4px; }
  .id-name-input {
    font-size: 1.5rem;
    font-weight: 900;
    letter-spacing: -0.5px;
    color: #fff;
    background: #111110;
    border: 2px solid #44cc44;
    border-radius: 8px;
    padding: 4px 10px;
    outline: none;
    width: 100%;
    font-family: inherit;
  }
  .id-since { font-size: 0.88rem; color: #85827a; margin: 0; }

  .id-streak {
    display: flex;
    align-items: center;
    gap: 14px;
    background: rgba(255,136,0,0.06);
    border: 1px solid rgba(255,136,0,0.15);
    border-radius: 14px;
    padding: 16px 20px;
  }
  .fire-svg { width: 28px; height: 28px; flex-shrink: 0; animation: pulse 2s infinite ease-in-out; }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15);filter:brightness(1.3)} }
  .streak-big { font-size: 3.2rem; font-weight: 900; color: #FF8800; line-height: 1; letter-spacing: -2px; text-shadow: 0 0 30px rgba(255,136,0,0.4); }
  .streak-label { display: block; font-size: 0.68rem; font-weight: 800; letter-spacing: 2px; color: #FF8800; text-transform: uppercase; }
  .streak-sub { display: block; font-size: 0.78rem; color: #85827a; margin-top: 2px; }

  .cal-row { display: flex; gap: 6px; }
  .cal-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .cal-dot { width: 32px; height: 32px; border-radius: 50%; background: #1a1917; border: 2px solid #222; transition: all 0.2s; }
  .cal-dot.active { background: #FF8800; border-color: #FF8800; box-shadow: 0 0 12px rgba(255,136,0,0.4); }
  .cal-label { font-size: 0.62rem; color: #716e67; font-weight: 700; }

  .preferences { margin-top: 2px; padding-top: 15px; border-top: 1px solid #25241f; }
  .preferences summary { display: flex; align-items: center; justify-content: space-between; gap: 14px; color: #b7b4ac; cursor: pointer; list-style: none; font-size: 0.8rem; font-weight: 800; }
  .preferences summary::-webkit-details-marker { display: none; }
  .preferences summary small { margin-left: auto; color: #77746d; font-size: 0.68rem; font-weight: 600; }
  .preferences summary::after { content: '+'; color: #62db84; font-size: 1.05rem; line-height: 1; }
  .preferences[open] summary::after { content: '−'; }
  .appearance-inline { margin-top: 18px; display: flex; flex-direction: column; gap: 20px; }
  .appearance-inline .settings-row { flex-direction: column; align-items: flex-start; gap: 12px; }

  /* Replay-your-mistakes pointer → the homepage analysis flow. */
  .replay-band {
    --accent: #a78bfa;
    display: flex; align-items: center; gap: 18px;
    margin-bottom: 24px; padding: 18px 22px;
    border: 1px solid color-mix(in srgb, var(--accent) 26%, #2b2925);
    border-radius: 16px; text-decoration: none;
    background:
      radial-gradient(120% 160% at 0% 50%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 60%),
      linear-gradient(158deg, #1c1b18, #151310);
    transition: border-color 0.2s ease, transform 0.2s ease;
  }
  .replay-band:hover { border-color: color-mix(in srgb, var(--accent) 45%, transparent); transform: translateY(-2px); }
  .rb-icon {
    flex-shrink: 0; width: 40px; height: 40px; border-radius: 11px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 15%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 32%, transparent);
  }
  .rb-icon svg { width: 20px; height: 20px; }
  .rb-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
  .rb-title { font-size: 1rem; font-weight: 800; color: #f2f0ec; }
  .rb-desc { font-size: 0.86rem; color: #928f88; line-height: 1.45; }
  .rb-cta { flex-shrink: 0; font-size: 0.85rem; font-weight: 800; color: color-mix(in srgb, var(--accent) 68%, #fff); white-space: nowrap; }
  @media (max-width: 560px) {
    .replay-band { flex-wrap: wrap; gap: 12px; }
    .rb-text { flex-basis: 100%; order: 3; }
    .rb-cta { margin-left: auto; }
  }

  /* ── GAME STATS (one card per minigame) ───────────────────────────────────── */
  .game-stats { margin-bottom: 24px; }
  .gs-title { font-size: 1.4rem; font-weight: 900; color: #fff; margin: 0 0 16px; letter-spacing: -0.4px; }

  /* Endgame accuracy by type */
  .eg-stats { margin-bottom: 28px; }
  .eg-stats .gs-title { margin-bottom: 6px; }
  .eg-sub { font-size: 0.85rem; color: #8a8a92; margin: 0 0 16px; line-height: 1.5; }

  .eg-callout {
    display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap;
    margin-bottom: 16px; padding: 10px 14px; border-radius: 12px;
    background: rgba(255, 180, 84, 0.10); border: 1px solid rgba(255, 180, 84, 0.3);
  }
  .eg-callout-k {
    font-size: 0.62rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em;
    color: #ffb454;
  }
  .eg-callout-v { font-size: 0.9rem; font-weight: 700; color: #e9e9ee; }
  .eg-callout-muted { background: rgba(255, 255, 255, 0.03); border-color: #2e2e33; }
  .eg-callout-muted .eg-callout-k { color: #8a8a92; }
  .eg-callout-muted .eg-callout-v { color: #9a9aa2; font-weight: 600; }

  .eg-rows { display: flex; flex-direction: column; gap: 10px; }
  .eg-row { display: grid; grid-template-columns: 180px 1fr auto; align-items: center; gap: 14px; }
  .eg-label { font-size: 0.9rem; font-weight: 700; color: #cfcfd4; display: flex; align-items: center; gap: 8px; }
  .eg-flag {
    font-size: 0.6rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em;
    color: #ffb454; background: rgba(255, 180, 84, 0.14); border: 1px solid rgba(255, 180, 84, 0.35);
    border-radius: 10px; padding: 2px 6px;
  }
  .eg-bar-bg { height: 8px; background: #26252280; border-radius: 8px; overflow: hidden; }
  .eg-bar { height: 100%; background: #44cc44; border-radius: 8px; transition: width 0.3s; }
  .eg-row.eg-weak .eg-bar { background: #ffb454; }
  .eg-row.eg-thin { opacity: 0.62; }
  .eg-val { font-size: 0.85rem; font-weight: 800; color: #fff; white-space: nowrap; }
  .eg-val-thin { font-size: 0.78rem; font-weight: 700; color: #8a8a92; }
  .eg-n { font-size: 0.72rem; font-weight: 700; color: #7d7d84; margin-left: 6px; }
  .eg-trend { font-size: 0.7rem; margin-right: 4px; vertical-align: 1px; }
  .eg-trend.up { color: #44cc44; }
  .eg-trend.down { color: #ff6b6b; }
  .eg-trend.flat { color: #7d7d84; }
  @media (max-width: 560px) {
    .eg-row { grid-template-columns: 110px 1fr auto; gap: 10px; }
    .eg-label { font-size: 0.82rem; }
  }
  .gs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 14px; }
  .gs-card {
    display: flex; flex-direction: column; gap: 14px;
    min-height: 148px;               /* uniform footprint across played/unplayed */
    background: linear-gradient(145deg, #171613, #121110);
    border: 1px solid #2a2926;       /* neutral grey edge — icon + value carry colour */
    border-radius: 14px; padding: 18px 18px 16px; text-decoration: none;
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
  }
  .gs-card:hover {
    transform: translateY(-3px);
    border-color: #3d3b37;
    box-shadow: 0 12px 30px rgba(0,0,0,0.5);
  }
  .gs-head { display: flex; align-items: center; gap: 12px; }
  .gs-icon {
    flex-shrink: 0; width: 40px; height: 40px; border-radius: 11px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  }
  .gs-icon svg { width: 22px; height: 22px; }
  .gs-name { font-size: 1rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; }
  .gs-play { margin-left: auto; font-size: 0.74rem; font-weight: 800; color: var(--accent); opacity: 0; transition: opacity 0.2s; }
  .gs-card:hover .gs-play { opacity: 0.9; }

  .gs-tiles { display: flex; gap: 10px; margin-top: auto; }  /* anchor stats to the bottom */
  .gs-tile {
    flex: 1; display: flex; flex-direction: column; gap: 2px;
    padding: 10px 12px; border-radius: 10px;
    background: color-mix(in srgb, var(--accent) 6%, #0e0d0c);
    border: 1px solid #211f1c;      /* neutral tile edge — icon + value carry colour */
  }
  .gs-val { font-size: 1.3rem; font-weight: 900; color: var(--accent); line-height: 1; }
  .gs-label { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #909090; }
  .gs-empty {
    flex: 1; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 8px;
  }
  .gs-empty-text { font-size: 0.85rem; color: #8a8a8a; font-weight: 600; }
  .gs-empty-cta {
    font-size: 0.74rem; font-weight: 800; color: var(--accent);
    padding: 6px 12px; border-radius: 8px;
    background: color-mix(in srgb, var(--accent) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
  }

  /* ── SETTINGS ───────────────────────────────────────────────────────────── */
  .settings-row {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
  }
  .settings-label {
    font-size: 0.85rem;
    font-weight: 700;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    white-space: nowrap;
  }
  .piece-toggle {
    display: flex;
    gap: 10px;
  }
  .piece-btn {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #111110;
    border: 1px solid #2a2a28;
    border-radius: 10px;
    padding: 10px 16px;
    cursor: pointer;
    color: #888;
    font-size: 0.85rem;
    font-weight: 600;
    font-family: inherit;
    transition: border-color 0.15s, color 0.15s;
  }
  .piece-btn:hover { border-color: #444; color: #ccc; }
  .piece-btn.active { border-color: #4a9eff; color: #fff; }
  .piece-preview {
    width: 32px;
    height: 32px;
  }
  .board-swatch {
    width: 32px;
    height: 32px;
    border-radius: 4px;
    flex-shrink: 0;
    background-image: repeating-conic-gradient(var(--sq-light) 0 25%, var(--sq-dark) 0 50%);
    background-size: 50% 50%;
  }
  .board-swatch-green { --sq-light: #eeeed2; --sq-dark: #769656; }
  .board-swatch-brown { --sq-light: #f0d9b5; --sq-dark: #b58863; }
  .board-swatch-blue  { --sq-light: #dee3e6; --sq-dark: #8ca2ad; }
  .board-swatch-pink  { --sq-light: #fbd7e3; --sq-dark: #d5689c; }

  /* ── RESPONSIVE ──────────────────────────────────────────────────────────── */
  @media (max-width: 1024px) {
    .content { padding: 32px 24px 60px; }
    .hero-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 640px) {
    .content { padding: 16px 16px 60px; }
    .card { padding: 20px; }
    .streak-big { font-size: 2.4rem; letter-spacing: -1px; }
    .id-name { font-size: 1.4rem; }
    .piece-toggle { flex-wrap: wrap; }
  }

</style>
