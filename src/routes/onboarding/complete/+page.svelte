<script lang="ts">
  import { onMount } from 'svelte';
  import type { User } from '@supabase/supabase-js';
  import Navbar from '$lib/components/Navbar.svelte';
  import { currentUser } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { levelById } from '$lib/levels';

  let saving = true;
  let startLabel: string | null = null;
  let startHref = '/';

  onMount(async () => {
    const user = await new Promise<User | null>((resolve) => {
      let unsubscribe = () => {};
      unsubscribe = currentUser.subscribe((value) => {
        if (value === undefined) return;
        resolve(value);
        queueMicrotask(unsubscribe);
      });
    });
    if (!user) { location.href = '/onboarding'; return; }

    // Copies the starting level chosen as a guest onto the new account.
    const profile = await loadJourneyProfile(true);
    const level = profile.focusLevel ?? profile.startLevel;
    if (level) {
      startLabel = levelById(level)?.label ?? null;
      startHref = `/#chapter-${level}`;
    }
    saving = false;
    track('onboarding_account_saved', { start_level: level });
  });
</script>

<svelte:head><title>Your journey is saved — ConvertChess</title></svelte:head>
<Navbar showStreakAndProfile={true} />
<main class="complete"><section>
  {#if saving}<p>Saving your journey…</p>{:else}
    <p class="eyebrow">Account ready</p>
    <h1>Your journey is saved.</h1>
    <p>{startLabel ? `You’re starting at ${startLabel} Elo. Your progress now follows you to any device.` : 'Your progress now follows you to any device.'}</p>
    <a class="primary" href={startHref}>Go to my journey</a>
  {/if}
</section></main>
<style>.complete{min-height:calc(100vh - 58px);display:grid;place-items:center;padding:24px;background:#0a0a09;color:#eeeae3;font-family:Inter,sans-serif}.complete section{max-width:590px;text-align:center}.eyebrow{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}h1{font-size:clamp(2.2rem,7vw,3.4rem);margin:8px 0;letter-spacing:-.03em}p{color:#a8a49c;line-height:1.6}.primary{display:inline-block;margin:18px 7px 0;padding:13px 18px;border-radius:12px;font-weight:900;text-decoration:none}.primary{background:#62db84;color:#07140a;box-shadow:0 4px 0 #2b7a45}</style>
