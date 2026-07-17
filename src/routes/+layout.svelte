<script>
  import { onMount, onDestroy } from 'svelte';
  import favicon from '$lib/assets/favicon.svg';
  import AuthModal from '$lib/components/AuthModal.svelte';
  import PaywallModal from '$lib/components/PaywallModal.svelte';
  import CelebrationOverlay from '$lib/components/CelebrationOverlay.svelte';
  import { initAuth, currentUser, authLoading, isGuest } from '$lib/stores/auth';
  import { initProfile } from '$lib/stores/progress';
  import { loadUserTier, clearUserTier } from '$lib/stores/tier';
  import { syncXpAndCelebrate } from '$lib/utils/xpSync';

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
    // see stale Premium state from the previous account.
    const unsubUser = currentUser.subscribe(u => { if (u === null) clearUserTier(); });
    const prevDestroy = unsubscribeAuth;
    unsubscribeAuth = () => { prevDestroy(); unsubUser(); };
  });

  onDestroy(() => {
    unsubscribeAuth();
  });

  let showModal = $derived(!$authLoading && $currentUser === null && !$isGuest);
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
