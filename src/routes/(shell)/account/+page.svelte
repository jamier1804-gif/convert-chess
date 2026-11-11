<script lang="ts">
  // Account / credentials page. Lives separately from /profile so that
  // identifying info (email) doesn't leak into screenshots of the
  // gamified profile. Auth-gated — bounces guests to home.

  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import SubscriptionSection from '$lib/components/SubscriptionSection.svelte';
  import { currentUser, authLoading, sendPasswordReset, signOut } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { setAnalyticsConsent } from '$lib/consent';
  import '$lib/styles/theme.css';

  let resetSent = false;
  async function sendReset() {
    if (!$currentUser?.email) return;
    const { error } = await sendPasswordReset($currentUser.email);
    resetSent = !error;
  }

  let deleting = false;
  let deleteError = '';

  async function handleDeleteAccount() {
    deleteError = '';
    const confirmed = window.confirm(
      'Delete your account? This permanently removes your progress, scores, and personal data, and cancels any active subscription. This cannot be undone.'
    );
    if (!confirmed) return;

    deleting = true;
    try {
      const res = await authedFetch('/api/account', { method: 'DELETE' });
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        deleteError = b?.message ?? `Could not delete account (${res.status})`;
        deleting = false;
        return;
      }
      // The account is gone: nothing to save, and we clear and redirect below.
      await signOut({ flush: false, redirectTo: null });
      // Account deletion should also remove this origin's locally stored
      // profile/progress, not leave a child's name or stats on a shared device.
      localStorage.clear();
      sessionStorage.clear();
      setAnalyticsConsent('declined');
      goto('/');
    } catch (e: any) {
      deleteError = e?.message ?? 'Could not delete account';
      deleting = false;
    }
  }

  // Bounce non-signed-in users back to home — there's nothing on this page
  // they can use. Wait until auth has resolved so we don't bounce mid-load.
  onMount(() => {
    const unsub = currentUser.subscribe(u => {
      if (!$authLoading && u === null) goto('/');
    });
    return unsub;
  });

  async function handleSignOut() {
    await signOut();
    goto('/');
  }
</script>

<svelte:head>
  <title>Account · ConvertChess</title>
</svelte:head>

<div class="page">

  <main class="content">
    {#if $currentUser}
      <header class="page-head">
        <h1>Account</h1>
      </header>

      <!-- Subscription block — compact strip for premium, upgrade pitch
           for free. The component branches internally on tier. -->
      <SubscriptionSection />

      <section class="card">
        <div class="row">
          <div class="row-label">Signed in as</div>
          <div class="row-value">{$currentUser.email ?? '—'}</div>
        </div>
        <div class="row">
          <div class="row-label">Sign-in method</div>
          <div class="row-value">{$currentUser.app_metadata?.provider === 'google' ? 'Google' : 'Email and password'}</div>
        </div>
        {#if $currentUser.app_metadata?.provider !== 'google' && $currentUser.email}
          <!-- Accounts made with the old email links have no password yet; this sets one. -->
          <div class="row">
            <div class="row-label">Password</div>
            <div class="row-value">
              {#if resetSent}Check your inbox for the link.{:else}<button class="text-action" on:click={sendReset}>Email me a link to set or change it</button>{/if}
            </div>
          </div>
        {/if}
      </section>

      <section class="card">
        <div class="action-row">
          <div>
            <div class="action-title">Weekly report <span class="soon-tag">Coming soon</span></div>
            <div class="action-desc">Once a week: your new games reviewed, how often each mistake on your plan came up, and whether the number is falling.</div>
          </div>
          <button class="btn-secondary" disabled aria-disabled="true">Not yet</button>
        </div>
      </section>

      <section class="card">
        <div class="action-row">
          <div>
            <div class="action-title">Sign out</div>
            <div class="action-desc">End this session on this device. Your progress and subscription are unaffected.</div>
          </div>
          <button class="btn-secondary" on:click={handleSignOut}>Sign out</button>
        </div>
      </section>

      <section class="card danger-zone">
        <div class="danger-header">Danger zone</div>
        <div class="action-row">
          <div>
            <div class="action-title">Delete account</div>
            <div class="action-desc">Permanently delete your account, progress, and personal data. This cannot be undone.</div>
          </div>
          <button class="btn-danger" disabled={deleting} on:click={handleDeleteAccount}>
            {deleting ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
        {#if deleteError}<p class="delete-error">{deleteError}</p>{/if}
      </section>
    {:else}
      <p class="muted">Loading…</p>
    {/if}
  </main>
</div>

<style>
  .text-action { padding: 0; border: 0; background: none; color: #b6eb88; font: inherit; font-weight: 700; cursor: pointer; }
  .text-action:hover { text-decoration: underline; }
  .page { min-height: 100vh; background: #0b110e; color: #e8e8e6; }
  .content {
    max-width: 720px;
    margin: 0 auto;
    padding: 40px 24px 80px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .page-head { margin-bottom: 8px; }
  .page-head h1 {
    font-size: 1.8rem; font-weight: 900; color: #fff;
    margin: 0 0 6px; letter-spacing: -0.5px;
  }

  .card {
    background: #111a16;
    border: 1px solid #1b2c21;
    border-radius: 16px;
    padding: 20px 22px;
  }

  .row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 10px 0;
    border-bottom: 1px solid #16241c;
    gap: 16px;
    flex-wrap: wrap;
  }
  .row:last-child { border-bottom: none; }
  .row-label {
    font-size: 0.78rem; font-weight: 800; color: #888;
    letter-spacing: 0.4px; text-transform: uppercase;
  }
  .row-value {
    font-size: 0.95rem; color: #e8e8e6;
    word-break: break-all;
  }

  .action-row {
    display: flex; justify-content: space-between; align-items: center;
    gap: 20px; flex-wrap: wrap;
  }
  .action-title { font-size: 0.98rem; font-weight: 700; color: #fff; }
  .action-desc { font-size: 0.85rem; color: #777; margin-top: 4px; line-height: 1.5; max-width: 420px; }

  .btn-secondary {
    background: none; border: 1px solid #263e2f;
    color: #ccc; padding: 9px 18px;
    border-radius: 8px; font-size: 0.88rem; font-weight: 700;
    cursor: pointer; font-family: inherit;
    transition: border-color 0.15s, background 0.15s, color 0.15s;
    flex-shrink: 0;
  }
  .btn-secondary:hover { border-color: #555; background: #14211a; color: #fff; }

  .danger-zone { border-color: #3a1f1f; background: #101815; }
  .danger-header {
    font-size: 0.72rem; font-weight: 800; color: #f87171;
    letter-spacing: 0.5px; text-transform: uppercase;
    margin-bottom: 10px;
  }
  .btn-danger {
    background: transparent; border: 1px solid rgba(248,113,113,0.35);
    color: #f87171; padding: 9px 18px;
    border-radius: 8px; font-size: 0.88rem; font-weight: 700;
    cursor: pointer; font-family: inherit;
    transition: background 0.15s, border-color 0.15s;
    flex-shrink: 0;
  }
  .btn-danger:hover:not(:disabled) { background: rgba(248,113,113,0.08); border-color: rgba(248,113,113,0.6); }
  .btn-danger:disabled { opacity: 0.45; cursor: not-allowed; }
  .delete-error {
    color: #f87171; font-size: 0.85rem; margin: 10px 0 0;
  }

  .muted { color: #555; font-size: 0.88rem; }
  .soon-tag { margin-left: 8px; padding: 3px 8px; border-radius: 999px; background: #17351f; color: #b6eb88; font-size: 0.7rem; font-weight: 800; vertical-align: middle; }
</style>
