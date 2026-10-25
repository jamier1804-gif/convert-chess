<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import { loadStats, type ActivityResult } from '$lib/journey/activity';
  import { localYmd } from '$lib/journey/rewards';
  import Footer from '$lib/components/Footer.svelte';
  import ProfileCropModal from '$lib/components/ProfileCropModal.svelte';
  import SubscriptionSection from '$lib/components/SubscriptionSection.svelte';
  import EloProgressSection from '$lib/components/journey/EloProgressSection.svelte';
  import YourGamesSection from '$lib/components/YourGamesSection.svelte';
  import { unfinishedScan } from '$lib/myGames/scanCache';
  import { memberSince, pieceSet, boardTheme, userName, avatarPiece, customAvatarUrl, leaderboardOptIn } from '$lib/stores/progress';
  import { authLoading, currentUser, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { loadUserTier, isPremium, tierState } from '$lib/stores/tier';
  import { profileScanState } from '$lib/profileScanState';
  import { fetchMyGamesState, scanMyGames, ScanError, type ScanStage } from '$lib/myGames/client';
  import type { MyGames } from '$lib/myGames/types';
  import { USERNAME_RE, type PackSpeed } from '$lib/import';
  import { track } from '$lib/analytics';
  import { onMount } from 'svelte';
  import { GAMES } from '$lib/data/skills';
  import { readGameStats, type StatTile } from '$lib/skill/gameStats';
  import { validateProfileName } from '$lib/profile/namePolicy';
  import '$lib/styles/theme.css';

  onMount(() => {
    // Came from the free scan: the same account, ready to save (its progress
    // is cached, so saving the free sample doesn't rescan).
    const pending = unfinishedScan();
    if (pending) {
      scanPlatform = pending.platform === 'chesscom' ? 'chesscom' : 'lichess';
      scanUsername = pending.username;
    }
    const unsub = currentUser.subscribe(u => {
      // Refresh tier on every visit so a webhook-driven upgrade lands
      // without requiring a hard reload.
      if (u?.id) loadUserTier(u.id);
      gameCards = buildGameCards(); // refresh arcade stats from localStorage
    });
    return unsub;
  });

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


  $: playedCards = gameCards.filter((g) => g.played);

  // ── SCAN YOUR GAMES: Premium full scan, or Free's one sample ─────────────
  // my-games state is only needed for signed-in non-Premium users (Premium
  // renders YourGamesSection, which manages its own state).
  let myGames: MyGames | null = null;
  let myGamesCanScan = false;
  let myGamesAdditional = 0;
  let myGamesLoaded = false;
  let myGamesLoadedFor: string | null = null;

  async function loadMyGames() {
    const state = await fetchMyGamesState();
    myGames = state.games;
    myGamesCanScan = state.canScan;
    myGamesAdditional = state.additionalCount;
    myGamesLoaded = true;
  }

  $: if ($currentUser && $tierState.loaded && !$isPremium && myGamesLoadedFor !== $currentUser.id) {
    myGamesLoadedFor = $currentUser.id;
    void loadMyGames();
  }
  $: if (!$currentUser && myGamesLoadedFor !== null) {
    myGamesLoadedFor = null;
    myGamesLoaded = false;
    myGames = null;
  }

  $: scanState = profileScanState({
    authLoading: $authLoading,
    signedIn: !!$currentUser,
    tierLoaded: $tierState.loaded,
    isPremium: $isPremium,
    myGamesLoaded,
    canScan: myGamesCanScan,
    hasSample: !!myGames?.positions?.length,
  });

  $: samplePosition = myGames?.positions?.[0] ?? null;
  $: sampleHref = samplePosition?.kind === 'hold' ? '/hold-the-draw' : '/convert-it';
  $: sampleLabel = samplePosition
    ? `${samplePosition.meta.opponent ? `vs ${samplePosition.meta.opponent}` : 'Imported game'}${samplePosition.meta.speed ? ` · ${titleCase(samplePosition.meta.speed)}` : ''}`
    : '';

  function titleCase(value: string): string {
    return value ? value[0].toUpperCase() + value.slice(1) : value;
  }

  const FREE_SAMPLE_SPEEDS: PackSpeed[] = ['blitz', 'rapid'];

  const SCAN_ERRORS: Record<ScanError['code'], string> = {
    user_not_found: 'We couldn’t find that account. Check the spelling and the site.',
    rate_limited: 'Too many scans just now. Try again in a few minutes.',
    fetch_failed: 'We couldn’t reach the site to fetch your games. Try again in a moment.',
    save_failed: 'The scan finished but couldn’t be saved. Try again.',
    premium_required: 'Scanning your games is part of Premium.',
  };

  let scanPlatform: 'lichess' | 'chesscom' = 'lichess';
  let scanUsername = '';
  let scanning = false;
  let scanStage: ScanStage = 'games';
  let scanDone = 0;
  let scanTotal = 0;
  let scanFormError = '';
  let scanFoundZero = false;

  $: scanStageLabel = scanStage === 'games'
    ? 'Checking your games…'
    : scanStage === 'scan'
      ? `Checking your games… ${scanDone} / ${scanTotal}`
      : 'Saving…';
  $: scanPct = scanStage === 'scan' && scanTotal ? Math.round((scanDone / scanTotal) * 100) : scanStage === 'save' ? 100 : 4;

  function startFreeSampleSignIn() {
    track('profile_free_sample_clicked', { state: 'guest' });
    setAuthReturnPath('/profile');
    showSignInModal('free-sample');
  }

  async function startFreeScan() {
    const name = scanUsername.trim();
    if (!USERNAME_RE.test(name)) { scanFormError = 'That doesn’t look like a username.'; return; }
    scanFormError = '';
    scanFoundZero = false;
    scanning = true;
    scanStage = 'games';
    track('my_games_scan_started', { platform: scanPlatform, from: 'profile' });
    try {
      const result = await scanMyGames(
        { platform: scanPlatform, username: name, speeds: FREE_SAMPLE_SPEEDS },
        myGames,
        (s, done = 0, total = 0) => { scanStage = s; scanDone = done; scanTotal = total; },
      );
      track('my_games_scan_finished', { found: result.found, endgames: result.endgames, from: 'profile' });
      await loadMyGames();
      if (!myGames?.positions?.length) scanFoundZero = true;
    } catch (e) {
      scanFormError = e instanceof ScanError ? SCAN_ERRORS[e.code] : 'Something went wrong during the scan. Try again.';
    } finally {
      scanning = false;
    }
  }

  // ── PROFILE EDIT STATE ────────────────────────────────────────────────────
  let editingName = false;
  let nameInput = '';
  let nameError = '';
  let showPiecePicker = false;
  let fileInput: HTMLInputElement;

  // ── CROP MODAL STATE ──────────────────────────────────────────────────────
  // Open the modal by setting cropImageSrc; ProfileCropModal handles drag /
  // zoom / output and emits the cropped JPEG back via the `apply` event.
  let cropImageSrc = '';

  function requireProfileAccount(): boolean {
    if ($currentUser) return true;
    editingName = false;
    nameError = '';
    showPiecePicker = false;
    cropImageSrc = '';
    showSignInModal('profile-edit');
    return false;
  }

  function onCropApply(e: CustomEvent<string>) {
    if (!requireProfileAccount()) return;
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
    if (!requireProfileAccount()) return;
    nameInput = $userName;
    nameError = '';
    editingName = true;
  }

  function saveName() {
    if (!requireProfileAccount()) return;
    const result = validateProfileName(nameInput);
    if (!result.ok) {
      nameError = result.error;
      return;
    }
    userName.set(result.value);
    nameError = '';
    editingName = false;
  }

  function handleNameKey(e: KeyboardEvent) {
    if (e.key === 'Enter') saveName();
    if (e.key === 'Escape') {
      nameError = '';
      editingName = false;
    }
  }

  function selectPiece(symbol: string) {
    if (!requireProfileAccount()) return;
    avatarPiece.set(symbol);
    customAvatarUrl.set(null);
    showPiecePicker = false;
  }

  function triggerUpload() {
    if (!requireProfileAccount()) return;
    fileInput.click();
  }

  function handlePhotoUpload(e: Event) {
    if (!requireProfileAccount()) {
      (e.target as HTMLInputElement).value = '';
      return;
    }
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
    if (!requireProfileAccount()) return;
    customAvatarUrl.set(null);
    showPiecePicker = false;
  }

  // ── TRAINING STREAK ───────────────────────────────────────────────────────
  // Days with real training (lessons, drills, exams, workouts, verified
  // mode runs), recorded on the server. Logging in alone doesn't count.
  const DAY_NAMES = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  let training: Omit<ActivityResult, 'awarded'> | null = null;
  let trainingFor: string | null | undefined = undefined;
  $: if (!$authLoading && trainingFor !== ($currentUser?.id ?? null)) {
    trainingFor = $currentUser?.id ?? null;
    training = null;
    if ($currentUser) void loadStats().then((stats) => { training = stats; });
  }
  $: last7 = (() => {
    const days = new Set(training?.recentDays ?? []);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { label: DAY_NAMES[d.getDay()], active: days.has(localYmd(d)) };
    });
  })();
