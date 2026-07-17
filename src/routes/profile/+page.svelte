<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import ProfileCropModal from '$lib/components/ProfileCropModal.svelte';
  import LinkedAccountSection from '$lib/components/LinkedAccountSection.svelte';
  import SubscriptionSection from '$lib/components/SubscriptionSection.svelte';
  import {
    courseNonPracticeDrillIds,
    coursePracticeLevel,
    getCountdownBest,
    getMixedCountdownBest,
  } from '$lib/utils/courseProgress';
  import { loginDates, completedDrills, practiceCompletedDrills, memberSince, pieceSet, boardTheme, userName, avatarPiece, customAvatarUrl } from '$lib/stores/progress';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { loadUserTier, isPremium } from '$lib/stores/tier';
  import { courses } from '$lib/data/courses';
  import { getDailyPuzzleStats } from '$lib/utils/dailyPuzzleStats';
  import { onMount } from 'svelte';
  import '$lib/styles/theme.css';

  // ── DAILY PUZZLE STATS ──────────────────────────────────────────────────────
  // Prefer the server totals (cross-device) when signed in; fall back to local.
  let dpStats = { completed: 0, firstTry: 0 };
  let dpStreak = 0;
  $: dpFirstTryRate = dpStats.completed > 0 ? Math.round((dpStats.firstTry / dpStats.completed) * 100) : 0;
  async function loadDailyPuzzleStats() {
    dpStats = getDailyPuzzleStats(); // instant local value
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      const [statsRes, streakRes] = await Promise.all([
        authedFetch('/api/daily-puzzle/stats'),
        authedFetch('/api/daily-puzzle/streak'),
      ]);
      if (statsRes.ok) dpStats = await statsRes.json();
      if (streakRes.ok) { const s = await streakRes.json(); if (typeof s?.streak === 'number') dpStreak = s.streak; }
    } catch { /* offline / guest → keep local */ }
  }

  onMount(() => {
    const unsub = currentUser.subscribe(u => {
      // Refresh tier on every visit so a webhook-driven upgrade lands
      // without requiring a hard reload.
      if (u?.id) loadUserTier(u.id);
      // Pull fresh XP / level / achievements. Always re-runs so post-action
      // visits (e.g. coming back from countdown) reflect the latest totals.
      if (u?.id) void refreshXp();
      if (u?.id) void loadDailyPuzzleStats();
    });
    return unsub;
  });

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

  // ── LEVEL / XP ────────────────────────────────────────────────────────────
  // Total XP and level come from /api/xp, which combines server-tracked
  // counts (diagnoses, game reviews, daily puzzle solves) with the
  // localStorage snapshot we send up. Recomputed on every profile visit so
  // it always reflects the latest state.
  interface AchievementStatus {
    id: string; name: string; description: string; xp: number;
    earned: boolean; progress: number | null; goal: number | null;
  }
  interface LevelProgressData {
    level: number; totalXp: number; xpInLevel: number; xpForThisLevel: number;
    xpToNext: number; pct: number;
  }

  // Maps a level into one of 7 visual tiers (Bronze → Silver → Gold →
  // Emerald → Sapphire → Ruby → Champion). Each tier ADDs visual flair
  // on top of the previous — color, glow, rings, animation. Pure CSS,
  // driven by the .tier-N class on the badge wrapper.
  //
  // QA override: append ?tier=N (1..7) to the URL to force the badge into
  // that tier without changing any underlying data. Useful for previewing
  // higher tiers before grinding to them.
  const previewTier: 1 | 2 | 3 | 4 | 5 | 6 | 7 | null = (() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('tier');
    const n = raw ? parseInt(raw, 10) : NaN;
    return Number.isInteger(n) && n >= 1 && n <= 7
      ? (n as 1 | 2 | 3 | 4 | 5 | 6 | 7)
      : null;
  })();
  function badgeTier(level: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
    if (previewTier) return previewTier;
    if (level >= 100) return 7;
    if (level >= 81)  return 6;
    if (level >= 61)  return 5;
    if (level >= 41)  return 4;
    if (level >= 26)  return 3;
    if (level >= 11)  return 2;
    return 1;
  }
  interface XpData {
    totalXp: number;
    fromActivity: number;
    fromAchievements: number;
    progress: LevelProgressData;
    achievements: AchievementStatus[];
  }
  let xpData: XpData | null = null;
  let xpLoaded = false;
  let showAllAchievements = false;
  const ACH_PREVIEW = 5;   // how many to show before "Show more" expands

  // Reactive helpers reused by the XP snapshot + UI elsewhere on the page.
  $: totalCompleted = $completedDrills.length;
  $: coursesStarted = courses.filter(c => courseNonPracticeDrillIds(c.id).some(id => $completedDrills.includes(id))).length;
  $: completedCourseIds = courses
    .filter(c => {
      const ids = courseNonPracticeDrillIds(c.id);
      return ids.length > 0 && ids.every(id => $completedDrills.includes(id));
    })
    .map(c => c.id);
  $: bestCountdown = (() => {
    const bests = courses.map(c => {
      const pl = coursePracticeLevel(c.id);
      return pl ? (getCountdownBest(c.id, pl.id) ?? 0) : 0;
    });
    const max = Math.max(0, getMixedCountdownBest() ?? 0, ...bests);
    return max > 0 ? max : null;
  })();
  $: countdownBestsTotal = (() => {
    const perCourse = courses.reduce((sum, c) => {
      const pl = coursePracticeLevel(c.id);
      return sum + (pl ? (getCountdownBest(c.id, pl.id) ?? 0) : 0);
    }, 0);
    return (getMixedCountdownBest() ?? 0) + perCourse;
  })();
  $: mixedCountdownBest = getMixedCountdownBest() ?? 0;

  async function refreshXp() {
    const snap = {
      completedDrills:       $completedDrills.length,
      practiceDrills:        $practiceCompletedDrills.length,
      sobCorrect:            sobStats?.totalCorrect ?? 0,
      tdCorrect:             tdStats?.totalCorrect ?? 0,
      peFullyCorrect:        peStats?.fullyCorrect  ?? 0,
      sobBestStreak:         sobStats?.bestStreak ?? 0,
      tdBestStreak:          tdStats?.bestStreak ?? 0,
      peBestStreak:          peStats?.bestStreak ?? 0,
      countdownBestTotal:    countdownBestsTotal,
      countdownBestMax:      bestCountdown ?? 0,
      mixedCountdownBest,
      loginStreak:           loginStreakCount,
      completedCourseIds,
    };
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      const res = await authedFetch('/api/xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snap),
      });
      if (res.ok) {
        xpData = await res.json();
        xpLoaded = true;
      }
    } catch (e) {
      console.warn('[profile] xp refresh failed', e);
    }
  }

  // ── TROPHIES ──────────────────────────────────────────────────────────────
  // ── COUNTDOWN SCORES ──────────────────────────────────────────────────────
  $: countdownScores = [
    { name: 'Mixed', courseId: 'mixed', levelId: '', score: getMixedCountdownBest() },
    ...courses.map(c => {
      const pl = coursePracticeLevel(c.id);
      if (!pl) return null;
      return { name: c.title, courseId: c.id, levelId: pl.id, score: getCountdownBest(c.id, pl.id) };
    }).filter(Boolean) as Array<{ name: string; courseId: string; levelId: string; score: number | null }>,
  ];

  // ── PUNISH YOUR PAST STATS ───────────────────────────────────────────────
  interface PypStats {
    totalDrills: number;
    correctFirstTry: number;
    themeFrequency: Record<string, number>;
    mistakeTypes: Record<string, number>;
  }

  const PYP_THEME_LABELS: Record<string, string> = {
    pin: 'Pin', relativePin: 'Relative Pin', fork: 'Fork', skewer: 'Skewer',
    discoveredAttack: 'Discovered Attack', hangingPiece: 'Hanging Piece',
    trappedPiece: 'Trapped Piece', backRankWeakness: 'Back Rank',
    doubleCheck: 'Double Check', zwischenzug: 'Zwischenzug',
    checkmate: 'Checkmate', check: 'Check',
  };

  $: pypStats = (() => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('pyp-stats');
    if (!raw) return null;
    try { return JSON.parse(raw) as PypStats; } catch { return null; }
  })();

  $: pypAccuracy = pypStats && pypStats.totalDrills > 0
    ? Math.round((pypStats.correctFirstTry / pypStats.totalDrills) * 100)
    : 0;

  $: pypTopTheme = pypStats && Object.keys(pypStats.themeFrequency).length > 0
    ? Object.entries(pypStats.themeFrequency).sort((a, b) => b[1] - a[1])[0]
    : null;

  $: pypTopMistake = pypStats && Object.keys(pypStats.mistakeTypes).length > 0
    ? Object.entries(pypStats.mistakeTypes).sort((a, b) => b[1] - a[1])[0]
    : null;

  // Shared traffic-light colour mapping for accuracy progress bars.
  // ≥70 = green (good), ≥50 = amber (ok), <50 = red (bad). Reused by every
  // per-type accuracy bar in the SoB / Threat Detection cards so the colour
  // tells you at a glance how each sub-skill is doing.
  function accuracyColor(pct: number): { bg: string; glow: string } {
    if (pct >= 70) return { bg: '#44cc44', glow: 'rgba(68,204,68,0.4)' };
    if (pct >= 50) return { bg: '#f59e0b', glow: 'rgba(245,158,11,0.4)' };
    return { bg: '#ef4444', glow: 'rgba(239,68,68,0.4)' };
  }
  // Reactive computed colours for each bar / number. Recompute whenever
  // the underlying accuracy changes so both the bar AND its big % number
  // shift hue together (green/amber/red).
  $: sobSafeColor      = accuracyColor(sobSafeAccuracy);
  $: sobBlunderColor   = accuracyColor(sobBlunderAccuracy);
  $: tdThreatColor     = accuracyColor(tdThreatAccuracy);
  $: tdNoThreatColor   = accuracyColor(tdNoThreatAccuracy);
  $: sobOverallColor   = accuracyColor(sobAccuracy);
  $: tdOverallColor    = accuracyColor(tdAccuracy);
  $: peEvalColor       = accuracyColor(peEvalAccuracy);
  $: peReasoningColor  = accuracyColor(peReasoningAccuracy);

  // ── SAFE OR BLUNDER STATS ─────────────────────────────────────────────────
  interface SobStats {
    totalPlayed: number;
    totalCorrect: number;
    bestStreak: number;
    safeCorrect: number;
    safeTotal: number;
    blunderCorrect: number;
    blunderTotal: number;
    patternStats: Record<string, { correct: number; total: number }>;
  }

  const PATTERN_LABELS: Record<string, string> = {
    fork: 'Fork',
    pin: 'Pin',
    hangingPiece: 'Hanging Piece',
    discoveredAttack: 'Discovered Attack',
    skewer: 'Skewer',
    doubleAttack: 'Double Attack',
    backRankMate: 'Back Rank',
    mateInOne: 'Mate in 1',
    trappedPiece: 'Trapped Piece',
    overloadedPiece: 'Overloaded Piece',
    xRayAttack: 'X-Ray Attack',
    sacrifice: 'Sacrifice',
    deflection: 'Deflection',
    decoy: 'Decoy',
    interference: 'Interference',
  };

  $: sobStats = (() => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('sob-stats');
    if (!raw) return null;
    try { return JSON.parse(raw) as SobStats; } catch { return null; }
  })();

  $: sobAccuracy = sobStats && sobStats.totalPlayed > 0
    ? Math.round((sobStats.totalCorrect / sobStats.totalPlayed) * 100)
    : 0;

  $: sobSafeAccuracy = sobStats && sobStats.safeTotal > 0
    ? Math.round((sobStats.safeCorrect / sobStats.safeTotal) * 100)
    : 0;

  $: sobBlunderAccuracy = sobStats && sobStats.blunderTotal > 0
    ? Math.round((sobStats.blunderCorrect / sobStats.blunderTotal) * 100)
    : 0;

  $: sobPatternList = sobStats
    ? Object.entries(sobStats.patternStats)
        .map(([tag, s]) => ({
          tag,
          label: PATTERN_LABELS[tag] ?? tag,
          correct: s.correct,
          total: s.total,
          pct: Math.round((s.correct / s.total) * 100)
        }))
        .filter(p => p.total >= 3)
    : [];

  $: sobStrongest = sobPatternList.length > 0
    ? sobPatternList.reduce((best, p) => p.pct > best.pct ? p : best)
    : null;

  $: sobWeakest = sobPatternList.length > 0
    ? sobPatternList.reduce((worst, p) => p.pct < worst.pct ? p : worst)
    : null;

  // ── THREAT DETECTION STATS ────────────────────────────────────────────────
  interface TdStats {
    totalPlayed: number;
    totalCorrect: number;
    bestStreak: number;
    threatCorrect: number;
    threatTotal: number;
    noThreatCorrect: number;
    noThreatTotal: number;
    typeStats?: Record<string, { correct: number; total: number }>;
  }

  // Display labels for threat types — used in the per-type accuracy breakdown.
  const TD_TYPE_LABELS: Record<string, string> = {
    hanging:          'Hanging Piece',
    fork:             'Fork',
    pin:              'Pin',
    skewer:           'Skewer',
    discoveredAttack: 'Discovered Attack',
    trapped:          'Trapped Piece',
    mateThreat:       'Mate Threat',
    removeDefender:   'Remove Defender',
    none:             'No Threat',
  };

  $: tdStats = (() => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('td-stats');
    if (!raw) return null;
    try { return JSON.parse(raw) as TdStats; } catch { return null; }
  })();

  $: tdAccuracy = tdStats && tdStats.totalPlayed > 0
    ? Math.round((tdStats.totalCorrect / tdStats.totalPlayed) * 100)
    : 0;

  $: tdThreatAccuracy = tdStats && tdStats.threatTotal > 0
    ? Math.round((tdStats.threatCorrect / tdStats.threatTotal) * 100)
    : 0;

  $: tdTypeList = tdStats?.typeStats
    ? Object.entries(tdStats.typeStats)
        .filter(([type]) => type !== 'none')
        .map(([type, s]) => ({
          type,
          label: TD_TYPE_LABELS[type] ?? type,
          correct: s.correct,
          total: s.total,
          pct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
        }))
        .filter(p => p.total >= 2)
        .sort((a, b) => b.total - a.total)
    : [];

  $: tdNoThreatAccuracy = tdStats && tdStats.noThreatTotal > 0
    ? Math.round((tdStats.noThreatCorrect / tdStats.noThreatTotal) * 100)
    : 0;

  // ── SURVIVE STATS ─────────────────────────────────────────────────────────
  interface SurviveStats {
    runs: number;
    bestRun: number;
    totalHeld: number;
    totalAttempts: number;
    correctMoves: number;
    bestStreak: number;
  }

  $: surviveStats = (() => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('survive-stats');
    if (!raw) return null;
    try { return JSON.parse(raw) as SurviveStats; } catch { return null; }
  })();

  $: surviveAccuracy = surviveStats && surviveStats.totalAttempts > 0
    ? Math.round((surviveStats.correctMoves / surviveStats.totalAttempts) * 100)
    : 0;
  $: surviveAccuracyColor = accuracyColor(surviveAccuracy);

  // ── POSITION EVALUATION STATS ─────────────────────────────────────────────
  interface PeStats {
    totalPlayed: number;
    evalCorrect: number;
    fullyCorrect: number;
    bestStreak: number;
    whiteCorrect: number;
    whiteTotal: number;
    blackCorrect: number;
    blackTotal: number;
    equalCorrect: number;
    equalTotal: number;
  }

  $: peStats = (() => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('pe-stats');
    if (!raw) return null;
    try { return JSON.parse(raw) as PeStats; } catch { return null; }
  })();

  $: peEvalAccuracy = peStats && peStats.totalPlayed > 0
    ? Math.round((peStats.evalCorrect / peStats.totalPlayed) * 100)
    : 0;

  // Reasoning accuracy = how often the player got the reason right *given* they
  // reached step 2 (i.e. step 1 was correct). Denominator is evalCorrect, not totalPlayed.
  $: peReasoningAccuracy = peStats && peStats.evalCorrect > 0
    ? Math.round((peStats.fullyCorrect / peStats.evalCorrect) * 100)
    : 0;

  // Full (both-steps) accuracy — used by the overall rating calculation.
  $: peFullAccuracy = peStats && peStats.totalPlayed > 0
    ? Math.round((peStats.fullyCorrect / peStats.totalPlayed) * 100)
    : 0;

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

