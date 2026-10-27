<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { isJourneyPath, isLeaderboardPath, isPracticePath, showsTabBar } from '$lib/navSections';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { countStep } from '$lib/funnelCount';

  // backHref: show a back/nav link on the right (or left when centerBrand)
  export let backHref: string | null = null;
  export let backLabel: string = 'Back';
  // showStreakAndProfile: show streak pill + profile button on the right
  export let showStreakAndProfile: boolean = false;
  // inGame: keep gameplay chrome focused and spacious — brand on the left,
  // profile on the right, with site navigation available after the run.
  export let inGame: boolean = false;
  // centerBrand: put brand text in the center, back button on the left (profile page style)
  export let centerBrand: boolean = false;
  // sticky: sticky + backdrop blur nav
  export let sticky: boolean = false;
  // mobileTitle/mobileBackHref: when both are set, a compact "‹ Back  Title"
  // header (chessreps-style) replaces the full nav under 640px, reclaiming
  // vertical space for content that matters more on a phone than the full
  // site nav does — the normal nav is untouched above that breakpoint, and
  // on every other page that doesn't pass these, nothing changes.
  export let mobileTitle: string | null = null;
  export let mobileBackHref: string | null = null;
  // The phone tab bar already carries Journey/Arcade/Leaderboards/Profile on hub pages.
  $: tabBarShown = showsTabBar($page.url.pathname);
  $: showCompactMobile = !!(mobileTitle && mobileBackHref);
  $: onJourney = isJourneyPath($page.url.pathname);
  $: onPractice = isPracticePath($page.url.pathname);
  $: onLeaderboard = isLeaderboardPath($page.url.pathname);
  // The full row of site links is on screen (no tab bar to carry them).
  $: linksInHeader = showStreakAndProfile && !inGame && !backHref && !centerBrand && !tabBarShown;

  function signIn() {
    countStep('nav_signin_clicked');
    showSignInModal('sign-in');
  }

  function startFree() {
    showSignInModal('nav-signup');
  }

</script>

