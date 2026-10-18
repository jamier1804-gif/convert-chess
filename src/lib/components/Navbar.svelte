<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { isJourneyPath, isPracticePath } from '$lib/navSections';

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
  /** `undefined` hides the Journey anchor; `null` shows the diagnostic CTA. */
  export let endgameElo: number | null | undefined = undefined;
  $: showCompactMobile = !!(mobileTitle && mobileBackHref);
  $: onJourney = isJourneyPath($page.url.pathname);
  $: onPractice = isPracticePath($page.url.pathname);
</script>

<nav class="navbar" class:navbar-sticky={sticky} class:navbar-has-compact={showCompactMobile} class:navbar-has-elo={endgameElo !== undefined}>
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
      {#if endgameElo !== undefined}
        <a class="elo-anchor" class:unranked={endgameElo === null} href="/onboarding" aria-label={endgameElo === null ? 'Unranked. Take the endgame diagnostic' : `Your estimated Endgame ELO is ${endgameElo}`}>
          <span>{endgameElo === null ? 'Unranked' : 'Your Endgame ELO'}</span>
          <strong>{endgameElo === null ? 'Take diagnostic' : endgameElo}</strong>
        </a>
      {/if}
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
      {#if !inGame}
        <a href="/journey" class="nav-link home-link" class:active={onJourney} aria-current={onJourney ? 'page' : undefined}>Journey</a>
        <a href="/practice" class="nav-link home-link" class:active={onPractice} aria-current={onPractice ? 'page' : undefined}>Arcade</a>
        {#if !$currentUser}
          <a href="/pricing" class="nav-link" class:active={$page.url.pathname === '/pricing'} aria-current={$page.url.pathname === '/pricing' ? 'page' : undefined}>Pricing</a>
        {/if}
        {#if $currentUser && $tierState.loaded && !$isPremium}
          <a href="/pricing" class="upgrade-pill" aria-label="Upgrade to Premium">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
              <polygon points="12 2 15 8 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 8 12 2"/>
            </svg>
            Upgrade
          </a>
        {/if}
        <a href="/leaderboard" class="lb-btn" aria-label="Leaderboard">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
            <path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/>
          </svg>
        </a>
      {/if}
      <button class="profile-btn" on:click={() => goto('/profile')} aria-label="Open profile">
        <svg viewBox="0 0 24 24" fill="none" stroke="#bbb" stroke-width="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
      </button>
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
  .elo-anchor {
    display:flex;align-items:center;gap:7px;padding:5px 9px;border:1px solid #315f3d;border-radius:10px;
    background:#142018;color:#8ce8a6;text-decoration:none;white-space:nowrap;
  }
  .elo-anchor span{color:#7e9985;font-size:.58rem;font-weight:850;letter-spacing:.06em;text-transform:uppercase}
  .elo-anchor strong{font-size:.76rem;font-weight:950;font-variant-numeric:tabular-nums}
  .elo-anchor:hover{border-color:#4b9a60;background:#17271c}
  .elo-anchor.unranked{border-color:#49453a;background:#1c1a16;color:#e6c969}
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

  /* Upgrade pill (shown to free-tier signed-in users) */
  .upgrade-pill {
    display: flex; align-items: center; gap: 6px;
    background: linear-gradient(135deg, #44cc44, #5ad95a);
    color: #0a0a09;
    padding: 8px 14px;
    border-radius: 20px;
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.3px;
    text-decoration: none;
    border: 1px solid #5ad95a;
    transition: all 0.15s;
  }
  .upgrade-pill:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 16px rgba(68, 204, 68, 0.35);
  }
  .upgrade-pill svg { fill: #0a0a09; }

  /* Text nav links (Arcade / Learn) */
  .nav-link {
    color: #aaa;
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: none;
    padding: 6px 4px;
    transition: color 0.2s;
  }
  .nav-link:hover { color: #fff; }
  .nav-link.active { color: #f2f0ec; }
  .nav-link.active::after { content: ''; display: block; height: 2px; margin-top: 5px; border-radius: 999px; background: #43c76a; }

  /* Leaderboard button */
  .lb-btn {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: #1a1917;
    border: 1px solid #333;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #666;
    text-decoration: none;
    transition: all 0.2s;
  }
  .lb-btn:hover {
    border-color: #fbbf24;
    color: #fbbf24;
    background: rgba(251,191,36,0.06);
  }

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
    /* "Home" is redundant on the homepage and expendable elsewhere when the
       logo already provides the same destination. Keeping it was forcing the
       entire 390px layout wider than the viewport. */
    .home-link { display: none; }
    .brand-text { font-size: 1.3rem; }
    .logo-frame { width: 32px; height: 32px; }
    .lb-btn { width: 38px; height: 38px; }
    .profile-btn { width: 38px; height: 38px; }
    /* Free accounts get an extra Upgrade pill; full size it pushed the right
       side under the wordmark on phone widths. */
    .nav-right { gap: 8px; }
    .brand-link { gap: 8px; }
    .elo-anchor{margin-left:2px;padding:4px 7px}.elo-anchor span{display:none}.elo-anchor strong{font-size:.68rem}.elo-anchor:not(.unranked) strong:before{content:'ELO '}
    .upgrade-pill { padding: 7px 11px; font-size: 0.78rem; }
    .upgrade-pill svg { display: none; }
    .navbar.navbar-has-compact { display: none; }
    .navbar-compact-mobile { display: flex; }
  }
  @media (max-width: 400px) {
    .brand-text { font-size: 1.12rem; }
    .logo-frame { width: 28px; height: 28px; }
    .brand-link { gap: 4px; }
    .upgrade-pill { padding: 7px 10px; }
    .navbar-has-elo .brand-text{display:none}
    .navbar-has-elo .elo-anchor{display:flex}
  }
  @media (max-width: 340px) {
    .lb-btn { display: none; }
  }
</style>
