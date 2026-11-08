<script lang="ts">
  // Where a password-reset email lands. Supabase signs the player in from the
  // link itself (a recovery session), so all that's left is choosing the new
  // password. Also how accounts from the old email-link sign-in set one.
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { authLoading, currentUser, updatePassword } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import '$lib/styles/theme.css';

  let password = '';
  let confirm = '';
  let error = '';
  let busy = false;
  let done = false;
  // The link carries the session in the URL; give it a moment to be read
  // before saying the link has expired.
  let waited = false;
  onMount(() => { const t = setTimeout(() => { waited = true; }, 2500); return () => clearTimeout(t); });

  async function save() {
    error = '';
    if (password.length < 8) { error = 'Use at least 8 characters.'; return; }
    if (password !== confirm) { error = 'The two passwords don’t match.'; return; }
    busy = true;
    const result = await updatePassword(password);
    busy = false;
    if (result.error) { error = result.error; return; }
    done = true;
    track('password_reset_completed');
  }
</script>

<svelte:head>
  <title>Reset your password — ConvertChess</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="reset">
  <section class="card">
    {#if done}
      <h1>Password saved</h1>
      <p>You’re signed in. Next time, sign in with your email and this password.</p>
      <a class="primary" href="/">Go to my courses</a>
    {:else if $currentUser}
      <h1>Choose a new password</h1>
      <form on:submit|preventDefault={save}>
        <label for="new-password">New password</label>
        <input id="new-password" type="password" autocomplete="new-password" placeholder="At least 8 characters" bind:value={password} disabled={busy} />
        <label for="confirm-password">Type it again</label>
        <input id="confirm-password" type="password" autocomplete="new-password" bind:value={confirm} disabled={busy} />
        {#if error}<p class="error" role="alert">{error}</p>{/if}
        <button class="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
    {:else if $authLoading || !waited}
      <p class="muted" role="status">Checking your link…</p>
    {:else}
      <h1>This link has expired</h1>
      <p>Reset links work once and only for a short time. Open sign-in, choose “Forgot password?” and we’ll send a new one.</p>
      <a class="primary" href="/?signin=1">Back to sign in</a>
    {/if}
  </section>
</main>

<style>
  .reset { min-height: calc(100vh - 58px); display: grid; place-items: start center; padding: 48px 16px; background: #16241c; color: #eeeae3; font-family: 'Nunito Variable', sans-serif; }
  .card { display: flex; flex-direction: column; gap: 14px; width: min(100%, 420px); padding: 28px; border: 1px solid #263e2f; border-radius: 18px; background: #1e3225; box-sizing: border-box; }
  h1 { margin: 0; color: #f5f3ee; font-size: 1.6rem; letter-spacing: -.02em; }
  p { margin: 0; color: #b5b1a8; line-height: 1.55; }
  .muted { color: #8f8b84; text-align: center; }
  form { display: flex; flex-direction: column; gap: 8px; }
  label { color: #d6d2ca; font-size: .84rem; font-weight: 800; }
  input { box-sizing: border-box; width: 100%; padding: 13px; border: 1px solid #2b4234; border-radius: 11px; background: #1b2c21; color: #fff; font: inherit; }
  input:focus { outline: none; border-color: #b6eb88; }
  .error { color: #f98b8b; font-size: .88rem; }
  .primary { display: block; box-sizing: border-box; width: 100%; margin-top: 6px; padding: 14px; border: 0; border-radius: 12px; background: #b6eb88; color: #1e3124; font: inherit; font-weight: 900; text-align: center; text-decoration: none; cursor: pointer; }
  .primary:disabled { opacity: .7; }
</style>