<nav class="navbar" class:navbar-tabbar={tabBarShown} class:navbar-sticky={sticky} class:navbar-has-compact={showCompactMobile} class:navbar-links={linksInHeader}>
  <!-- Left -->
  <div class="nav-left">
    {#if centerBrand}
      {#if backHref}
        <a href={backHref} class="back-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          {backLabel}
        </a>
      {/if}
    {:else}
      <a href="/" class="brand-link">
        <div class="logo-frame">
          <img src="/logo1.png" alt="Logo" class="nav-logo" />
        </div>
        <span class="brand-text">
          <span class="cg">Convert</span><span class="cw">Chess</span>
        </span>
      </a>
    {/if}
  </div>

  <!-- Center (only when centerBrand) -->
  {#if centerBrand}
    <div class="nav-brand-center">
      <span class="cg">Convert</span><span class="cw">Chess</span>
    </div>
  {/if}

  <!-- Right -->
  <div class="nav-right">
    {#if !centerBrand && backHref}
      <a href={backHref} class="back-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        {backLabel}
      </a>
    {:else if showStreakAndProfile}
      {#if inGame}
        <!-- Runs hide the site links to keep focus; this is the way out. -->
        <a href="/arcade" class="back-btn exit-btn" aria-label="Exit to the Arcade">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          Exit
        </a>
      {/if}
      {#if !inGame}
        <a href="/" class="nav-link" class:active={onJourney} aria-current={onJourney ? 'page' : undefined}>Courses</a>
        <a href="/arcade" class="nav-link" class:active={onPractice} aria-current={onPractice ? 'page' : undefined}>Arcade</a>
        <a href="/leaderboard" class="nav-link" class:active={onLeaderboard} aria-current={onLeaderboard ? 'page' : undefined}>Leaderboards</a>
        {#if $currentUser}
          <a href="/profile" class="nav-link" class:active={$page.url.pathname.startsWith('/profile')} aria-current={$page.url.pathname.startsWith('/profile') ? 'page' : undefined}>Profile</a>
        {:else}
          <button type="button" class="nav-link nav-button" on:click={signIn}>Sign in</button>
        {/if}
        <!-- Signed-out visitors always get the free-account entry point. -->
        {#if !$currentUser}
          <button type="button" class="nav-cta nav-button" on:click={startFree}>Start free</button>
        {/if}
      {/if}
    {:else if centerBrand}
      <!-- Spacer to balance the back button -->
      <div class="nav-spacer"></div>
    {/if}
  </div>
</nav>

{#if showCompactMobile}
  <nav class="navbar navbar-compact-mobile">
    <a href={mobileBackHref} class="back-btn" aria-label={backLabel}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16">
        <polyline points="15 18 9 12 15 6"/>
      </svg>
    </a>
    <span class="compact-title">{mobileTitle}</span>
    <button class="profile-btn compact-profile-btn" on:click={() => goto('/profile')} aria-label="Open profile">
      <svg viewBox="0 0 24 24" fill="none" stroke="#bbb" stroke-width="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </svg>
    </button>
  </nav>
{/if}

<style>
  .navbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 0 32px;
    height: 58px;
    background: #161512;
    border-bottom: 1px solid #2a2a2a;
    flex-shrink: 0;
    /* Pinned, not inherited: many pages wrap the nav in an Inter container,
       which changed the wordmark from page to page. This is the homepage's. */
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }

  /* Same colour as the normal bar, so the nav looks identical on every page;
     sticky only changes whether it stays on screen while scrolling. */
  .navbar-sticky {
    position: sticky;
    top: 0;
    z-index: 10;
  }

  .nav-left,
  .nav-right {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .nav-right { justify-content: flex-end; }

  /* Brand (left-aligned) */
  .brand-link {
    display: flex;
    align-items: center;
    gap: 12px;
    text-decoration: none;
    transition: opacity 0.2s;
  }
  .brand-link:hover { opacity: 0.8; }
  .logo-frame { width: 40px; height: 40px; flex-shrink: 0; }
  .nav-logo { width: 100%; height: 100%; object-fit: contain; }
  .brand-text {
    font-size: 1.6rem;
    font-weight: 900;
    letter-spacing: -1px;
    display: flex;
  }
  .cw { color: #fff; }
  .cg { color: #44cc44; }

  /* Brand (centered) */
  .nav-brand-center {
    font-size: 1.4rem;
    font-weight: 900;
    letter-spacing: -1px;
    display: flex;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
  }

  /* Back / nav button */
  .back-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    background: #1a1917;
    border: 1px solid #2a2a28;
    color: #aaa;
    padding: 8px 16px;
    border-radius: 10px;
    font-size: 0.88rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s;
    text-decoration: none;
    white-space: nowrap;
  }
  .back-btn:hover { color: #fff; border-color: #444; background: #222; }

  /* Text nav links (Arcade / Learn) */
  .nav-link {
    position: relative;
    color: #aaa;
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: none;
    padding: 6px 4px;
    transition: color 0.2s;
  }
  .nav-link:hover { color: #fff; }
  .nav-button { border: 0; background: transparent; font-family: inherit; cursor: pointer; }
  .nav-link.active { color: #f2f0ec; }
  .nav-link.active::after { content: ''; position: absolute; left: 4px; right: 4px; bottom: -3px; height: 2px; border-radius: 999px; background: #44cc44; box-shadow: 0 0 8px rgba(68, 204, 68, .7); }
  .nav-cta { display:inline-flex;align-items:center;justify-content:center;padding:8px 13px;border:0;border-radius:9px;background:#62db84;color:#07150a;font-family:inherit;font-size:.78rem;font-weight:900;text-decoration:none;white-space:nowrap;box-shadow:0 3px 0 #28753c;cursor:pointer;transition:background .15s,transform .15s; }
  .nav-cta:hover { background:#79e497;transform:translateY(-1px); }
  .nav-cta.active { box-shadow:0 3px 0 #28753c,0 0 0 2px rgba(98,219,132,.2); }


  /* Profile button */
  .profile-btn {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #1a1917;
    border: 1px solid #333;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    padding: 0;
  }
  .profile-btn:hover {
    border-color: #44cc44;
    background: #222;
    box-shadow: 0 0 12px rgba(68, 204, 68, 0.2);
  }
  .profile-btn svg { width: 20px; height: 20px; }

  /* Spacer */
  .nav-spacer { width: 80px; }

  /* Compact mobile header (mobileTitle/mobileBackHref) — hidden above the
     640px breakpoint; below it, swaps places with the full nav via the
     `.navbar-has-compact` hook on that nav's own root so pages that don't
     pass these props are completely unaffected. */
  .navbar-compact-mobile { display: none; }
  .compact-title {
    font-size: 0.92rem;
    font-weight: 800;
    color: #f0ede6;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
    flex: 1;
    min-width: 0;
  }
  .navbar-compact-mobile .back-btn { padding: 8px 10px; }

  @media (max-width: 640px) {
    .navbar { padding: 0 16px; height: 48px; }
    .brand-text { font-size: 1.3rem; }
    .logo-frame { width: 32px; height: 32px; }
    .profile-btn { width: 38px; height: 38px; }
    .nav-right { gap: 8px; }
    .brand-link { gap: 8px; }
    .navbar.navbar-has-compact { display: none; }
    .navbar-tabbar .nav-link { display: none; }
    .navbar-compact-mobile { display: flex; }
    /* Five links and the wordmark don't fit a phone: the logo alone links
       home, and the links scroll sideways rather than sliding under it. */
    .navbar-links .nav-left { flex-shrink: 0; }
    .navbar-links .brand-text { display: none; }
    .navbar-links .nav-right {
      flex: 1 1 auto; gap: 2px; overflow-x: auto; scrollbar-width: none;
      justify-content: flex-start; margin-left: 10px;
    }
    .navbar-links .nav-right::-webkit-scrollbar { display: none; }
    .navbar-links .nav-link { flex-shrink: 0; font-size: 0.84rem; padding: 12px 6px; }
    .navbar-links .nav-cta { flex-shrink:0;padding:7px 10px;font-size:.72rem; }
    .navbar-links .nav-link:first-child { margin-left: auto; }
  }
  @media (max-width: 400px) {
    .brand-text { font-size: 1.12rem; }
    .logo-frame { width: 28px; height: 28px; }
    .brand-link { gap: 4px; }
  }
</style>
