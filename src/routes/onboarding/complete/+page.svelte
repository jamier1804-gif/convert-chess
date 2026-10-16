<script lang="ts">
  import { onMount } from 'svelte';
  import type { User } from '@supabase/supabase-js';
  import Navbar from '$lib/components/Navbar.svelte';
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { ONBOARDING_STORAGE_KEY, parseOnboardingDraft } from '$lib/onboarding';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { levelById } from '$lib/levels';
  import { scanMyGames } from '$lib/myGames/client';

  let saving = true;
  let scanMessage = '';
  let savedReportUrl = '';
  let startLabel: string | null = null;
  let startHref = '/journey';

  onMount(async () => {
    const draft = parseOnboardingDraft(localStorage.getItem(ONBOARDING_STORAGE_KEY));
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
      startHref = `/journey#chapter-${level}`;
    }
    saving = false;
    track('onboarding_account_saved', { start_level: level, connected: !!draft.platform });
    try { localStorage.removeItem(ONBOARDING_STORAGE_KEY); } catch { /* optional */ }

    // The scan was public, but bookmarking it is authenticated. Save only
    // after OAuth/email signup completes, never before the account exists.
    const pendingReport = (() => {
      try { return sessionStorage.getItem('cc_pending_scan_report') ?? ''; }
      catch { return ''; }
    })();
    if (/^[0-9a-f-]{36}$/i.test(pendingReport)) {
      const bookmark = await authedFetch('/api/public-scan/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId: pendingReport }),
      }).catch(() => null);
      if (bookmark?.ok) {
        savedReportUrl = `/report/${pendingReport}`;
        try { sessionStorage.removeItem('cc_pending_scan_report'); } catch { /* no storage */ }
      } else {
        scanMessage = 'We could not save your report. Open the original report link to try again.';
      }
    }
    if (draft.platform && draft.username) {
      scanMessage = 'Finding an endgame from your recent games… You can start your journey while we look.';
      void scanMyGames({ platform: draft.platform, username: draft.username, speeds: ['blitz', 'rapid'] }, null)
        .then(({ found }) => { scanMessage = found ? 'Your free personal endgame is ready on your profile.' : "We didn't find a position this time. You can retry from your profile."; })
        .catch(() => { scanMessage = 'We could not finish the scan. You can retry from your profile.'; });
    }
  });
</script>

<svelte:head><title>Your journey is saved — ConvertChess</title></svelte:head>
<Navbar showStreakAndProfile={true} />
<main class="complete"><section>
  {#if saving}<p>Saving your journey…</p>{:else}
    <p class="eyebrow">Account ready</p>
    <h1>Your journey is saved.</h1>
    <p>{startLabel ? `You’re starting at Level ${startLabel}. Your progress now follows you to any device.` : 'Your progress now follows you to any device.'}</p>
    {#if scanMessage}<p class="scan" aria-live="polite">{scanMessage}</p>{/if}
    <a class="primary" href={startHref}>Go to my journey</a>
    {#if savedReportUrl}<a class="secondary" href={savedReportUrl}>Open my saved game report</a>{/if}
  {/if}
</section></main>
<style>.complete{min-height:calc(100vh - 58px);display:grid;place-items:center;padding:24px;background:#0a0a09;color:#eeeae3;font-family:Inter,sans-serif}.complete section{max-width:590px;text-align:center}.eyebrow{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}h1{font-size:clamp(2.2rem,7vw,3.4rem);margin:8px 0;letter-spacing:-.03em}p{color:#a8a49c;line-height:1.6}.scan{padding:12px;border:1px solid #2b4b31;border-radius:10px;background:#111a12}.primary,.secondary{display:inline-block;margin:18px 7px 0;padding:13px 18px;border-radius:12px;font-weight:900;text-decoration:none}.primary{background:#62db84;color:#07140a;box-shadow:0 4px 0 #2b7a45}.secondary{color:#cbc7bf;border:1px solid #38352f}</style>
