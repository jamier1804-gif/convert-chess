<script>
  import { onMount, onDestroy } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { SITE_URL } from '$lib/siteUrl';
  import AuthModal from '$lib/components/AuthModal.svelte';
  import PaywallModal from '$lib/components/PaywallModal.svelte';
  import ScorePopups from '$lib/components/ScorePopups.svelte';
  import ToastStack from '$lib/components/ToastStack.svelte';
  import ConsentBanner from '$lib/components/ConsentBanner.svelte';
  import BottomNav from '$lib/components/BottomNav.svelte';
  import { page, navigating } from '$app/stores';
  import { initAuth, currentUser, authLoading, isGuest, authModalRequested } from '$lib/stores/auth';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { initProfile } from '$lib/stores/progress';
  import { loadUserTier, clearUserTier } from '$lib/stores/tier';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import { track, identify, trackLanding } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { initGoogleAnalytics } from '$lib/googleAnalytics';
  import { initGA4Conversions } from '$lib/googleConversions';
  import { initRedditPixel, trackRedditPageVisit } from '$lib/redditPixel';
  import '$lib/styles/theme.css';

  let { children } = $props();

  let unsubscribeAuth = () => {};
  let unsubscribeGA4Conversions = () => {};
  let unsubscribeRedditPixel = () => {};

  // Reddit's tag does not automatically see SvelteKit client-side route
  // changes. The helper de-duplicates the initial navigation.
  afterNavigate(() => trackRedditPageVisit());

  onMount(() => {
    initGoogleAnalytics();
    unsubscribeRedditPixel = initRedditPixel();
    unsubscribeGA4Conversions = initGA4Conversions();
    trackLanding();
    countStep('landing');

    unsubscribeAuth = initAuth((uid) => {
      initProfile(uid);
      loadUserTier(uid);
      // Record the user's current level + earned achievements as the baseline
      // WITHOUT celebrating, so only progress earned from here on pops a card.
      if (uid) void syncXpAndCelebrate({ silent: true });
    });
    // When the user signs out, clear the tier store so a new sign-in doesn't
    // see stale Premium state from the previous account. On the null -> user
    // transition (a fresh sign-in this session) stitch the anonymous visitor to
    // the user and record `authentication_completed`.
    let prevUser = undefined;
    const unsubUser = currentUser.subscribe(u => {
      if (u === null) clearUserTier();
      // Move rating tests (and other graded sessions) taken as a guest onto the
      // account on any page, not just the journey, so a sign-up straight from
      // the rating test result keeps it. Once per session; the server is idempotent.
      if (u) void claimGuestLevelsOnce(u.id);
      if (u && prevUser === null) {
        const createdMs = u.created_at ? Date.parse(u.created_at) : NaN;
        const isLikelyNew = Number.isFinite(createdMs) && Date.now() - createdMs < 60_000;
        identify(u);
        track('authentication_completed', {
          provider: u.app_metadata?.provider ?? 'unknown',
          is_likely_new_account: isLikelyNew, // HEURISTIC — not authoritative
        });
      }
      prevUser = u;
    });
    const prevDestroy = unsubscribeAuth;
    unsubscribeAuth = () => { prevDestroy(); unsubUser(); };
  });

  onDestroy(() => {
    unsubscribeAuth();
    unsubscribeGA4Conversions();
    unsubscribeRedditPixel();
  });

  // Routes a signed-out visitor should be able to read/browse without an
  // auth wall slamming down over them — the homepage, training runner, and
  // legal/support pages. Public so the "no sign-up" promise is real: ask
  // people to save progress only after they have experienced the product's
  // value. `?signin=1` forces the modal open anyway (used when a signed-out
  // visitor takes an action, like starting a trial, that actually requires
  // an account).
  // Keep in sync with static/sitemap.xml — that file is static (not derived
  // from this set) since it needs absolute canonical URLs and SvelteKit has
  // no build step here to generate one from this list automatically.
  const PUBLIC_ROUTES = new Set([
    '/',
    '/pricing',
    '/privacy',
    '/terms',
    '/support',
    '/how-it-works',
    '/about',
    '/test-login',
    // Guests see a calm "save your progress" card here instead of a wall.
    '/profile',
    '/leaderboard',
    '/rating-test',
    // The free game scan works without an account.
    '/scan',
  ]);
  const PUBLIC_ROUTE_PREFIXES = [
    '/journey',
    '/arcade',
    '/practice',
    '/levels',
    '/onboarding',
    '/report/',
    '/mate-rush',
    '/safe-or-blunder',
    '/convert-it',
    '/hold-the-draw',
    '/endgame-rush',
    '/courses/',
    '/endgames/',
  ];
  let onPublicRoute = $derived(
    PUBLIC_ROUTES.has($page.route.id ?? '')
      || PUBLIC_ROUTE_PREFIXES.some((prefix) => ($page.route.id ?? '').startsWith(prefix))
  );
  let signinRequested = $derived($page.url.searchParams.get('signin') === '1');
  // Consent is still offered on the surrounding browse pages, but never on
  // top of a board, timer or lesson controls. If a visitor goes straight to
  // play, they will see the choice when they next return to a browse page.
  let onImmersiveRoute = $derived(
    $page.url.pathname === '/rating-test'
      || $page.url.pathname === '/mate-rush'
      || $page.url.pathname === '/safe-or-blunder'
      || $page.url.pathname === '/convert-it'
      || $page.url.pathname === '/hold-the-draw'
      || $page.url.pathname.startsWith('/endgame-rush')
      || $page.url.pathname.startsWith('/practice/')
      || $page.url.pathname.startsWith('/levels/')
      || /^\/courses\/[^/]+\/[^/]+\/(learn|practice|practise)$/.test($page.url.pathname)
  );
  let showModal = $derived(
    !$authLoading && $currentUser === null && !$isGuest && (!onPublicRoute || signinRequested || $authModalRequested)
  );
