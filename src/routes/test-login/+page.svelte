<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { supabase } from '$lib/supabase';

  let email = $state('');
  let password = $state('');
  let busy = $state(false);
  let error = $state('');

  function safeDestination(value: string | null): string {
    return value?.startsWith('/') && !value.startsWith('//') ? value : '/journey';
  }

  async function signIn() {
    if (busy) return;
    busy = true;
    error = '';

    try {
      const response = await fetch('/api/auth/test-login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const result = await response.json() as {
        accessToken?: string;
        refreshToken?: string;
        error?: string;
      };

      if (!response.ok || !result.accessToken || !result.refreshToken) {
        error = result.error ?? 'Unable to sign in.';
        return;
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
      });
      if (sessionError) {
        error = 'Unable to start the test session.';
        return;
      }

      await goto(safeDestination($page.url.searchParams.get('next')));
    } catch {
      error = 'Unable to reach sign-in. Please try again.';
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head>
  <title>Test account sign in · ConvertChess</title>
  <meta name="robots" content="noindex,nofollow" />
</svelte:head>

<main class="test-login">
  <form onsubmit={(event) => { event.preventDefault(); void signIn(); }}>
    <div class="brand"><span>Convert</span>Chess</div>
    <h1>Test account sign in</h1>
    <p>This page only accepts accounts on the private test allowlist.</p>

    <label for="test-email">Email</label>
    <input
      id="test-email"
      type="email"
      autocomplete="username"
      bind:value={email}
      required
      disabled={busy}
    />

    <label for="test-password">Password</label>
    <input
      id="test-password"
      type="password"
      autocomplete="current-password"
      bind:value={password}
      required
      disabled={busy}
    />

    {#if error}<p class="error" role="alert">{error}</p>{/if}

    <button type="submit" disabled={busy}>
      {busy ? 'Signing in…' : 'Sign in'}
    </button>
  </form>
</main>

<style>
  .test-login {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 24px;
    background: #0d0d0b;
    color: #f5f3ec;
  }
  form {
    width: min(100%, 390px);
    display: grid;
    gap: 12px;
    padding: 32px;
    border: 1px solid #2e2d28;
    border-radius: 18px;
    background: #171612;
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.35);
  }
  .brand { margin-bottom: 8px; font-size: 1.35rem; font-weight: 900; }
  .brand span { color: #55cf55; }
  h1 { margin: 0; font-size: 1.55rem; }
  p { margin: 0 0 8px; color: #9b998f; line-height: 1.5; }
  label { margin-top: 5px; color: #d8d5ca; font-size: 0.85rem; font-weight: 700; }
  input {
    width: 100%;
    box-sizing: border-box;
    padding: 12px 13px;
    border: 1px solid #3a3933;
    border-radius: 10px;
    background: #0f0f0d;
    color: #fff;
    font: inherit;
  }
  input:focus { outline: 2px solid #55cf55; outline-offset: 1px; }
  button {
    margin-top: 8px;
    padding: 13px 18px;
    border: 0;
    border-radius: 10px;
    background: #55cf55;
    color: #071007;
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }
  button:disabled { cursor: wait; opacity: 0.65; }
  .error { margin: 2px 0 0; color: #ff8989; font-size: 0.85rem; }
</style>
