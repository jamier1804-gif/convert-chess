<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { isJourneyPath, isLeaderboardPath, showsTabBar } from '$lib/navSections';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { countStep } from '$lib/funnelCount';
  import { LEADERBOARD_ENABLED } from '$lib/features';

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
  $: onLeaderboard = isLeaderboardPath($page.url.pathname);
  $: onPricing = $page.url.pathname === '/pricing';
  $: showTrial = $currentUser === null || (!!$currentUser && $tierState.loaded && !$isPremium);
  // The full row of site links is on screen (no tab bar to carry them).
  $: linksInHeader = showStreakAndProfile && !inGame && !backHref && !centerBrand && !tabBarShown;

  function signIn() {
    countStep('nav_signin_clicked');
    showSignInModal('sign-in');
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
          <img src="/logo-knight.png" alt="Logo" class="nav-logo" />
        </div>
        <span class="brand-text">
          <span class="cw">convert</span><span class="cg">chess</span>
        </span>
      </a>
    {/if}
  </div>

  <!-- Center (only when centerBrand) -->
  {#if centerBrand}
    <div class="nav-brand-center">
      <span class="cw">convert</span><span class="cg">chess</span>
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
      {#if !inGame}
        <a href="/" class="nav-icon nav-section-link" class:active={onJourney} aria-current={onJourney ? 'page' : undefined} title="Courses" aria-label="Courses">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5V20"/></svg>
        </a>
        {#if LEADERBOARD_ENABLED}
          <a href="/leaderboard" class="nav-icon nav-section-link" class:active={onLeaderboard} aria-current={onLeaderboard ? 'page' : undefined} title="Leaderboard" aria-label="Leaderboard">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 13v4M8.5 20h7M10 17h4l.5 3h-5l.5-3Z"/></svg>
          </a>
        {/if}
        {#if $currentUser}
          <a href="/profile" class="nav-icon nav-account-link" class:active={$page.url.pathname.startsWith('/profile')} aria-current={$page.url.pathname.startsWith('/profile') ? 'page' : undefined} title="Profile" aria-label="Profile">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </a>
        {:else if $currentUser === null}
          <!-- $currentUser is undefined (not null) until auth resolves: a
               signed-in Premium visitor must not flash "Sign in" first. -->
          <button type="button" class="nav-icon nav-account-link" class:mobile-hide={!onPricing} on:click={signIn} title="Sign in" aria-label="Sign in">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </button>
        {/if}
        <!-- Let visitors see the offer before asking them to create an account. -->
        {#if showTrial && !onPricing}
          <a href="/pricing" class="nav-cta">Try 7 days free</a>
        {/if}
      {:else}
        <!-- Mid-game the bar stays quiet; one way out, back to the practice hub. -->
        <a href="/practice" class="back-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14"><path d="M18 6 6 18M6 6l12 12"/></svg>
          Exit
        </a>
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
    {#if showTrial && !onPricing && !inGame}<a href="/pricing" class="nav-cta">Try 7 days free</a>{/if}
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
    /* No bar of its own: the nav sits on the page background. */
    background: transparent;
    flex-shrink: 0;
    /* Pinned, not inherited: many pages wrap the nav in a different font container,
       which changed the wordmark from page to page. This is the homepage's. */
    font-family: 'Nunito Variable', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }

  /* Same colour as the normal bar, so the nav looks identical on every page;
     sticky only changes whether it stays on screen while scrolling. */
  .navbar-sticky {
    position: sticky;
    top: 0;
    z-index: 10;
    /* Transparent at rest, but content must not show through while scrolling. */
    background: rgba(22, 36, 28, .82);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
  }

  .nav-left,
  .nav-right {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  .nav-right { justify-content: flex-end; margin-left: auto; }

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
  .cg { color: #b6eb88; }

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
    background: #213629;
    border: 1px solid #263e2f;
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
  .back-btn:hover { color: #fff; border-color: #3c5f43; background: #2a4233; }

  /* Icon links (Courses / Arcade / Leaderboard / Profile) */
  .nav-icon { display: grid; place-items: center; width: 42px; height: 42px; padding: 0; border: 0; border-radius: 12px; background: transparent; color: #a9a59d; cursor: pointer; text-decoration: none; transition: color .15s, background .15s; }
  .nav-icon svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .nav-icon:hover { color: #fff; background: rgba(255, 255, 255, .07); }
  .nav-icon.active { color: #b6eb88; background: rgba(182, 235, 136, .12); }
  .nav-icon:focus-visible { outline: 2px solid #b6eb88; outline-offset: 2px; }
  .nav-cta { display:inline-flex;align-items:center;justify-content:center;padding:8px 13px;border:0;border-radius:9px;background:#b6eb88;color:#1e3225;font-family:inherit;font-size:.78rem;font-weight:900;text-decoration:none;white-space:nowrap;box-shadow:0 3px 0 #28753c;cursor:pointer;transition:background .15s,transform .15s; }
  .nav-cta:hover { background:#b6eb88;transform:translateY(-1px); }
  /* Profile button */
  .profile-btn {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #213629;
    border: 1px solid #2c4234;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    padding: 0;
  }
  .profile-btn:hover {
    border-color: #b6eb88;
    background: #2a4233;
    box-shadow: 0 0 12px rgba(182, 235, 136, 0.2);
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
    .nav-right { gap: 4px; }
    .brand-link { gap: 8px; }
    .navbar.navbar-has-compact { display: none; }
    .navbar-tabbar .nav-icon { display: none; }
    .navbar-compact-mobile { display: flex; }
    /* The bottom tab bar owns section navigation on phones. Keep this row to
       the brand and one account/conversion action. */
    .navbar-links .nav-section-link,
    .navbar-links .mobile-hide { display: none; }
    .navbar-links .nav-left { flex-shrink: 1; }
    .navbar-links .nav-right { flex: 0 0 auto; overflow: visible; margin-left: 8px; }
    .navbar-links .nav-account-link { flex-shrink: 0; }
    .navbar-links .nav-cta { flex-shrink:0;padding:7px 10px;font-size:.72rem; }
  }
  @media (max-width: 400px) {
    .brand-text { font-size: 1.12rem; }
    .logo-frame { width: 28px; height: 28px; }
    .brand-link { gap: 4px; }
  }
</style>
