<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { authModalRequested } from '$lib/stores/auth';
  import { isJourneyPath, isLeaderboardPath, isProfilePath, showsTabBar } from '$lib/navSections';

  $: path = $page.url.pathname;
  $: visible = showsTabBar(path);
  let hidden = false;
  // Closing the sign-in sheet shouldn't leave the tab bar stuck away.
  $: if (!$authModalRequested) hidden = false;
  $: tabs = [
    { href: '/', label: 'Courses', active: isJourneyPath(path), icon: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5V20"/>' },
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
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; display: grid; grid-template-columns: repeat(2, 1fr);
      padding: 6px 8px calc(6px + env(safe-area-inset-bottom)); border-top: 1px solid #2a4233;
      background: rgba(28, 45, 34, .96); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      transition: transform .2s ease;
    }
    .tabbar.hidden { transform: translateY(110%); pointer-events: none; }
    a {
      display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 6px 0; border-radius: 12px;
      color: #8f8b84; font-family: 'Nunito Variable', sans-serif; font-size: .7rem; font-weight: 800; text-decoration: none;
      -webkit-tap-highlight-color: transparent;
    }
    a.active { color: #b6eb88; }
    a.active svg { filter: drop-shadow(0 0 2px currentColor) drop-shadow(0 0 6px rgba(182, 235, 136, .55)); }
    a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: -2px; }
    svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
  }
  @media (prefers-reduced-motion: reduce) { .tabbar { transition: none; } }
</style>