</script>

<svelte:head>
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-clean-32x32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-clean-16x16.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <!-- No default <title>/description here on purpose: every route sets its
       own, and unlike <title> (which SvelteKit dedupes, non-deterministically
       across layout+page), duplicate <meta name="description"> tags both
       survive into the HTML — crawlers/social parsers take the FIRST one
       they find, so a generic layout-level description would silently win
       over each page's specific one. -->
  <meta property="og:site_name" content="ConvertChess" />
  <meta property="og:type" content="website" />
  {#if !$page.url.pathname.startsWith('/report/')}
    <meta property="og:image" content="{SITE_URL}/og-image.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
  {/if}
  <!-- Canonical origin, not $page.url.origin — Render also serves this app
       on its own onrender.com domain, and we never want that showing up as
       the canonical URL in a social preview or search result. -->
  <meta property="og:url" content="{SITE_URL}{$page.url.pathname}" />
  <link rel="canonical" href="{SITE_URL}{$page.url.pathname}" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#if showModal}
  <AuthModal />
{/if}

<PaywallModal />

<ScorePopups />

<ToastStack />

{#if !onImmersiveRoute}
  <ConsentBanner />
{/if}

<!-- Pages can take a few seconds to load on the current host; show that a
     click registered instead of leaving the page looking unresponsive. -->
{#if $navigating}
  <div class="nav-progress" role="progressbar" aria-label="Loading page"></div>
{/if}
{@render children()}

<BottomNav />

<style>
  .nav-progress {
    position: fixed;
    top: env(safe-area-inset-top, 0px);
    left: 0;
    z-index: 1000;
    height: 3px;
    width: 35%;
    background: #43c76a;
    animation: nav-progress 1.1s ease-in-out infinite;
  }
  @keyframes nav-progress {
    from { transform: translateX(-100%); }
    to { transform: translateX(300%); }
  }
</style>
