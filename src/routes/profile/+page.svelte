<script lang="ts">
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import { loadStats, type ActivityResult } from '$lib/journey/activity';
  import { localYmd } from '$lib/journey/rewards';
  import Footer from '$lib/components/Footer.svelte';
  import ProfileCropModal from '$lib/components/ProfileCropModal.svelte';
  import EloProgressSection from '$lib/components/journey/EloProgressSection.svelte';
  import { memberSince, pieceSet, boardTheme, userName, avatarPiece, customAvatarUrl, leaderboardOptIn } from '$lib/stores/progress';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { onMount } from 'svelte';
  import { GAMES } from '$lib/data/skills';
  import { readGameStats, type StatTile } from '$lib/skill/gameStats';
  import { validateProfileName } from '$lib/profile/namePolicy';
  import { track as trackGa, getConsent } from '$lib/analytics/gtag';
  import { authedFetch } from '$lib/authedFetch';
  import type { GA4BillingConversion } from '$lib/ga4ConversionRules';
  import { get } from 'svelte/store';
  import '$lib/styles/theme.css';

  // trial_start only for a trial Lemon Squeezy actually confirmed. The URL
  // alone proves nothing: ?welcome=premium is just where a finished checkout
  // returns to, and loading it any other way (history, autocomplete, an
  // abandoned checkout) used to fire the conversion. The proof is the
  // billing row the signed subscription_created webhook writes, read back
  // through /api/analytics/conversions. The redirect can land before the
  // webhook does, so it checks a few times before giving up.
  async function reportVerifiedTrial() {
    try { sessionStorage.removeItem('cc_checkout_pending'); } catch { /* optional */ }
    if (getConsent() === 'denied') return; // trackGa wouldn't send it anyway
    await new Promise<void>((resolve) => {
      const stop = authLoading.subscribe((loading) => { if (!loading) { resolve(); queueMicrotask(() => stop()); } });
    });
    const user = get(currentUser);
    if (!user) return;
    const userKey = `cc_ga_trial_sent_${user.id}`;
    try { if (localStorage.getItem(userKey) === '1') return; } catch { /* optional */ }
    for (let attempt = 0; attempt < TRIAL_CHECKS; attempt++) {
      if (attempt) await new Promise((resolve) => setTimeout(resolve, TRIAL_CHECK_GAP_MS));
      const res = await authedFetch('/api/analytics/conversions').catch(() => null);
      if (!res?.ok) continue;
      const { events } = (await res.json()) as { events: GA4BillingConversion[] };
      if (!events.some((event) => event.name === 'start_trial')) continue;
      trackGa('trial_start', { currency: 'GBP', value: 29 });
      try { localStorage.setItem(userKey, '1'); } catch { /* optional */ }
      return;
    }
  }
  const TRIAL_CHECKS = 8;
  const TRIAL_CHECK_GAP_MS = 2_500;

  onMount(() => {
    if ($page.url.searchParams.get('welcome') === 'premium') void reportVerifiedTrial();

    const unsub = currentUser.subscribe(() => {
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
    <header class="page-head">
      <span>Player dashboard</span>
      <h1>Your progress</h1>
      <p>Your rating, training rhythm and personal bests—all in one place.</p>
    </header>

    <!-- ── HERO ─────────────────────────────────────────────────────────────── -->
    <div class="hero-grid">
      <div class="profile-column">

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
            <span class="avatar-edit-hint" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m4 20 4.2-1 10.9-10.9a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z"/><path d="m14.8 6.4 2.8 2.8"/></svg></span>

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
                <button class="id-edit-btn" on:click={startEditName} title="Edit name" aria-label="Edit name"><svg viewBox="0 0 24 24"><path d="m4 20 4.2-1 10.9-10.9a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z"/><path d="m14.8 6.4 2.8 2.8"/></svg></button>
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

        <details class="preferences">
          <summary>
            <span><strong>Profile & appearance</strong><small>Leaderboard privacy, pieces and board theme</small></span>
            <span class="summary-arrow" aria-hidden="true">⌄</span>
          </summary>
          <div class="preferences-body">
          {#if $currentUser}
            <div class="privacy-setting">
              <div>
                <strong id="leaderboard-switch-label">Show me on leaderboards</strong>
                <p>
                  {#if $leaderboardOptIn}
                    Your display name, avatar and Arcade scores are visible to everyone.
                  {:else}
                    Off: your name, avatar and scores stay private.
                  {/if}
                </p>
              </div>
              <button
                type="button"
                class="switch"
                class:on={$leaderboardOptIn}
                role="switch"
                aria-checked={$leaderboardOptIn}
                aria-labelledby="leaderboard-switch-label"
                on:click={() => leaderboardOptIn.set(!$leaderboardOptIn)}
              ><span class="switch-knob"></span></button>
            </div>
          {/if}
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
          </div>
        </details>
      </div>

    <!-- ── GAME STATS ──────────────────────────────────────────────────────── -->
    <!-- Only games actually played: the Arcade page is where you pick one. -->
    {#if playedCards.length}
    <section class="game-stats">
      <div class="gs-title-row">
        <div><h2 class="gs-title">Arcade bests</h2><p class="gs-intro">Personal records and recent form.</p></div>
        <a href="/arcade">Play Arcade →</a>
      </div>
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

      <div class="profile-column">
      <!-- ── ENDGAME ELO ─────────────────────────────────────────────────── -->
      <EloProgressSection />
      </div>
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
    background: #090a08;
    font-family: 'Inter', sans-serif;
    color: #fff;
  }

  /* ── CONTENT ─────────────────────────────────────────────────────────────── */
  .content {
    position:relative;
    isolation:isolate;
    max-width: 1280px;
    margin: 0 auto;
    padding: 34px 28px 72px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .content::before{content:'';position:absolute;z-index:-1;top:-180px;left:50%;width:min(980px,100vw);height:560px;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(68,204,68,.07),rgba(68,204,68,.018) 42%,transparent 70%);pointer-events:none}
  .page-head{margin:0 0 4px}.page-head>span{display:block;margin-bottom:7px;color:#78dc90;font-size:.67rem;font-weight:900;letter-spacing:.13em;text-transform:uppercase}.page-head h1{margin:0;color:#f7f8f4;font-size:clamp(2rem,4vw,2.8rem);font-weight:950;letter-spacing:-.05em;line-height:1}.page-head p{margin:9px 0 0;color:#92958e;font-size:.9rem}

  /* ── CARDS ───────────────────────────────────────────────────────────────── */
  .card {
    background:linear-gradient(150deg,#151612,#0f100e);
    border: 1px solid #282a25;
    border-radius: 20px;
    padding: 24px;
    box-shadow:0 16px 44px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.022);
  }

  /* ── HERO GRID ───────────────────────────────────────────────────────────── */
  .hero-grid {
    display: grid;
    grid-template-columns: minmax(0,.95fr) minmax(0,1.05fr);
    width: 100%;
    margin: 0 auto;
    gap: 20px;
    align-items: start;
  }
  .profile-column { display:flex;min-width:0;flex-direction:column;gap:20px; }
  .hero-grid :global(.elo) { margin: 0; }

  /* Identity card */
  .identity-card {
    display: flex;
    flex-direction: column;
    gap: 16px;
    background:
      radial-gradient(80% 62% at 0% 0%, rgba(68,204,68,.09), transparent 66%),
      linear-gradient(150deg,#151612,#0f100e);
  }
  .id-top-row {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .id-avatar-wrap {
    position: relative;
    flex-shrink: 0;
  }
  .id-avatar {
    width: 82px; height: 82px;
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
    font-size: 46px;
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
    display: flex; align-items: center; justify-content: center;
    font-weight: 900;
    pointer-events: none;
    box-shadow: 0 2px 8px rgba(0,0,0,0.6);
    z-index: 1;
  }
  .avatar-edit-hint svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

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
  .id-name { font-size: 1.5rem; font-weight: 900; margin: 0 0 3px; letter-spacing: -.7px; }
  .id-edit-btn {
    background: none;
    border: none;
    color: #444;
    cursor: pointer;
    padding: 4px;
    border-radius: 6px;
    transition: color 0.15s, background 0.15s;
    line-height: 1;
    margin-bottom: 4px;
  }
  .id-edit-btn svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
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
    gap: 11px;
    background:linear-gradient(135deg,rgba(255,136,0,.1),rgba(255,136,0,.035));
    border: 1px solid rgba(255,136,0,0.19);
    border-radius: 14px;
    padding: 12px 14px;
  }
  .fire-svg { width: 23px; height: 23px; flex-shrink: 0; animation: pulse 2s infinite ease-in-out; }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15);filter:brightness(1.3)} }
  .streak-big { font-size: 2.35rem; font-weight: 900; color: #FF8800; line-height: 1; letter-spacing: -1px; text-shadow: 0 0 30px rgba(255,136,0,0.4); }
  .streak-label { display: block; font-size: 0.68rem; font-weight: 800; letter-spacing: 2px; color: #FF8800; text-transform: uppercase; }
  .streak-sub { display: block; font-size: 0.78rem; color: #85827a; margin-top: 2px; }

  .cal-row { display: flex; gap: 7px;padding:0 3px; }
  .cal-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .cal-dot { width: 24px; height: 24px; border-radius: 8px; background: #191a17; border: 1px solid #292a26; transition: all 0.2s; }
  .cal-dot.active { background:linear-gradient(145deg,#ff9c2e,#ef7410); border-color:#ff9a2a; box-shadow: 0 0 14px rgba(255,136,0,0.28),inset 0 1px 0 rgba(255,255,255,.18); }
  .cal-label { font-size: 0.62rem; color: #716e67; font-weight: 700; }

  .preferences { margin-top:0;border:1px solid #292b26;border-radius:13px;background:rgba(7,8,7,.28);overflow:hidden; }
  .preferences summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 14px;cursor:pointer;list-style:none}.preferences summary::-webkit-details-marker{display:none}.preferences summary>span:first-child{display:flex;min-width:0;flex-direction:column;gap:3px}.preferences summary strong{color:#dedfd9;font-size:.82rem}.preferences summary small{color:#777a73;font-size:.7rem}.summary-arrow{color:#787b74;font-size:1rem;font-weight:900;transition:transform .18s}.preferences[open] .summary-arrow{transform:rotate(180deg)}.preferences summary:hover{background:rgba(255,255,255,.02)}.preferences summary:focus-visible{outline:2px solid #f5f3ee;outline-offset:-2px}
  .preferences-body{padding:0 14px 14px;border-top:1px solid #242620}
  .privacy-setting { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; padding:14px 0; margin-bottom:14px; border-bottom: 1px solid #25241f; }
  .privacy-setting strong { display: block; color: #e3e0d8; font-size: 0.82rem; margin-bottom: 5px; }
  .privacy-setting p { margin: 0; color: #77746d; font-size: 0.72rem; line-height: 1.5; max-width: 470px; }
  .switch { position: relative; flex-shrink: 0; width: 44px; height: 26px; padding: 0; border: 1px solid #3d3b36; border-radius: 999px; background: #26251f; cursor: pointer; transition: background .15s, border-color .15s; }
  .switch:hover { border-color: #5a574f; }
  .switch:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .switch-knob { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #a8a49c; transition: transform .18s, background .18s; }
  .switch.on { border-color: rgba(67,199,106,.7); background: #1d4a2a; }
  .switch.on .switch-knob { transform: translateX(18px); background: #66dc84; }
  .appearance-inline { display: grid; grid-template-columns: .75fr 1.25fr; gap: 14px; }
  .appearance-inline .settings-row { flex-direction: column; align-items: flex-start; gap: 8px; }

  /* ── GAME STATS (one card per minigame) ───────────────────────────────────── */
  .game-stats { margin:0;padding:2px 0; }
  .gs-title-row{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:12px}.gs-title-row>a{flex:none;color:#7edc94;font-size:.75rem;font-weight:850;text-decoration:none}.gs-title-row>a:hover{color:#a0edb2}
  .gs-title { font-size: 1.15rem; font-weight: 900; color: #fff; margin:0; letter-spacing: -0.3px; }

  .gs-intro { margin:4px 0 0; color: #7f827b; font-size: 0.76rem; }
  .gs-grid { display: grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap: 10px; }
  .gs-card {
    display: flex; flex-direction: column; gap: 14px;
    min-height: 132px;
    background: linear-gradient(145deg, #171613, #121110);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, #2a2926);
    border-radius: 15px; padding: 14px; text-decoration: none;
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;
  }
  .gs-card:hover {
    transform: translateY(-3px);
    border-color: color-mix(in srgb, var(--accent) 65%, #3d3b37);
    box-shadow: 0 12px 30px rgba(0,0,0,0.5);
  }
  .gs-head { display: flex; align-items: center; gap: 9px; }
  .gs-icon {
    flex-shrink: 0; width: 34px; height: 34px; border-radius: 10px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  }
  .gs-icon svg { width: 19px; height: 19px; }
  .gs-name { font-size: .9rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; }
  .gs-play { margin-left: auto; font-size: 0; font-weight: 850; color: var(--accent); opacity: 0.95; white-space: nowrap; }.gs-play::after{content:'→';font-size:.9rem}

  .gs-tiles { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px; }
  .gs-tile {
    flex: 1; display: flex; flex-direction: column; gap: 2px;
    min-width:0;padding:8px 9px;border-radius:9px;
    background: color-mix(in srgb, var(--accent) 6%, #0e0d0c);
    border: 1px solid #211f1c;      /* neutral tile edge — icon + value carry colour */
  }
  .gs-val { overflow:hidden;font-size:1.05rem;font-weight:900;color:var(--accent);line-height:1;text-overflow:ellipsis;white-space:nowrap }
  .gs-label { overflow:hidden;font-size:.56rem;font-weight:700;letter-spacing:.045em;text-transform:uppercase;color:#81837e;text-overflow:ellipsis;white-space:nowrap }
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
    gap: 7px;
    flex-wrap: wrap;
  }
  .piece-btn {
    display: flex;
    align-items: center;
    gap: 7px;
    background: #111110;
    border: 1px solid #2a2a28;
    border-radius: 10px;
    padding: 7px 10px;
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
    width: 26px;
    height: 26px;
  }
  .board-swatch {
    width: 26px;
    height: 26px;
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
  @media (max-width: 900px) {
    .hero-grid { grid-template-columns: 1fr; width:min(100%,820px); }
  }
  @media (max-width: 640px) {
    .content { padding: 24px 16px 60px; }
    .page-head h1{font-size:2rem}.page-head p{font-size:.82rem}
    .card { padding: 20px; }
    .streak-big { font-size: 2.4rem; letter-spacing: -1px; }
    .id-name { font-size: 1.4rem; }
    .piece-toggle { flex-wrap: wrap; }
    .appearance-inline { grid-template-columns: 1fr; }
    .gs-grid{grid-template-columns:1fr}.gs-card{min-height:112px}.gs-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}
  }
  @media(prefers-reduced-motion:reduce){.fire-svg,.summary-arrow,.gs-card{animation:none;transition:none}.gs-card:hover{transform:none}}

</style>
