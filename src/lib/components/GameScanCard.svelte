<script lang="ts">
  // Scan a public Lichess or Chess.com account and open the verified report
  // of endgames that slipped. Free for everyone (rate limited server-side);
  // replaying the positions is Premium. authedFetch so Premium members get
  // their own allowance instead of the shared free one.
  import { goto } from '$app/navigation';
  import { track } from '$lib/analytics';
  import { authedFetch } from '$lib/authedFetch';
  import { countStep } from '$lib/funnelCount';

  /** Where this card sits, for analytics. */
  export let from: string;

  const USERNAME_RE = /^[a-zA-Z0-9_-]{2,30}$/;
  const ERRORS: Record<string, string> = {
    invalid_username: 'That doesn’t look like a username.',
    user_not_found: 'We couldn’t find that account. Check the spelling and the site.',
    rate_limited: 'Too many scans from here in the last hour. Try again later.',
    scan_timeout: 'That took too long. Try again in a minute.',
    upstream_busy: 'That chess site is busy right now. Try again in a minute.',
    sign_in_required: 'Sign in to scan your games.',
    premium_required: 'Scanning your games is a Premium feature.',
  };

  let platform: 'lichess' | 'chesscom' = 'lichess';
  let username = '';
  let scanning = false;
  let error = '';

  async function scan() {
    const name = username.trim();
    if (!USERNAME_RE.test(name)) { error = ERRORS.invalid_username; return; }
    error = '';
    scanning = true;
    track('game_scan_started', { from, platform });
    try {
      const response = await authedFetch('/api/public-scan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ platform, username: name }),
      });
      const body = await response.json().catch(() => null);
      if (response.ok && body?.url) {
        track('game_scan_completed', { from, platform });
        countStep('scan_completed');
        await goto(body.url);
        return;
      }
      error = ERRORS[body?.error] ?? 'The scan didn’t work. Try again in a minute.';
    } catch {
      error = 'The scan didn’t work. Check your connection and try again.';
    }
    scanning = false;
  }
</script>

<form class="scan" on:submit|preventDefault={scan}>
  <div class="sites" role="radiogroup" aria-label="Chess site">
    <button type="button" role="radio" aria-checked={platform === 'lichess'} class:on={platform === 'lichess'} on:click={() => (platform = 'lichess')} disabled={scanning}>Lichess</button>
    <button type="button" role="radio" aria-checked={platform === 'chesscom'} class:on={platform === 'chesscom'} on:click={() => (platform = 'chesscom')} disabled={scanning}>Chess.com</button>
  </div>
  <input bind:value={username} placeholder="Your username" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your username" disabled={scanning} />
  <button class="go" type="submit" disabled={scanning || !username.trim()}>{scanning ? 'Scanning your recent games…' : 'Scan my games'}{#if !scanning}&nbsp;→{/if}</button>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <p class="note">{scanning ? 'Checking every endgame against the tablebase. This takes up to 30 seconds.' : 'Free · only public games are read · no password'}</p>
</form>

<style>
  .scan { display: flex; flex-direction: column; gap: 8px; width: 100%; font-family: Inter, sans-serif; }
  .sites { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border: 1px solid #34322e; border-radius: 12px; background: #1d1c19; }
  .sites button { padding: 8px 10px; border: 0; border-radius: 8px; background: none; color: #918e87; font: inherit; font-size: .86rem; font-weight: 850; cursor: pointer; }
  .sites button.on { background: #62db84; color: #07150a; }
  input { box-sizing: border-box; width: 100%; padding: 12px 14px; border: 1px solid #39362f; border-radius: 11px; background: #11100d; color: #eeeae3; font: inherit; font-size: 1rem; }
  input:focus { outline: 2px solid #62db84; outline-offset: 1px; }
  .go { box-sizing: border-box; width: 100%; padding: 13px 16px; border: 0; border-radius: 11px; background: #62db84; color: #07150a; font: inherit; font-weight: 900; cursor: pointer; }
  .go:disabled { opacity: .7; cursor: default; }
  .error { margin: 0; color: #ff8a8a; font-size: .86rem; }
  .note { margin: 0; color: #8f8b84; font-size: .8rem; text-align: center; }
</style>
