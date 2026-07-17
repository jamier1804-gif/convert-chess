<script lang="ts">
  // Tab strip that makes game review, the diagnosis dashboard, and the drill
  // queue read as one product ("Blunder Coach") instead of three pages.
  import { page } from '$app/stores';

  // Two doors, one product: review a single game, or diagnose-and-drill
  // across all of them. Drills are part of Diagnosis (reached via its CTA),
  // not a third sibling.
  const tabs = [
    { href: '/my-blunders', label: 'Review' },
    { href: '/diagnosis', label: 'Diagnosis' },
  ];
  $: path = $page.url.pathname;
</script>

<nav class="coach-nav" aria-label="Blunder coach sections">
  {#each tabs as tab}
    <a href={tab.href} class="coach-nav-tab" class:active={path === tab.href}>{tab.label}</a>
  {/each}
</nav>

<style>
  .coach-nav {
    display: flex;
    gap: 4px;
    margin: 0 auto 18px;
    padding: 4px;
    width: fit-content;
    border: 1px solid #26261f;
    border-radius: 999px;
    background: #131310;
  }
  .coach-nav-tab {
    padding: 6px 16px;
    border-radius: 999px;
    color: #9a9a90;
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: none;
    transition: color .15s ease, background .15s ease;
  }
  .coach-nav-tab:hover { color: #d8d8d0; }
  .coach-nav-tab.active { background: #22221c; color: #e8e8e2; }
</style>