</script>

<svelte:head>
  <title>Your Progress — ConvertChess</title>
  <meta name="description" content="Manage your ConvertChess profile, training streak, privacy and appearance preferences." />
</svelte:head>

<div class="page">

  <Navbar showStreakAndProfile={true} sticky={true} />

  <main class="content">

    <!-- ── SUBSCRIPTION ───────────────────────────────────────────────────────
         Free users still see the upgrade pitch here (primary conversion
         surface). Premium users get their management strip on /account
         instead, so the profile stays clean for happy paying customers. -->
    <!-- Wait for the tier to load: before that everyone reads as Free, so
         Premium users saw the upgrade card flash up and vanish. -->
    {#if $tierState.loaded && !$isPremium}
      <SubscriptionSection />
    {/if}

    <!-- ── HERO ─────────────────────────────────────────────────────────────── -->
    <div class="hero-grid">

      <!-- Identity -->
      <div class="identity-card card">
        {#if !$currentUser}
          <button class="guest-banner" on:click={() => showSignInModal()}>
            <div class="guest-banner-text">
              <strong>Save your progress</strong>
              <span>Create a free account to sync your stats and streak across devices.</span>
            </div>
            <span class="guest-banner-cta">Create free account →</span>
          </button>
        {/if}
        <div class="id-top-row">
          <!-- Avatar with piece picker -->
          <div class="id-avatar-wrap">
            <button
              class="id-avatar"
              on:click={() => {
                if (requireProfileAccount()) showPiecePicker = !showPiecePicker;
              }}
              title="Change avatar"
              aria-label="Change avatar"
            >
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
                  class:input-error={!!nameError}
                  bind:value={nameInput}
                  on:keydown={handleNameKey}
                  on:blur={saveName}
                  maxlength={24}
                />
                {#if nameError}<span class="id-name-error">{nameError}</span>{/if}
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
          <span class="streak-big">{training?.current ?? 0}</span>
          <div class="streak-text">
            <span class="streak-label">TRAINING STREAK</span>
            <span class="streak-sub">
              {#if !$currentUser}Sign in to keep a training streak
              {:else if !training}&nbsp;
              {:else if training.activeToday}Trained today · best {training.longest} days
              {:else if training.current > 0}Train today to keep it going · best {training.longest} days
              {:else}Finish a lesson or an Arcade run to start one{/if}
            </span>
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

        <section class="preferences">
          {#if $currentUser}
            <div class="privacy-setting">
              <div>
                <strong>Leaderboard privacy</strong>
                <p>
                  {#if $leaderboardOptIn}
                    Your display name, avatar and arcade scores are currently visible to everyone.
                  {:else}
                    Your profile is private. Your display name, avatar and scores are not published.
                  {/if}
                </p>
              </div>
              <button
                class="privacy-toggle"
                class:public={$leaderboardOptIn}
                class:private={!$leaderboardOptIn}
                aria-pressed={$leaderboardOptIn}
                aria-label={$leaderboardOptIn ? 'Profile is public. Click to make it private.' : 'Profile is private. Click to make it public.'}
                title={$leaderboardOptIn ? 'Click to make private' : 'Click to make public'}
                on:click={() => leaderboardOptIn.set(!$leaderboardOptIn)}
              >
                {#if $leaderboardOptIn}
                  <svg class="privacy-status-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5"></circle>
                    <path d="M3.8 12h16.4M12 3.5c2.4 2.3 3.7 5.1 3.7 8.5S14.4 18.2 12 20.5M12 3.5C9.6 5.8 8.3 8.6 8.3 12s1.3 6.2 3.7 8.5"></path>
                  </svg>
                  <span>Public</span>
                {:else}
                  <svg class="privacy-status-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="5.5" y="10" width="13" height="10" rx="2.2"></rect>
                    <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"></path>
                    <circle cx="12" cy="15" r="1"></circle>
                  </svg>
                  <span>Private</span>
                {/if}
              </button>
            </div>
          {/if}
          <div class="preferences-heading">
            <span>Appearance preferences</span>
            <small>Pieces and board theme</small>
          </div>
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
        </section>
      </div>

      <!-- ── SCAN YOUR GAMES ──────────────────────────────────────────────────
           'loading' renders nothing so members don't see the wrong state
           flash before auth/tier/my-games resolve. Premium keeps the full
           games section (YourGamesSection); Free is steered through the one free sample. -->
      {#if scanState === 'premium'}
        <!-- Link the account, replay every slip, rescan every 3 days. -->
        <YourGamesSection />
      {:else if scanState !== 'loading'}
        <section class="scan-section card" id="your-games">
          {#if scanState === 'guest'}
            <div class="scan-head">
              <h2 class="scan-title">Scan your games</h2>
              <p class="scan-sub">Free account: 1 real endgame you let slip, from your own games.</p>
            </div>
            <button class="scan-upgrade-btn" on:click={startFreeSampleSignIn}>Get my free endgame →</button>
          {:else if scanState === 'free-get-sample'}
            <div class="scan-head">
              <h2 class="scan-title">Scan your games</h2>
              <p class="scan-sub">Enter your username. We’ll find 1 endgame you let slip — free.</p>
            </div>
            {#if scanning}
              <div class="scan-progress" aria-live="polite">
                <div class="scan-bar"><span style="width: {scanPct}%"></span></div>
                <p class="scan-stage">{scanStageLabel}</p>
              </div>
            {:else}
              <form class="scan-form" on:submit|preventDefault={startFreeScan}>
                <div class="scan-row">
                  <div class="scan-seg" role="radiogroup" aria-label="Chess site">
                    <button type="button" role="radio" aria-checked={scanPlatform === 'lichess'} class:active={scanPlatform === 'lichess'} on:click={() => (scanPlatform = 'lichess')}>Lichess</button>
                    <button type="button" role="radio" aria-checked={scanPlatform === 'chesscom'} class:active={scanPlatform === 'chesscom'} on:click={() => (scanPlatform = 'chesscom')}>Chess.com</button>
                  </div>
                  <input
                    class="scan-input"
                    type="text"
                    aria-label={scanPlatform === 'lichess' ? 'Lichess username' : 'Chess.com username'}
                    placeholder="Your username"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    bind:value={scanUsername}
                  />
                </div>
                <button class="scan-upgrade-btn" type="submit">Get my free endgame →</button>
              </form>
              {#if scanFoundZero}<p class="scan-note">No slipped endgame in your recent games yet. Try again after a few more games.</p>{/if}
            {/if}
            {#if scanFormError}<p class="scan-error">{scanFormError}</p>{/if}
          {:else if scanState === 'free-has-sample'}
            <div class="scan-head">
              <h2 class="scan-title">Scan your games</h2>
              <p class="scan-sub">
                Your free endgame:
                <a class="scan-sample-link" href={sampleHref} on:click={() => track('profile_free_sample_clicked', { state: 'play' })}>{sampleLabel} · Play it →</a>
              </p>
              {#if myGamesAdditional > 0}<p class="scan-more">+{myGamesAdditional} more found</p>{/if}
            </div>
            <a class="scan-upgrade-btn" href="/pricing?from=profile-scan" on:click={() => track('profile_free_sample_clicked', { state: 'upgrade' })}>Unlock all your missed endgames with Premium →</a>
          {:else if scanState === 'free-used'}
            <div class="scan-head">
              <h2 class="scan-title">Scan your games</h2>
              <p class="scan-sub">Find the endgames you let slip in your games.</p>
            </div>
            <a class="scan-upgrade-btn" href="/pricing?from=profile-scan" on:click={() => track('profile_free_sample_clicked', { state: 'upgrade' })}>Unlock all your missed endgames with Premium →</a>
          {/if}
        </section>
      {/if}

    <!-- ── ENDGAME ELO ─────────────────────────────────────────────────────── -->
    <EloProgressSection />

    <!-- ── GAME STATS ──────────────────────────────────────────────────────── -->
    <!-- Only games actually played: the Arcade page is where you pick one. -->
    {#if playedCards.length}
    <section class="game-stats">
      <h2 class="gs-title">Your Arcade bests</h2>
      <p class="gs-intro">Personal bests and trends. Choose a game for details.</p>
      <div class="gs-grid">
        {#each playedCards as g (g.key)}
          <a class="gs-card" href={g.played ? `/profile/stats/${g.key}` : g.route} style="--accent: {g.accent}">
            <div class="gs-head">
              <div class="gs-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html g.icon}</svg>
              </div>
              <span class="gs-name">{g.name}</span>
              {#if g.played}<span class="gs-play">View details →</span>{/if}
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
    {/if}
    </div>

  </main>

  {#if cropImageSrc}
    <ProfileCropModal
      imageSrc={cropImageSrc}
      on:apply={onCropApply}
      on:cancel={onCropCancel}
    />
  {/if}

  <Footer />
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
    max-width: 1040px;
    margin: 0 auto;
    padding: 40px 32px 80px;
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

  /* ── SCAN YOUR GAMES ─────────────────────────────────────────────────────── */
  .scan-section {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    text-align: left;
    gap: 14px;
  }
  .scan-head { display: flex; flex-direction: column; gap: 2px; }
  .scan-title { margin: 0; font-size: 1.15rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; }
  .scan-sub { margin: 0; color: #85827a; font-size: 0.85rem; }
  .scan-more { margin: 2px 0 0; color: #65f58c; font-size: 0.76rem; font-weight: 700; }
  .scan-sample-link { color: #65f58c; font-weight: 700; text-decoration: none; }
  .scan-sample-link:hover { text-decoration: underline; }
  .scan-upgrade-btn {
    display: inline-block; align-self: flex-start; white-space: nowrap;
    background: #44cc44; color: #0a0a09; border: none;
    border-radius: 10px; padding: 11px 20px;
    font: inherit; font-size: 0.9rem; font-weight: 800; text-decoration: none;
    cursor: pointer; transition: background 120ms;
  }
  .scan-upgrade-btn:hover { background: #5ad95a; }

  /* Free sample form (platform toggle + username) */
  .scan-form { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  .scan-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; width: 100%; }
  .scan-seg { display: inline-flex; flex-shrink: 0; background: #1a1917; border: 1px solid #2a2928; border-radius: 10px; padding: 3px; }
  .scan-seg button {
    border: none; background: none; color: #9a978f; font: inherit; font-size: 0.85rem; font-weight: 800;
    padding: 7px 12px; border-radius: 8px; cursor: pointer;
  }
  .scan-seg button.active { background: #2c2a26; color: #f2f0ec; }
  .scan-input {
    flex: 1 1 160px; min-width: 0; box-sizing: border-box; padding: 10px 12px; border-radius: 10px;
    border: 1px solid #2a2928; background: #1a1917; color: #f2f0ec; font: inherit; font-size: 0.95rem;
  }
  .scan-input:focus { outline: none; border-color: #44cc44; }
  .scan-note { margin: 0; color: #77746d; font-size: 0.78rem; line-height: 1.4; }
  .scan-error { margin: 0; color: #f87171; font-size: 0.85rem; }

  /* Scanning progress */
  .scan-progress { display: flex; flex-direction: column; gap: 8px; width: 100%; }
  .scan-bar { height: 8px; border-radius: 999px; background: #1f1e1b; overflow: hidden; }
  .scan-bar span { display: block; height: 100%; background: #57e07c; transition: width 0.3s ease; }
  .scan-stage { margin: 0; color: #d8d5cd; font-size: 0.85rem; }

  /* ── HERO GRID ───────────────────────────────────────────────────────────── */
  .hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    width: min(100%, 820px);
    margin: 0 auto;
    gap: 24px;
    align-items: start;
  }

  /* Identity card */
  .identity-card {
    display: flex;
    flex-direction: column;
    gap: 24px;
    background:
      radial-gradient(70% 55% at 0% 0%, rgba(68,204,68,.055), transparent 68%),
      #0d0d0c;
  }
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
  .id-name-edit-row { display: flex; flex-direction: column; gap: 5px; margin-bottom: 4px; }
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
  .id-name-input.input-error { border-color: #ef6464; }
  .id-name-error { color: #ef8585; font-size: 0.72rem; font-weight: 700; }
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

  .preferences { margin-top: 2px; padding-top: 18px; border-top: 1px solid #25241f; }
  .privacy-setting { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; padding: 0 0 18px; margin-bottom: 18px; border-bottom: 1px solid #25241f; }
  .privacy-setting strong { display: block; color: #e3e0d8; font-size: 0.82rem; margin-bottom: 5px; }
  .privacy-setting p { margin: 0; color: #77746d; font-size: 0.72rem; line-height: 1.5; max-width: 470px; }
  .privacy-toggle {
    display: inline-flex; align-items: center; gap: 6px;
    flex-shrink: 0; border-radius: 999px; padding: 7px 12px;
    font: inherit; font-size: 0.72rem; font-weight: 850; white-space: nowrap; cursor: pointer;
    transition: background .15s, border-color .15s, color .15s, transform .15s;
  }
  .privacy-toggle:hover { transform: translateY(-1px); }
  .privacy-toggle.public { color:#66dc84;border:1px solid rgba(67,199,106,.45);background:rgba(67,199,106,.09); }
  .privacy-toggle.public:hover { border-color:rgba(67,199,106,.8);background:rgba(67,199,106,.15); }
  .privacy-toggle.private { color:#ff8585;border:1px solid rgba(239,68,68,.5);background:rgba(239,68,68,.1); }
  .privacy-toggle.private:hover { border-color:rgba(239,68,68,.85);background:rgba(239,68,68,.17); }
  .privacy-status-icon {
    width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.8;
    stroke-linecap: round; stroke-linejoin: round;
  }
  .preferences-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; color: #d2cfc7; font-size: 0.8rem; font-weight: 800; }
  .preferences-heading small { margin-left: auto; color: #77746d; font-size: 0.68rem; font-weight: 600; }
  .appearance-inline { margin-top: 16px; display: flex; flex-direction: column; gap: 20px; }
  .appearance-inline .settings-row { flex-direction: column; align-items: flex-start; gap: 12px; }

  /* ── GAME STATS (one card per minigame) ───────────────────────────────────── */
  .game-stats { margin: 0; }
  .gs-title { font-size: 1.4rem; font-weight: 900; color: #fff; margin: 0 0 16px; letter-spacing: -0.4px; }

  .gs-intro { margin: -10px 0 18px; color: #8f8c85; font-size: 0.86rem; }
  .gs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 14px; }
  .gs-card {
    display: flex; flex-direction: column; gap: 14px;
    min-height: 148px;               /* uniform footprint across played/unplayed */
    background: linear-gradient(145deg, #171613, #121110);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, #2a2926);
    border-radius: 14px; padding: 18px 18px 16px; text-decoration: none;
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
  }
  .gs-card:hover {
    transform: translateY(-3px);
    border-color: color-mix(in srgb, var(--accent) 65%, #3d3b37);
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
  .gs-play { margin-left: auto; font-size: 0.74rem; font-weight: 850; color: var(--accent); opacity: 0.95; white-space: nowrap; }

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
  .piece-btn.active { border-color: #44cc44; color: #fff; background: rgba(68,204,68,0.08); }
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
  }
  @media (max-width: 640px) {
    .content { padding: 16px 16px 60px; }
    .card { padding: 20px; }
    .streak-big { font-size: 2.4rem; letter-spacing: -1px; }
    .id-name { font-size: 1.4rem; }
    .piece-toggle { flex-wrap: wrap; }
    .privacy-setting { flex-direction: column; }
    .privacy-toggle { align-self: flex-start; }
    .scan-row { flex-direction: column; align-items: stretch; }
    .scan-seg { align-self: stretch; justify-content: center; }
    .scan-upgrade-btn { align-self: stretch; text-align: center; white-space: normal; line-height: 1.3; }
    .scan-input { flex: 0 1 auto; }
  }

</style>
