<script>
  import { onMount, onDestroy } from 'svelte';
  import favicon from '$lib/assets/favicon.svg';
  import AuthModal from '$lib/components/AuthModal.svelte';
  import PaywallModal from '$lib/components/PaywallModal.svelte';
  import CelebrationOverlay from '$lib/components/CelebrationOverlay.svelte';
  import { page } from '$app/stores';
  import { initAuth, currentUser, authLoading, isGuest } from '$lib/stores/auth';
  import { initProfile } from '$lib/stores/progress';
  import { loadUserTier, clearUserTier } from '$lib/stores/tier';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';
  import { homeIntro } from '$lib/stores/homeIntro';
  import { track, identify } from '$lib/analytics';

  let { children } = $props();

  let unsubscribeAuth = () => {};

  onMount(() => {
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
    //
    // We deliberately do NOT emit `account_created` / `login_completed`:
    // Supabase's client `onAuthStateChange` fires SIGNED_IN for both a brand-new
    // account and a returning login, so we cannot reliably tell them apart here.
    // Instead we attach a best-effort `is_likely_new_account` heuristic. The
    // reliable signal is a DB webhook on `auth.users` INSERT (see docs/analytics.md).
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
          created_at: u.created_at ?? null,
          last_sign_in_at: u.last_sign_in_at ?? null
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

  // Suppress the auto-popped auth modal on the homepage cold-open until the
  // visitor has played the 5-position intro (then it may show as normal).
  let onHome = $derived($page.route.id === '/');
  let showModal = $derived(
    !$authLoading && $currentUser === null && !$isGuest && (!onHome || $homeIntro)
  );
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{#if showModal}
  <AuthModal />
{/if}

<PaywallModal />

<CelebrationOverlay />

{@render children()}
