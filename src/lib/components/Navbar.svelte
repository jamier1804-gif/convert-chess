<script lang="ts">
  import { goto } from '$app/navigation';
  import { puzzleStreak } from '$lib/stores/progress';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';

  // backHref: show a back/nav link on the right (or left when centerBrand)
  export let backHref: string | null = null;
  export let backLabel: string = 'Back';
  // showStreakAndProfile: show streak pill + profile button on the right
  export let showStreakAndProfile: boolean = false;
  // centerBrand: put brand text in the center, back button on the left (profile page style)
  export let centerBrand: boolean = false;
  // sticky: sticky + backdrop blur nav
  export let sticky: boolean = false;
</script>

<nav class="navbar" class:navbar-sticky={sticky}>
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
          <span class="cw">Convert</span><span class="cg">Chess</span>
        </span>
      </a>
    {/if}
  </div>

  <!-- Center (only when centerBrand) -->
  {#if centerBrand}
    <div class="nav-brand-center">
      <span class="cw">Convert</span><span class="cg">Chess</span>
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
      {#if $currentUser && $tierState.loaded && !$isPremium}
        <a href="/pricing" class="upgrade-pill" aria-label="Upgrade to Premium">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
            <polygon points="12 2 15 8 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 8 12 2"/>
          </svg>
          Upgrade
        </a>
      {/if}
      <div class="streak-pill">
        <svg class="icon-fire pulsing" viewBox="0 0 24 24" fill="none">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.2-2.2.6-3.3.7.3 1.2.9 1.9 1.8z" fill="#FF8800" stroke="#FF8800"/>
        </svg>
        <span>{$puzzleStreak}</span>
      </div>
      <a href="/leaderboard" class="lb-btn" aria-label="Leaderboard">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
          <path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/>
        </svg>
      </a>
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

<style>
  .navbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 32px;
    height: 70px;
    background: #161512;
    border-bottom: 1px solid #2a2a2a;
    flex-shrink: 0;
  }

  .navbar-sticky {
    position: sticky;
    top: 0;
    background: rgba(10, 10, 9, 0.92);
    backdrop-filter: blur(12px);
    border-bottom-color: #1a1917;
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

  /* Streak pill */
  .streak-pill {
    background: #1a1917;
    color: #fff;
    padding: 8px 16px;
    border-radius: 20px;
    font-size: 1rem;
    font-weight: 800;
    border: 1px solid #333;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .icon-fire { width: 22px; height: 22px; }
  .pulsing { animation: pulse 2s infinite ease-in-out; }
  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); filter: brightness(1.3); }
  }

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

  @media (max-width: 640px) {
    .navbar { padding: 0 16px; height: 56px; }
    .brand-text { font-size: 1.3rem; }
    .logo-frame { width: 32px; height: 32px; }
    .streak-pill { padding: 6px 12px; font-size: 0.9rem; gap: 7px; }
    .icon-fire { width: 18px; height: 18px; }
    .lb-btn { width: 38px; height: 38px; }
    .profile-btn { width: 38px; height: 38px; }
  }
</style>
