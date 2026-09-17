<script>
  import { onMount, onDestroy } from 'svelte';
  import favicon from '$lib/assets/favicon.svg';
  import AuthModal from '$lib/components/AuthModal.svelte';
  import PaywallModal from '$lib/components/PaywallModal.svelte';
  import CelebrationOverlay from '$lib/components/CelebrationOverlay.svelte';
  import ScorePopups from '$lib/components/ScorePopups.svelte';
  import { page } from '$app/stores';
  import { initAuth, currentUser, authLoading, isGuest } from '$lib/stores/auth';
  import { initProfile } from '$lib/stores/progress';
  import { loadUserTier, clearUserTier } from '$lib/stores/tier';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import { track, identify } from '$lib/analytics';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';

  let { children } = $props();

  let unsubscribeAuth = () => {};

  onMount(() => {
    // Warm the shared Stockfish worker as early as possible (site-wide,
    // not per-page) so by the time someone actually navigates into Mate
    // Rush, the WASM fetch+compile has likely already finished in the
    // background instead of showing "Loading engine…".
    getSharedStockfish();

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
  });

  // Routes a signed-out visitor should be able to read/browse without an
  // auth wall slamming down over them — the homepage (connect an account,
  // get a diagnosis, train), pricing (read the offer before being asked to
  // sign in), and the legal/support pages. `?signin=1` forces the modal
  // open anyway (used when a signed-out visitor takes an action, like
  // starting a trial, that actually requires an account).
  const PUBLIC_ROUTES = new Set(['/', '/pricing', '/privacy', '/terms', '/support']);
  let onPublicRoute = $derived(PUBLIC_ROUTES.has($page.route.id ?? ''));
  let signinRequested = $derived($page.url.searchParams.get('signin') === '1');
  let showModal = $derived(
    !$authLoading && $currentUser === null && !$isGuest && (!onPublicRoute || signinRequested)
  );
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
  <!-- No default <title>/description here on purpose: every route sets its
       own, and unlike <title> (which SvelteKit dedupes, non-deterministically
       across layout+page), duplicate <meta name="description"> tags both
       survive into the HTML — crawlers/social parsers take the FIRST one
       they find, so a generic layout-level description would silently win
       over each page's specific one. -->
  <meta property="og:site_name" content="ConvertChess" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="{$page.url.origin}/logo1.png" />
  <meta property="og:url" content={$page.url.href} />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#if showModal}
  <AuthModal />
{/if}

<PaywallModal />

<CelebrationOverlay />

<ScorePopups />

{@render children()}
