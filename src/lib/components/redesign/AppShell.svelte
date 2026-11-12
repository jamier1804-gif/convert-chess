<script lang="ts">
  import { page } from '$app/stores';
  import '$lib/redesign/tokens.css';
  import ShellIcon from './ShellIcon.svelte';
  import { NAV, activeNav, sectionLabel } from '$lib/redesign/nav';
  import { shellEvent } from '$lib/redesign/events';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { loginStreak } from '$lib/stores/progress';
  import { isPremium } from '$lib/stores/tier';
  import { PRICE_DISPLAY } from '$lib/experiments/pricing';
  // The yearly price, shown next to every upgrade button so nobody has to go looking for it.
  const yearly = PRICE_DISPLAY.control.yearly.amount;

  $: active = activeNav($page.url.pathname);
  $: section = sectionLabel($page.url.pathname);
  const year = new Date().getFullYear();
</script>

<div class="cc-app shell">
  <aside class="sidebar" aria-label="Main navigation">
    <a class="brand" href="/" aria-label="ConvertChess home">
      <img src="/logo-knight.png" alt="" width="40" height="40" />
      <span>convert<b>chess</b></span>
    </a>
    <nav>
      {#each NAV as item (item.id)}
        <a href={item.href} data-nav={item.id} on:click={() => shellEvent('nav_click', item.id)} class:active={active === item.id} aria-current={active === item.id ? 'page' : undefined}>
          <span class="nav-icon"><ShellIcon name={item.icon} size={21} /></span>
          <span class="label">{item.label}</span>
        </a>
      {/each}
    </nav>
    <div class="bottom">
    {#if !$isPremium}
      <a class="upsell" href="/pricing">
        <span class="crown"><ShellIcon name="crown" size={18} fill stroke={1.5} /></span>
        <strong>Go Premium · {yearly}/year</strong>
        <small>Every course, unlimited practice. 7 days free.</small>
      </a>
    {/if}
    </div>
  </aside>

  <div class="main">
    <header class="topbar">
      <a class="mobile-brand" href="/" aria-label="ConvertChess home"><img src="/logo-knight.png" alt="" width="30" height="30" /><span>convert<b>chess</b></span></a>
      <div class="crumb">{section}</div>
      <div class="right">
        <span class="stat flame" class:on={$loginStreak > 0} title="Day streak"><ShellIcon name="flame" size={18} fill stroke={1.5} /> {$loginStreak}</span>
        {#if !$isPremium}<a class="pill" href="/pricing"><ShellIcon name="crown" size={15} fill stroke={1.5} /><span class="hide-sm">Go Premium · {yearly}/yr</span><span class="only-sm">Go Premium</span></a>{/if}
        {#if $currentUser}
          <a class="pill quiet icon-pill" href="/profile" aria-label="Your profile" title="Your profile"><ShellIcon name="user" size={18} /></a>
        {:else}
          <div class="auth-actions" aria-label="Account">
            <button class="pill quiet" on:click={() => showSignInModal('sign-in')}>Sign in</button>
            <button class="pill signup" on:click={() => showSignInModal('nav-signup')}>Sign up</button>
          </div>
        {/if}
      </div>
    </header>

    <main class="content"><slot /></main>

    <footer>
      <span>© {year} ConvertChess</span>
      <a href="/about">About</a><a href="/support">Support</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>
    </footer>
  </div>

  <nav class="tabs" aria-label="Main navigation">
    {#each NAV as item (item.id)}
      <a href={item.href} data-nav={item.id} on:click={() => shellEvent('nav_click', item.id)} class:active={active === item.id} aria-current={active === item.id ? 'page' : undefined}>
        <span class="nav-icon"><ShellIcon name={item.icon} size={21} /></span>
        <span>{item.short ?? item.label}</span>
      </a>
    {/each}
  </nav>
</div>

<style>
  .shell { display: flex; }

  /* ── Sidebar ── */
  .sidebar {
    position: sticky; top: 0; align-self: flex-start; height: 100vh; flex: 0 0 var(--sidebar-w);
    display: flex; flex-direction: column; gap: 4px; padding: 24px 14px 18px;
    background: var(--side); border-right: 1px solid var(--line);
  }
  .brand { display: flex; align-items: center; gap: 9px; padding: 0 8px; margin-bottom: 34px; font-size: 21px; font-weight: 900; letter-spacing: -.045em; }
  .brand img, .mobile-brand img { object-fit: contain; }
  .brand b, .mobile-brand b { color: var(--accent); }
  .sidebar nav { display: grid; gap: 6px; }
  .sidebar nav a {
    display: flex; align-items: center; gap: 14px; min-height: 50px; padding: 0 14px;
    border: 2px solid transparent; border-radius: var(--r-md);
    color: var(--muted); font-size: 13px; font-weight: 800; letter-spacing: .01em;
  }
  [data-nav="learn"] { --nav-colour: #b6eb88; }
  [data-nav="practice"] { --nav-colour: #79ccff; }
  [data-nav="review"] { --nav-colour: #ff8fb8; }
  [data-nav="games"] { --nav-colour: #c5a3ff; }
  [data-nav="leagues"] { --nav-colour: #ffd36c; }
  [data-nav="progress"] { --nav-colour: #ffad87; }
  .nav-icon { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 10px; color: var(--nav-colour); background: color-mix(in srgb, var(--nav-colour) 15%, var(--surface-2)); }
  .sidebar nav a:hover { background: color-mix(in srgb, var(--nav-colour) 10%, var(--surface)); color: var(--text); }
  .sidebar nav a.active { background: color-mix(in srgb, var(--nav-colour) 13%, transparent); border-color: color-mix(in srgb, var(--nav-colour) 60%, transparent); color: var(--nav-colour); }
  .sidebar nav a.active .nav-icon { background: color-mix(in srgb, var(--nav-colour) 23%, var(--surface-2)); }
  .bottom { margin-top: auto; display: grid; gap: 8px; }
  .upsell {
    display: grid; gap: 3px; padding: 14px; border: 1px solid var(--line-strong); border-radius: var(--r-lg);
    background: linear-gradient(160deg, var(--surface-3), var(--surface-2));
  }
  .upsell .crown { color: var(--tactics); margin-bottom: 4px; }
  .upsell strong { font-size: 13px; }
  .upsell small { color: var(--muted); font-size: 11px; line-height: 1.4; }
  .upsell:hover { border-color: var(--accent); }

  /* ── Top bar ── */
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .topbar {
    position: sticky; top: 0; z-index: 20; height: var(--topbar-h); padding: 0 clamp(16px, 4vw, 48px);
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    background: color-mix(in srgb, var(--top) 92%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line);
  }
  .crumb { font-size: 12px; font-weight: 850; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .mobile-brand { display: none; align-items: center; gap: 6px; font-size: 17px; font-weight: 900; letter-spacing: -.045em; }
  .right { display: flex; align-items: center; gap: 10px; }
  .stat { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 900; color: var(--faint); padding: 0 6px; }
  .stat.on { color: var(--flame); }
  /* A zero streak tells nobody anything, and on a 390px phone the header has no room for it. */
  .stat.flame:not(.on) { display: none; }
  .pill {
    display: inline-flex; align-items: center; gap: 7px; padding: 9px 14px; border-radius: var(--r-md);
    border: 1px solid var(--line-strong); background: var(--surface-3); color: var(--accent); font-size: 12px; font-weight: 850;
  }
  .pill:hover { background: var(--surface-2); }
  .pill { white-space: nowrap; }
  .pill.icon-pill { display: grid; place-items: center; width: 38px; height: 38px; padding: 0; border-radius: 50%; }
  .only-sm { display: none; }
  .auth-actions { display: flex; align-items: center; gap: 8px; }
  .pill.signup { color: var(--accent-ink); background: var(--accent); border-color: var(--accent); }
  .pill.signup:hover { background: var(--accent-hi); }
  .pill.quiet { background: transparent; color: var(--text); border-color: var(--line); }
  .content { width: 100%; max-width: 1180px; margin: 0 auto; padding: 36px clamp(16px, 4vw, 48px) 72px; flex: 1; }
  /* A game under review fills the window on a computer (GameReview): no footer to scroll to, and room for the board. */
  @media (min-width: 961px) {
    :global(body.game-reviewing) .content { max-width: 1400px; padding-top: 14px; padding-bottom: 0; }
    :global(body.game-reviewing) footer { display: none; }
    /* A position from your games on the board (review/drill, review/playout): the board fills the window, no footer. */
    :global(body.trainer-focus) .content { padding-top: 18px; padding-bottom: 0; }
    :global(body.trainer-focus) footer { display: none; }
  }
  footer { display: flex; flex-wrap: wrap; gap: 18px; padding: 20px clamp(16px, 4vw, 48px) 28px; border-top: 1px solid var(--line); color: var(--faint); font-size: 11px; }
  footer span { margin-right: auto; }
  footer a:hover { color: var(--text); }
  .tabs { display: none; }

  /* ── Tablet: icon rail ── */
  @media (max-width: 900px) {
    .sidebar { flex-basis: 72px; padding: 22px 10px; align-items: stretch; }
    .brand span, .label, .upsell strong, .upsell small { display: none; }
    .brand { justify-content: center; padding: 0; }
    .sidebar nav a { justify-content: center; padding: 0; }
    .upsell { padding: 12px 0; justify-items: center; }
    .upsell .crown { margin: 0; }
  }

  /* ── Phone: bottom tabs ── */
  @media (max-width: 640px) {
    .sidebar, .crumb, .hide-sm { display: none; }
    .only-sm { display: inline; }
    .topbar { height: 58px; }
    .right { gap: 6px; }
    .auth-actions { gap: 5px; }
    .auth-actions .pill { padding: 8px 9px; font-size: 11px; }

    /* Brand, price, Sign in and Sign up all fit a 360px phone with room to spare. */
    .topbar { padding: 0 12px; gap: 8px; }
    .mobile-brand { font-size: 15px; gap: 5px; min-width: 0; }
    .mobile-brand img { width: 26px; height: 26px; }
    .right { gap: 4px; min-width: 0; }
    .right .pill { padding: 7px 8px; font-size: 11px; }
    .right .pill :global(svg) { width: 13px; height: 13px; }
    .main { min-width: 0; overflow-x: clip; }
    .mobile-brand { display: flex; }
    .content { padding-top: 24px; padding-bottom: 104px; }
    footer { padding-bottom: 96px; }
    .tabs {
      position: fixed; z-index: 30; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(5, 1fr);
      padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); background: var(--side); border-top: 1px solid var(--line);
    }
    /* A game being reviewed has its own toolbar along the bottom (GameReview), in place of these tabs, and its own bar
       along the top (ReviewPage) in place of this header, so the whole board fits on the screen. */
    :global(body.game-reviewing) .tabs, :global(body.game-reviewing) .topbar { display: none; }
    :global(body.game-reviewing) .content { padding-top: 0; padding-bottom: 0; }
    /* The same for a position from your games being played (review/drill, review/playout): all the room to the board. */
    :global(body.trainer-focus) .tabs, :global(body.trainer-focus) .topbar, :global(body.trainer-focus) footer { display: none; }
    :global(body.trainer-focus) .content { padding-top: 10px; padding-bottom: 0; }
    .tabs a { display: grid; justify-items: center; gap: 3px; padding: 6px 0; border-radius: var(--r-md); color: var(--faint); font-size: 10px; font-weight: 800; }
    .tabs a.active { color: var(--nav-colour); }
    .tabs .nav-icon { width: 30px; height: 30px; border-radius: 9px; }
    .tabs a.active .nav-icon { background: color-mix(in srgb, var(--nav-colour) 24%, var(--surface-2)); }
  }
</style>
