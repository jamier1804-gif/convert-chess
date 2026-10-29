<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { authModalRequested } from '$lib/stores/auth';
  import { isJourneyPath, isLeaderboardPath, isPracticePath, isProfilePath, showsTabBar } from '$lib/navSections';

  $: path = $page.url.pathname;
  $: visible = showsTabBar(path);
  let hidden = false;
  // Closing the sign-in sheet shouldn't leave the tab bar stuck away.
  $: if (!$authModalRequested) hidden = false;
  $: tabs = [
    { href: '/', label: 'Courses', active: isJourneyPath(path), icon: '<path d="M12 21s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/>' },
    { href: '/arcade', label: 'Arcade', active: isPracticePath(path), icon: '<polygon points="13 2 3 14 11 14 9 22 21 10 13 10 13 2"/>' },
    { href: '/leaderboard', label: 'Leaderboards', active: isLeaderboardPath(path), icon: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 13v4M8.5 20h7M10 17h4l.5 3h-5l.5-3Z"/>' },
    { href: '/profile', label: 'Profile', active: isProfilePath(path), icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' },
  ];

  onMount(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const nextY = window.scrollY;
      const delta = nextY - lastY;
      if (nextY < 16) hidden = false;
      else if (delta > 8) { hidden = true; lastY = nextY; }
      else if (delta < -8) { hidden = false; lastY = nextY; }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  });
</script>

{#if visible}
  <div class="spacer" aria-hidden="true"></div>
  <nav class="tabbar" class:hidden aria-label="Main">
    {#each tabs as tab (tab.href)}
      <a href={tab.href} class:active={tab.active} aria-current={tab.active ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{@html tab.icon}</svg>
        <span>{tab.label}</span>
      </a>
    {/each}
  </nav>
{/if}

<style>
  .spacer, .tabbar { display: none; }
  @media (max-width: 640px) {
    .spacer { display: block; height: calc(64px + env(safe-area-inset-bottom)); }
    .tabbar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; display: grid; grid-template-columns: repeat(4, 1fr);
      padding: 6px 8px calc(6px + env(safe-area-inset-bottom)); border-top: 1px solid #24221e;
      background: rgba(18, 17, 14, .96); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      transition: transform .2s ease;
    }
    .tabbar.hidden { transform: translateY(110%); pointer-events: none; }
    a {
      display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 6px 0; border-radius: 12px;
      color: #8f8b84; font-family: 'Inter', sans-serif; font-size: .7rem; font-weight: 800; text-decoration: none;
      -webkit-tap-highlight-color: transparent;
    }
    a.active { color: #5ee36a; }
    a.active svg { filter: drop-shadow(0 0 2px currentColor) drop-shadow(0 0 6px rgba(94, 227, 106, .55)); }
    a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: -2px; }
    svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
  }
  @media (prefers-reduced-motion: reduce) { .tabbar { transition: none; } }
</style>
