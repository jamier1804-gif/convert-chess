<script lang="ts">
  // Chess account linking block on the profile page. Owns its own load /
  // save / unlink lifecycle so the parent doesn't have to thread state
  // through. The diagnosis page reads the same `profiles.linked_*` columns
  // and benefits from the snapshot of `linked_games_at_link` we record on
  // save (Lichess only — Chess.com has no equivalent endpoint).

  import { supabase } from '$lib/supabase';

  export let userId: string | null;

  type LinkedPlatform = 'lichess' | 'chesscom';

  let linkLoaded = false;
  let linkedUsername: string | null = null;
  let linkedPlatform: LinkedPlatform | null = null;
  let editingLink = false;
  let linkUsernameInput = '';
  let linkPlatformInput: LinkedPlatform = 'lichess';
  let linkSaving = false;
  let linkError = '';

  // Re-load whenever userId changes (sign-in / sign-out / switch).
  $: void loadFor(userId);

  async function loadFor(uid: string | null) {
    if (!uid) {
      linkLoaded = true;
      linkedUsername = null;
      linkedPlatform = null;
      return;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('linked_username, linked_platform')
      .eq('user_id', uid)
      .maybeSingle();
    if (error) {
      console.warn('[profile] loadLink failed', error);
      linkLoaded = true;
      return;
    }
    linkedUsername = data?.linked_username ?? null;
    linkedPlatform = (data?.linked_platform as LinkedPlatform | null) ?? null;
    linkLoaded = true;
  }

  // Lichess exposes a public endpoint that returns total games played. We
  // snapshot this at link time so the diagnosis page can later detect new
  // games and prompt a re-run. Chess.com has no comparable field — we
  // record null and the new-games banner stays off for that platform.
  async function fetchLichessCount(name: string): Promise<number | null> {
    try {
      const res = await fetch(`https://lichess.org/api/user/${encodeURIComponent(name)}`);
      if (!res.ok) return null;
      const body = await res.json();
      const total = body?.count?.all;
      return typeof total === 'number' ? total : null;
    } catch {
      return null;
    }
  }

  function startEditingLink() {
    linkUsernameInput = linkedUsername ?? '';
    linkPlatformInput = linkedPlatform ?? 'lichess';
    linkError = '';
    editingLink = true;
  }

  function cancelEditingLink() {
    editingLink = false;
    linkError = '';
  }

  async function saveLink() {
    const name = linkUsernameInput.trim();
    if (!userId) return;
    if (!name) {
      linkError = 'Username required.';
      return;
    }
    linkSaving = true;
    linkError = '';
    const gamesAtLink = linkPlatformInput === 'lichess'
      ? await fetchLichessCount(name)
      : null;
    const { error } = await supabase
      .from('profiles')
      .upsert({
        user_id:              userId,
        linked_username:      name,
        linked_platform:      linkPlatformInput,
        linked_games_at_link: gamesAtLink,
        linked_at:            new Date().toISOString(),
      }, { onConflict: 'user_id' });
    linkSaving = false;
    if (error) {
      linkError = error.message;
      return;
    }
    linkedUsername = name;
    linkedPlatform = linkPlatformInput;
    editingLink = false;
  }

  async function unlinkAccount() {
    if (!userId) return;
    if (!confirm('Unlink your chess account? You can re-link anytime.')) return;
    linkSaving = true;
    linkError = '';
    const { error } = await supabase
      .from('profiles')
      .update({
        linked_username:      null,
        linked_platform:      null,
        linked_games_at_link: null,
        linked_at:            null,
      })
      .eq('user_id', userId);
    linkSaving = false;
    if (error) {
      linkError = error.message;
      return;
    }
    linkedUsername = null;
    linkedPlatform = null;
    editingLink = false;
  }
</script>

<div class="link-inline">
  {#if !linkLoaded}
    <span class="link-inline-muted">Loading…</span>
  {:else if editingLink}
    <div class="link-inline-form">
      <select bind:value={linkPlatformInput} disabled={linkSaving} class="link-inline-select">
        <option value="lichess">Lichess</option>
        <option value="chesscom">Chess.com</option>
      </select>
      <input
        type="text"
        bind:value={linkUsernameInput}
        placeholder="Username"
        disabled={linkSaving}
        autocomplete="off"
        class="link-inline-input"
      />
      <button class="link-inline-btn primary" on:click={saveLink} disabled={linkSaving}>
        {linkSaving ? '…' : 'Save'}
      </button>
      <button class="link-inline-btn" on:click={cancelEditingLink} disabled={linkSaving}>
        Cancel
      </button>
    </div>
  {:else if linkedUsername && linkedPlatform}
    <div class="link-inline-display">
      <span class="link-inline-tag">
        <span class="link-inline-platform">{linkedPlatform === 'lichess' ? 'Lichess' : 'Chess.com'}</span>
        <span class="link-inline-divider">•</span>
        <span class="link-inline-handle">{linkedUsername}</span>
      </span>
      <button class="link-inline-btn" on:click={startEditingLink}>Edit</button>
      <button class="link-inline-btn danger" on:click={unlinkAccount} disabled={linkSaving}>Unlink</button>
    </div>
  {:else}
    <div class="link-inline-display">
      <span class="link-inline-muted">Not linked</span>
      <button class="link-inline-btn primary" on:click={startEditingLink}>Link account</button>
    </div>
  {/if}
  {#if linkError}
    <p class="link-inline-error">{linkError}</p>
  {/if}
</div>

<style>
  .link-inline { display: flex; flex-direction: column; gap: 6px; width: 100%; }
  .link-inline-display,
  .link-inline-form {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .link-inline-tag {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    padding: 4px 10px;
    background: rgba(96, 165, 250, 0.1);
    border: 1px solid rgba(96, 165, 250, 0.25);
    border-radius: 6px;
    font-size: 0.88rem;
  }
  .link-inline-platform { color: #60a5fa; font-weight: 600; }
  .link-inline-divider { color: rgba(255, 255, 255, 0.35); }
  .link-inline-handle { color: #fff; }
  .link-inline-muted {
    color: rgba(255, 255, 255, 0.5);
    font-size: 0.88rem;
  }
  .link-inline-select,
  .link-inline-input {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    padding: 6px 10px;
    color: inherit;
    font-size: 0.88rem;
    font-family: inherit;
  }
  .link-inline-select { min-width: 110px; }
  .link-inline-input { min-width: 160px; flex: 1; }
  .link-inline-select:focus,
  .link-inline-input:focus {
    outline: none;
    border-color: rgba(96, 165, 250, 0.55);
  }
  .link-inline-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 6px;
    padding: 6px 12px;
    color: inherit;
    font-size: 0.82rem;
    font-family: inherit;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .link-inline-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.1); }
  .link-inline-btn.primary {
    background: #44cc44;
    color: #0a0a09;
    border-color: transparent;
    font-weight: 600;
  }
  .link-inline-btn.primary:hover:not(:disabled) { background: #3bb73b; }
  .link-inline-btn.danger {
    color: #f87171;
    border-color: rgba(248, 113, 113, 0.3);
    background: transparent;
  }
  .link-inline-btn.danger:hover:not(:disabled) {
    background: rgba(248, 113, 113, 0.1);
    border-color: rgba(248, 113, 113, 0.5);
  }
  .link-inline-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .link-inline-error {
    color: #f87171;
    font-size: 0.78rem;
    margin: 0;
  }
</style>