<div class="page">

  <Navbar backHref="/" backLabel="Back" centerBrand={true} sticky={true} />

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
              <strong>This progress only lives on this device.</strong>
              <span>Sign in to sync it across devices and never lose a streak.</span>
            </div>
            <span class="guest-banner-cta">Sign in →</span>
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
                <h1 class="id-name">{$userName}</h1>
                <button class="id-edit-btn" on:click={startEditName} title="Edit name" aria-label="Edit name">✎</button>
              </div>
            {/if}
            <p class="id-since">Member since {$memberSince || 'recently'}</p>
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

        <!-- Appearance -->
        <div class="appearance-inline">
          <div class="settings-row">
            <div class="settings-label">Chess Account</div>
            <LinkedAccountSection userId={$currentUser?.id ?? null} />
          </div>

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

      <!-- Level + XP card -->
      <div class="level-card card">
        {#if xpLoaded && xpData}
          {@const p = xpData.progress}
          <div class="lvl-header">
            <div class="lvl-badge-wrap tier-{badgeTier(p.level)}">
              <div class="lvl-badge">
                <div class="lvl-badge-num">{p.level}</div>
                <div class="lvl-badge-max">/ 100</div>
              </div>
            </div>
            <div class="lvl-title-block">
              <div class="lvl-tier">Level {p.level}</div>
              <div class="lvl-xp-total">{p.totalXp.toLocaleString()} XP total</div>
            </div>
          </div>

          {#if p.level < 100}
            <div class="lvl-progress-row">
              <span class="lvl-progress-label">→ Level {p.level + 1}</span>
              <span class="lvl-progress-vals">{p.xpInLevel.toLocaleString()} / {p.xpForThisLevel.toLocaleString()}</span>
            </div>
            <div class="lvl-progress-bar-bg">
              <div class="lvl-progress-bar" style="width: {p.pct}%;"></div>
            </div>
            <div class="lvl-tonext">{p.xpToNext.toLocaleString()} XP to next level</div>
          {:else}
            <div class="lvl-max-banner">★ Max level reached</div>
          {/if}

          {@const earnedCount = xpData.achievements.filter(a => a.earned).length}
          {@const visibleAchievements = showAllAchievements ? xpData.achievements : xpData.achievements.slice(0, ACH_PREVIEW)}
          {@const hiddenCount = xpData.achievements.length - ACH_PREVIEW}
          <div class="ach-section">
            <div class="ach-header">
              <span class="ach-title">Achievements</span>
              <span class="ach-counter">{earnedCount} / {xpData.achievements.length} earned</span>
            </div>
            <div class="ach-list">
              {#each visibleAchievements as a (a.id)}
                <div class="ach-row" class:earned={a.earned}>
                  <div class="ach-check" class:on={a.earned}>
                    {#if a.earned}
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="12" height="12"><polyline points="20 6 9 17 4 12"/></svg>
                    {/if}
                  </div>
                  <div class="ach-body">
                    <div class="ach-name">{a.name}</div>
                    <div class="ach-desc">{a.description}</div>
                    {#if !a.earned && a.goal && a.progress != null && a.progress > 0}
                      <div class="ach-progress-bar-bg">
                        <div class="ach-progress-bar" style="width: {Math.min(100, (a.progress / a.goal) * 100)}%"></div>
                      </div>
                      <div class="ach-progress-text">{a.progress} / {a.goal}</div>
                    {/if}
                  </div>
                  <div class="ach-xp" class:on={a.earned}>+{a.xp.toLocaleString()}</div>
                </div>
              {/each}
            </div>
            {#if hiddenCount > 0}
              <button
                class="ach-toggle"
                type="button"
                on:click={() => (showAllAchievements = !showAllAchievements)}
              >
                {showAllAchievements ? 'Show less' : `Show all ${xpData.achievements.length} achievements`}
                <svg class="ach-chevron" class:open={showAllAchievements} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
            {/if}
          </div>
        {:else}
          <div class="lvl-loading">Loading progress…</div>
        {/if}
      </div>

    </div>

    <!-- ── SCORES + SAFE OR BLUNDER + HEATMAP ──────────────────────────────── -->
    <div class="bottom-grid">

      <!-- Countdown -->
      <section class="section-block countdown-section">
        <div class="section-head">
          <div class="section-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" width="20" height="20">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            Countdown Scores
          </div>
          <a href="/leaderboard" class="section-meta-link">View leaderboard →</a>
        </div>

        <div class="scores-list">
          {#each countdownScores as row}
            <div class="score-card" class:unplayed={row.score === null}>
              <div class="sc-name">{row.name}</div>
              {#if row.score !== null}
                <div class="sc-stats">
                  <div class="sc-stat-row">
                    <span class="sc-label">Best Score</span>
                    <span class="sc-value">{row.score} <svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2.2" width="16" height="16" style="vertical-align:middle;filter:drop-shadow(0 0 4px #f5c542) drop-shadow(0 0 8px #f59e0b)"><path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/></svg></span>
                  </div>
                </div>
              {:else}
                <div class="sc-unplayed">Not attempted yet</div>
              {/if}
            </div>
          {/each}
          {#if countdownScores.length === 0}
            <p class="sc-empty">No Countdown levels available.</p>
          {/if}
        </div>
      </section>

    <!-- ── SAFE OR BLUNDER ─────────────────────────────────────────────────── -->
    <section class="section-block sob-section">
      <div class="section-head">
        <div class="section-title">
          <svg class="sob-icon sob-icon-eye" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
          Safe or Blunder
        </div>
        <a href="/safe-or-blunder" class="section-meta-link">Play →</a>
      </div>

      <div class="sob-list">

        {#if sobStats && sobStats.totalPlayed > 0}
        <!-- Accuracy -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-aim" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg> Overall Accuracy</div>
          <div class="sob-card-main">
            <span class="sob-card-val" style="color: {sobOverallColor.bg}; text-shadow: 0 0 20px {sobOverallColor.glow};">{sobAccuracy}%</span>
          </div>
          <div class="sob-card-bar-bg">
            <div class="sob-card-bar" style="width: {sobAccuracy}%; background: {sobOverallColor.bg}"></div>
          </div>
        </div>

        <!-- Best Streak -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-fire" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff7c1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z"/></svg> Best Streak</div>
          <div class="sob-card-main">
            <span class="sob-card-val sob-streak-val">{sobStats.bestStreak ?? 0}</span>
            <span class="sob-card-unit">in a row</span>
          </div>
        </div>

        <!-- Safe vs Blunder -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-chart" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a9eff" stroke-width="2.5" stroke-linecap="round"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="7" width="4" height="14" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg> Accuracy by Type</div>
          <div class="sob-type-rows">
            <div class="sob-type-row">
              <span class="sob-type-icon"><svg class="sob-icon sob-icon-safe" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg></span>
              <span class="sob-type-name">Safe moves</span>
              <div class="sob-bar-wrap">
                <div class="sob-bar" style="width: {sobSafeAccuracy}%; background: {sobSafeColor.bg}; box-shadow: 0 0 8px {sobSafeColor.glow};"></div>
              </div>
              <span class="sob-type-pct">{sobSafeAccuracy}%</span>
            </div>
            <div class="sob-type-row">
              <span class="sob-type-icon"><svg class="sob-icon sob-icon-blunder" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></span>
              <span class="sob-type-name">Blunders</span>
              <div class="sob-bar-wrap">
                <div class="sob-bar" style="width: {sobBlunderAccuracy}%; background: {sobBlunderColor.bg}; box-shadow: 0 0 8px {sobBlunderColor.glow};"></div>
              </div>
              <span class="sob-type-pct">{sobBlunderAccuracy}%</span>
            </div>
          </div>
        </div>

        <!-- Strongest pattern -->
        {#if sobStrongest && sobStrongest.tag !== sobWeakest?.tag}
        <div class="sob-card sob-card-best">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-star" width="14" height="14" viewBox="0 0 24 24" fill="#f5c542" stroke="#f5c542" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Strongest Pattern</div>
          <div class="sob-pattern-row">
            <span class="sob-pattern-name">{sobStrongest.label}</span>
            <span class="sob-pattern-pct sob-pct-green">{sobStrongest.pct}%</span>
          </div>
          <div class="sob-pattern-sub">{sobStrongest.correct}/{sobStrongest.total} correct</div>
        </div>
        {/if}

        <!-- Weakest pattern -->
        {#if sobWeakest}
        <div class="sob-card sob-card-worst">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-skull" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="7"/><path d="M9 17h6v2a1 1 0 01-1 1h-4a1 1 0 01-1-1v-2z"/><line x1="10" y1="17" x2="10" y2="15"/><line x1="14" y1="17" x2="14" y2="15"/><circle cx="10" cy="8.5" r="1" fill="#ef4444"/><circle cx="14" cy="8.5" r="1" fill="#ef4444"/></svg> Biggest Weakness</div>
          <div class="sob-pattern-row">
            <span class="sob-pattern-name">{sobWeakest.label}</span>
            <span class="sob-pattern-pct sob-pct-red">{sobWeakest.pct}%</span>
          </div>
          <div class="sob-pattern-sub">{sobWeakest.correct}/{sobWeakest.total} correct — keep drilling this one</div>
        </div>
        {/if}

        {:else}
        <!-- Zero-state: no rounds played yet -->
        <div class="sob-card sob-card-empty">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-aim" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg> Your Stats</div>
          <div class="sob-card-main">
            <span class="sob-card-val" style="color:#6b7280;">—</span>
          </div>
          <p class="sob-empty-note">Play your first round to start tracking accuracy, streaks, and your strongest patterns.</p>
        </div>
        {/if}

      </div>
    </section>

    <!-- ── SURVIVE ─────────────────────────────────────────────────────────── -->
    <section class="section-block sob-section">
      <div class="section-head">
        <div class="section-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Survive
        </div>
        <a href="/survive" class="section-meta-link">Play →</a>
      </div>

      <div class="sob-list">

        <!-- Best Run -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Best Run</div>
          <div class="sob-card-main">
            <span class="sob-card-val sob-streak-val">{surviveStats?.bestRun ?? 0}</span>
            <span class="sob-card-unit">positions held</span>
          </div>
        </div>

        <!-- Move Accuracy -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg> Move Accuracy</div>
          <div class="sob-card-main">
            <span class="sob-card-val" style="color: {surviveAccuracyColor.bg}; text-shadow: 0 0 20px {surviveAccuracyColor.glow};">{surviveAccuracy}%</span>
          </div>
          <div class="sob-card-bar-bg">
            <div class="sob-card-bar" style="width: {surviveAccuracy}%; background: {surviveAccuracyColor.bg}"></div>
          </div>
        </div>

        <!-- Best Streak -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-fire" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff7c1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z"/></svg> Best Streak</div>
          <div class="sob-card-main">
            <span class="sob-card-val sob-streak-val">{surviveStats?.bestStreak ?? 0}</span>
            <span class="sob-card-unit">in a row</span>
          </div>
        </div>

        {#if !surviveStats || surviveStats.runs === 0}
          <div class="empty-mode-note">Play a run to start tracking — your stats will land here.</div>
        {/if}

      </div>
    </section>

    <!-- ── POSITION EVALUATION ─────────────────────────────────────────────── -->
    <section class="section-block sob-section">
      <div class="section-head">
        <div class="section-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          Position Evaluation
        </div>
        <a href="/position-evaluation" class="section-meta-link">Play →</a>
      </div>

      <div class="sob-list">

        <!-- Evaluation (step 1) Accuracy -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/></svg> Evaluation</div>
          <div class="sob-card-main">
            <span class="sob-card-val" style="color: {peEvalColor.bg}; text-shadow: 0 0 20px {peEvalColor.glow};">{peEvalAccuracy}%</span>
          </div>
          <div class="sob-card-bar-bg">
            <div class="sob-card-bar" style="width: {peEvalAccuracy}%; background: {peEvalColor.bg}"></div>
          </div>
        </div>

        <!-- Reasoning (step 2 | step 1 right) Accuracy -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg> Reasoning</div>
          <div class="sob-card-main">
            <span class="sob-card-val" style="color: {peReasoningColor.bg}; text-shadow: 0 0 20px {peReasoningColor.glow};">{peReasoningAccuracy}%</span>
          </div>
          <div class="sob-card-bar-bg">
            <div class="sob-card-bar" style="width: {peReasoningAccuracy}%; background: {peReasoningColor.bg}"></div>
          </div>
        </div>

        <!-- Best Streak -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-fire" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff7c1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z"/></svg> Best Streak</div>
          <div class="sob-card-main">
            <span class="sob-card-val sob-streak-val">{peStats?.bestStreak ?? 0}</span>
            <span class="sob-card-unit">in a row</span>
          </div>
        </div>

        {#if !peStats || peStats.totalPlayed === 0}
          <div class="empty-mode-note">Play a few rounds to start tracking — your stats will land here.</div>
        {/if}

      </div>
    </section>

    <!-- ── DAILY PUZZLE ────────────────────────────────────────────────────── -->
    <section class="section-block sob-section">
      <div class="section-head">
        <div class="section-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          Daily Puzzle
        </div>
        <a href="/daily-puzzle" class="section-meta-link">Play →</a>
      </div>

      <div class="sob-list">

        <!-- Completed -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Completed</div>
          <div class="sob-card-main">
            <span class="sob-card-val">{dpStats.completed}</span>
            <span class="sob-card-unit">puzzles</span>
          </div>
        </div>

        <!-- First try -->
        <div class="sob-card sob-card-best">
          <div class="sob-card-label"><svg class="sob-icon" width="14" height="14" viewBox="0 0 24 24" fill="#f5c542" stroke="#f5c542" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> First Try</div>
          <div class="sob-card-main">
            <span class="sob-card-val">{dpStats.firstTry}</span>
            <span class="sob-card-unit">clean solves</span>
          </div>
          <div class="sob-card-bar-bg">
            <div class="sob-card-bar" style="width: {dpFirstTryRate}%; background: #f5c542"></div>
          </div>
        </div>

        <!-- Current streak -->
        <div class="sob-card">
          <div class="sob-card-label"><svg class="sob-icon sob-icon-fire" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff7c1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z"/></svg> Current Streak</div>
          <div class="sob-card-main">
            <span class="sob-card-val sob-streak-val">{dpStreak}</span>
            <span class="sob-card-unit">{dpStreak === 1 ? 'day' : 'days'}</span>
          </div>
        </div>

        {#if dpStats.completed === 0}
          <div class="empty-mode-note">Solve today's puzzle to start tracking — your stats will land here.</div>
        {/if}

      </div>
    </section>

    </div><!-- /.bottom-section-group -->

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
    color: #666;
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
    max-width: 1200px;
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
    grid-template-columns: 1fr 1fr;
    gap: 24px;
  }

  /* Identity card */
  .identity-card {
    display: flex;
    flex-direction: column;
    gap: 24px;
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
  .id-since { font-size: 0.88rem; color: #555; margin: 0; }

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
  .streak-sub { display: block; font-size: 0.78rem; color: #555; margin-top: 2px; }

  .cal-row { display: flex; gap: 6px; }
  .cal-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .cal-dot { width: 32px; height: 32px; border-radius: 50%; background: #1a1917; border: 2px solid #222; transition: all 0.2s; }
  .cal-dot.active { background: #FF8800; border-color: #FF8800; box-shadow: 0 0 12px rgba(255,136,0,0.4); }
  .cal-label { font-size: 0.62rem; color: #444; font-weight: 700; }

  .appearance-inline { margin-top: 20px; border-top: 1px solid #1e1e1c; padding-top: 20px; display: flex; flex-direction: column; gap: 20px; }
  .appearance-inline .settings-row { flex-direction: column; align-items: flex-start; gap: 12px; }

  /* ── Level + XP card ─────────────────────────────────────────────────────── */
  .level-card {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .lvl-loading {
    color: #555;
    font-size: 0.88rem;
    text-align: center;
    padding: 40px 0;
  }
  .lvl-header {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  /* Wrapper exists so decorative rings (::before / ::after) can extend
     outside the badge circle without being clipped. Padding around it
     leaves room for the larger Tier 6/7 outer rings. */
  .lvl-badge-wrap {
    position: relative;
    width: 88px; height: 88px;
    flex-shrink: 0;
    isolation: isolate;
    margin: 6px;
  }
  .lvl-badge {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 3px solid;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #0a0a09;
    line-height: 1;
    z-index: 2;
  }
  .lvl-badge-num { font-size: 2.4rem; font-weight: 900; letter-spacing: -1.5px; }
  .lvl-badge-max { font-size: 0.62rem; font-weight: 800; opacity: 0.55; letter-spacing: 0.5px; margin-top: 2px; }

  /* ── Tier 1 (Levels 1–10) — Bronze. Just a flat coloured badge. ───────── */
  .tier-1 .lvl-badge {
    background: linear-gradient(135deg, #b97a4f, #6a3d18);
    border-color: #d4915c;
    box-shadow: 0 0 14px rgba(185,122,79,0.3), inset 0 0 14px rgba(0,0,0,0.2);
    color: #fff;
  }

  /* ── Tier 2 (Levels 11–25) — Silver, subtle inner shine. ──────────────── */
  .tier-2 .lvl-badge {
    background: linear-gradient(135deg, #e8ebef, #8c9298);
    border-color: #f5f7f9;
    box-shadow: 0 0 22px rgba(228,231,236,0.35), inset 0 0 16px rgba(255,255,255,0.2);
    color: #0a0a09;
  }

  /* ── Tier 3 (Levels 26–40) — Polished gold. ───────────────────────────── */
  .tier-3 .lvl-badge {
    background:
      linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%),
      linear-gradient(135deg, #fbbf24, #b45309);
    border: 3px solid #fde047;
    box-shadow:
      inset 0 -8px 14px rgba(0,0,0,0.22),
      inset 0 8px 12px rgba(255,255,255,0.15),
      0 0 18px rgba(251,191,36,0.4);
    color: #0a0a09;
  }

  /* ── Tier 4 (Levels 41–60) — Emerald, thicker border + inner shine. ──── */
  .tier-4 .lvl-badge {
    background: linear-gradient(135deg, #34d399, #065f46);
    border: 4px solid #6ee7b7;
    box-shadow:
      inset 0 -10px 16px rgba(0,0,0,0.28),
      inset 0 10px 14px rgba(255,255,255,0.18),
      0 0 20px rgba(52,211,153,0.35);
    color: #fff;
  }

  /* ── Tier 5 (Levels 61–80) — Sapphire, double-rim border. ────────────── */
  .tier-5 .lvl-badge {
    background: linear-gradient(135deg, #38bdf8, #0369a1);
    border: 2px solid #7dd3fc;
    box-shadow:
      inset 0 -8px 14px rgba(0,0,0,0.28),
      0 0 22px rgba(56,189,248,0.4);
    color: #fff;
  }
  /* Inner concentric ring 4px from the edge — the "double rim" effect. */
  .tier-5 .lvl-badge::after {
    content: '';
    position: absolute;
    inset: 4px;
    border-radius: 50%;
    border: 2px solid rgba(125,211,252,0.55);
    pointer-events: none;
  }

  /* ── Tier 6 (Levels 81–99) — Ruby, faceted-gem surface. ───────────────── */
  /* Stacked linear gradients fake light bouncing off cut crystal facets:
     bottom layer = base colour, middle = facet shadow, top = sheen. */
  .tier-6 .lvl-badge {
    background:
      linear-gradient(135deg, rgba(255,255,255,0.22) 0%, transparent 45%),
      linear-gradient(225deg, rgba(0,0,0,0.25) 0%, transparent 55%),
      linear-gradient(135deg, #f87171, #991b1b);
    border: 3px solid #fca5a5;
    box-shadow:
      inset 0 -12px 18px rgba(0,0,0,0.3),
      inset 0 0 14px rgba(252,165,165,0.18),
      0 0 24px rgba(248,113,113,0.45);
    color: #fff;
  }

  /* ── Tier 7 (Level 100) — Champion. Holographic prism, static. ────────── */
  /* Rainbow swirl via a conic gradient — the colours hold their position,
     no animation. Strong multi-colour glow gives it a "lit from within"
     feel without anything moving. */
  .tier-7 .lvl-badge {
    background: conic-gradient(
      from 135deg,
      #fbbf24 0%,
      #f87171 25%,
      #c084fc 50%,
      #38bdf8 75%,
      #fbbf24 100%
    );
    border: 3px solid #fde047;
    box-shadow:
      inset 0 -10px 18px rgba(0,0,0,0.35),
      inset 0 0 18px rgba(255,255,255,0.18),
      0 0 28px rgba(251,191,36,0.55),
      0 0 16px rgba(192,132,252,0.4);
    color: #fff;
    text-shadow: 0 0 6px rgba(0,0,0,0.5);
  }
  .lvl-title-block { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .lvl-tier { font-size: 1.6rem; font-weight: 900; color: #fff; letter-spacing: -0.5px; }
  .lvl-xp-total { font-size: 0.82rem; font-weight: 700; color: #555; letter-spacing: 0.3px; }

  .lvl-progress-row {
    display: flex; justify-content: space-between; align-items: baseline;
    margin-top: 4px;
  }
  .lvl-progress-label { font-size: 0.78rem; font-weight: 700; color: #888; letter-spacing: 0.3px; }
  .lvl-progress-vals { font-size: 0.82rem; font-weight: 700; color: #aaa; font-variant-numeric: tabular-nums; }
  .lvl-progress-bar-bg {
    height: 10px; background: #1a1917; border-radius: 999px; overflow: hidden;
    border: 1px solid #221f1d;
  }
  .lvl-progress-bar {
    height: 100%;
    background: linear-gradient(90deg, #44cc44, #5ad95a);
    border-radius: 999px;
    transition: width 0.4s ease;
    box-shadow: 0 0 12px rgba(68,204,68,0.4);
  }
  .lvl-tonext { font-size: 0.78rem; color: #666; text-align: right; }
  .lvl-max-banner {
    text-align: center;
    color: #f5c542;
    font-weight: 800;
    letter-spacing: 0.5px;
    padding: 10px;
    background: rgba(245,197,66,0.08);
    border: 1px solid rgba(245,197,66,0.25);
    border-radius: 10px;
  }

  /* ── Achievements section (inside level card) ───────────────────────────── */
  .ach-section { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
  .ach-header {
    display: flex; align-items: center; gap: 12px;
    padding-top: 14px;
    border-top: 1px solid #1a1917;
  }
  .ach-title { font-size: 0.82rem; font-weight: 800; color: #aaa; letter-spacing: 0.4px; text-transform: uppercase; }
  .ach-counter {
    font-size: 0.82rem; font-weight: 700; color: #44cc44;
    font-variant-numeric: tabular-nums;
    margin-left: auto;
  }
  .ach-toggle {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    margin-top: 4px;
    padding: 10px 14px;
    background: rgba(255,255,255,0.03);
    border: 1px solid #1e1e1c;
    border-radius: 10px;
    color: #aaa; font-size: 0.82rem; font-weight: 700;
    cursor: pointer;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
  }
  .ach-toggle:hover { background: rgba(68,204,68,0.06); color: #44cc44; border-color: rgba(68,204,68,0.25); }
  .ach-chevron {
    flex-shrink: 0;
    transition: transform 0.2s ease;
  }
  .ach-chevron.open { transform: rotate(180deg); }
  .ach-list { display: flex; flex-direction: column; gap: 6px; }
  .ach-row {
    display: grid;
    grid-template-columns: 22px 1fr auto;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    background: #111110;
    border: 1px solid #1a1917;
    border-radius: 10px;
    transition: border-color 0.15s, background 0.15s;
  }
  .ach-row.earned {
    background: #0e120e;
    border-color: rgba(68,204,68,0.22);
  }
  .ach-check {
    width: 22px; height: 22px; border-radius: 50%;
    border: 1.5px solid #2a2a28;
    display: flex; align-items: center; justify-content: center;
    color: transparent;
    flex-shrink: 0;
  }
  .ach-check.on { background: #44cc44; border-color: #44cc44; color: #0a0a09; }
  .ach-body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .ach-name { font-size: 0.88rem; font-weight: 800; color: #ddd; }
  .ach-row.earned .ach-name { color: #fff; }
  .ach-desc { font-size: 0.76rem; color: #666; line-height: 1.4; }
  .ach-progress-bar-bg {
    height: 4px; background: #1a1917; border-radius: 999px; overflow: hidden;
    margin-top: 4px;
  }
  .ach-progress-bar {
    height: 100%; background: #44cc44; border-radius: 999px;
    transition: width 0.3s ease;
  }
  .ach-progress-text { font-size: 0.7rem; color: #555; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
  .ach-xp {
    font-size: 0.82rem; font-weight: 800; color: #444; font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .ach-xp.on { color: #44cc44; }

  /* ── SECTION BLOCKS ─────────────────────────────────────────────────────── */
  .section-block {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 20px;
    padding: 32px;
  }

  .section-head {
    display: flex;
    align-items: baseline;
    gap: 16px;
    margin-bottom: 28px;
    flex-wrap: wrap;
  }
  .section-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.2rem;
    font-weight: 900;
    color: #fff;
    letter-spacing: -0.3px;
  }
  .section-meta { font-size: 0.82rem; color: #444; }
  .section-meta-link {
    font-size: 0.82rem;
    color: #444;
    text-decoration: none;
    transition: color 0.15s;
  }
  .section-meta-link:hover { color: #fbbf24; }

  /* ── BOTTOM GRID ──────────────────────────────────────────────────────────── */
  .bottom-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-auto-flow: row dense;
    gap: 24px;
    align-items: start;
  }

  /* ── SCORES ──────────────────────────────────────────────────────────────── */
  .scores-list { display: flex; flex-direction: column; gap: 12px; }
  .score-card {
    background: #111110;
    border: 1px solid #1a1917;
    border-radius: 14px;
    padding: 18px 20px;
    transition: border-color 0.15s;
  }
  .score-card:hover { border-color: #2a2a28; }
  .score-card.unplayed { opacity: 0.5; }
  .sc-name { font-size: 0.9rem; font-weight: 900; color: #ccc; margin-bottom: 12px; }
  .sc-stats { display: flex; flex-direction: column; gap: 8px; }
  .sc-stat-row { display: flex; align-items: center; gap: 10px; }
  .sc-label { font-size: 0.72rem; font-weight: 700; color: #444; width: 70px; flex-shrink: 0; }
  .sc-value { font-size: 0.88rem; font-weight: 800; width: 56px; }
  .sc-unplayed { font-size: 0.78rem; color: #333; font-style: italic; }
  .sc-empty { color: #444; font-size: 0.85rem; font-style: italic; padding: 8px 0; }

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

  /* ── LEFT COLUMN WRAPPER (countdown + sob) ──────────────────────────────── */
  /* display:contents flattens this div so countdown, heatmap, sob are all
     direct grid items — auto-placement then puts sob at col-1, row-2       */

  /* ── SAFE OR BLUNDER STATS ────────────────────────────────────────────────── */
  .sob-icon { vertical-align: middle; flex-shrink: 0; }
  .sob-icon-eye   { filter: drop-shadow(0 0 5px #f5c542); }
  .sob-icon-aim   { filter: drop-shadow(0 0 5px #f5c542); }
  .sob-icon-fire  { filter: drop-shadow(0 0 6px #ff7c1e); }
  .sob-icon-skull { filter: drop-shadow(0 0 5px #ef4444); }
  .sob-icon-chart { filter: drop-shadow(0 0 5px #4a9eff); }
  .sob-icon-safe  { filter: drop-shadow(0 0 5px #44cc44); }
  .sob-icon-blunder { filter: drop-shadow(0 0 5px #ef4444); }
  .sob-icon-star  { filter: drop-shadow(0 0 6px #f5c542); }
  .sob-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .empty-mode-note {
    font-size: 0.78rem;
    color: #555;
    text-align: center;
    padding: 8px 12px;
    background: rgba(255,255,255,0.02);
    border: 1px dashed #2a2a28;
    border-radius: 10px;
    font-style: italic;
  }
  .sob-card {
    background: #111110;
    border: 1px solid #1e1e1c;
    border-radius: 14px;
    padding: 16px 20px;
  }
  .sob-card-best { border-color: rgba(68, 204, 68, 0.25); }
  .sob-card-worst { border-color: rgba(239, 68, 68, 0.2); }
  .sob-card-label {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #555;
    margin-bottom: 10px;
  }
  .sob-card-main {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 10px;
  }
  .sob-card-val {
    font-size: 2rem;
    font-weight: 900;
    color: #f5c542;
    letter-spacing: -1px;
    line-height: 1;
    text-shadow: 0 0 20px rgba(245, 197, 66, 0.4);
  }
  .sob-streak-val { color: #ff7c1e; text-shadow: 0 0 20px rgba(255, 124, 30, 0.45); }
  .sob-card-unit {
    font-size: 0.82rem;
    color: #555;
    font-weight: 600;
  }
  .sob-empty-note {
    margin: 6px 0 0;
    font-size: 0.82rem;
    line-height: 1.4;
    color: #8a8a82;
  }
  .sob-card-bar-bg {
    height: 6px;
    background: #1a1a18;
    border-radius: 3px;
    overflow: hidden;
  }
  .sob-card-bar {
    height: 100%;
    border-radius: 3px;
    transition: width 0.6s ease;
  }
  .sob-type-rows {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .sob-type-row {
    display: grid;
    grid-template-columns: 20px 90px 1fr 44px;
    align-items: center;
    gap: 10px;
  }
  .sob-type-icon { font-size: 0.85rem; }
  .sob-type-name {
    font-size: 0.84rem;
    color: #aaa;
    font-weight: 600;
  }
  .sob-bar-wrap {
    height: 7px;
    background: #1a1a18;
    border-radius: 4px;
    overflow: hidden;
  }
  .sob-bar {
    height: 100%;
    border-radius: 4px;
    transition: width 0.6s ease, background 0.3s ease, box-shadow 0.3s ease;
  }
  .sob-type-pct {
    font-size: 0.86rem;
    font-weight: 800;
    color: #fff;
    text-align: right;
  }
  .sob-pattern-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  .sob-pattern-name {
    font-size: 1rem;
    font-weight: 800;
    color: #e5e5e5;
  }
  .sob-pattern-pct {
    font-size: 1.1rem;
    font-weight: 900;
    letter-spacing: -0.5px;
  }
  .sob-pct-green { color: #44cc44; text-shadow: 0 0 12px rgba(68,204,68,0.5); }
  .sob-pct-red { color: #ef4444; text-shadow: 0 0 12px rgba(239,68,68,0.4); }
  .sob-pattern-sub {
    font-size: 0.75rem;
    color: #555;
  }

  /* ── RESPONSIVE ──────────────────────────────────────────────────────────── */
  @media (max-width: 1024px) {
    .content { padding: 32px 24px 60px; }
    .hero-grid { grid-template-columns: 1fr; }
    .bottom-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 640px) {
    .content { padding: 16px 16px 60px; }
    .card { padding: 20px; }
    .section-block { padding: 20px; }
    .streak-big { font-size: 2.4rem; letter-spacing: -1px; }
    .id-name { font-size: 1.4rem; }
    .piece-toggle { flex-wrap: wrap; }
    .sob-type-row { grid-template-columns: 20px 80px 1fr 40px; }
  }

</style>
