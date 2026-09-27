<script lang="ts">
  import { onMount } from 'svelte';
  import { userId } from '$lib/stores/progress';

  // Compact, self-contained leaderboard for one arcade mode. Fetches the
  // generic /api/arcade/leaderboard endpoint. Bump `reloadKey` after a score
  // submit to pull the fresh standings.
  export let mode: string;
  export let accent = '#44cc44';
  export let reloadKey = 0;
  export let limit = 8;

  interface Entry {
    rank: number;
    user_id: string;
    username: string;
    avatar_piece: string;
    score: number;
    accuracy: number | null;
    best_combo: number | null;
  }

  let period: 'weekly' | 'alltime' = 'weekly';
  let entries: Entry[] = [];
  let userRank: number | null = null;
  let userBest: number | null = null;
  let loading = true;
  let error = false;
  let loadSeq = 0;

  // $userId (auto-subscribed), not get(userId) — the latter only runs once
  // at mount inside a $: statement (Svelte's dependency tracking sees the
  // bare `userId` binding, which never itself changes; it's the store's
  // VALUE that changes on sign-in, which get() doesn't subscribe to). That
  // left this panel stuck showing "Sign in to appear" for a guest who
  // signed in mid-session, until a full page reload.
  $: uid = $userId;

  async function load() {
    const seq = ++loadSeq;
    loading = true;
    error = false;
    try {
      const params = new URLSearchParams({ mode, period, userId: uid ?? '' });
      const res = await fetch(`/api/arcade/leaderboard?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (seq !== loadSeq) return; // a newer load superseded this one
      entries = data.entries ?? [];
      userRank = data.userRank;
      userBest = data.userBest;
    } catch {
      if (seq === loadSeq) error = true;
    } finally {
      if (seq === loadSeq) loading = false;
    }
  }

  function setPeriod(p: 'weekly' | 'alltime') {
    if (p === period) return;
    period = p;
    load();
  }

  // Reload on mount and whenever the parent bumps reloadKey.
  onMount(load);
  let firstRun = true;
  $: if (!firstRun) { void reloadKey; load(); } else { firstRun = false; }

  $: top = entries.slice(0, limit);
  $: userInTop = uid ? top.some((e) => e.user_id === uid) : false;
  $: userEntry = uid ? entries.find((e) => e.user_id === uid) : undefined;
  const MEDAL: Record<number, string> = { 1: '#fbbf24', 2: '#cbd5e1', 3: '#d08b5b' };
</script>

<div class="lb" style="--accent: {accent}">
  <div class="lb-head">
    <span class="lb-title">Leaderboard</span>
    <div class="lb-toggle">
      <button class:on={period === 'weekly'} on:click={() => setPeriod('weekly')}>Weekly</button>
      <button class:on={period === 'alltime'} on:click={() => setPeriod('alltime')}>All-time</button>
    </div>
  </div>

  {#if loading}
    <div class="lb-msg">Loading…</div>
  {:else if error}
    <div class="lb-msg">Couldn't load the leaderboard.</div>
  {:else if entries.length === 0}
    <div class="lb-msg">No scores yet — be the first to post one!</div>
  {:else}
    <div class="lb-list">
      {#each top as e (e.user_id)}
        {#if e.user_id === uid}
          <div class="lb-row me">
            <span class="lb-rank" style={MEDAL[e.rank] ? `color:${MEDAL[e.rank]}` : ''}>{e.rank}</span>
            <span class="lb-av">{e.avatar_piece || '♟'}</span>
            <span class="lb-name">{e.username}</span>
            <span class="lb-score">{e.score}</span>
          </div>
        {:else}
          <a class="lb-row lb-link" href="/profile/{e.user_id}">
            <span class="lb-rank" style={MEDAL[e.rank] ? `color:${MEDAL[e.rank]}` : ''}>{e.rank}</span>
            <span class="lb-av">{e.avatar_piece || '♟'}</span>
            <span class="lb-name">{e.username}</span>
            <span class="lb-score">{e.score}</span>
          </a>
        {/if}
      {/each}
    </div>

    {#if userEntry && !userInTop}
      <div class="lb-you">
        <div class="lb-row me">
          <span class="lb-rank">{userRank}</span>
          <span class="lb-av">{userEntry.avatar_piece || '♟'}</span>
          <span class="lb-name">{userEntry.username} (you)</span>
          <span class="lb-score">{userEntry.score}</span>
        </div>
      </div>
    {:else if uid && !userEntry}
      <div class="lb-msg lb-signin-hint">Post a score to join the board.</div>
    {:else if !uid}
      <div class="lb-msg lb-signin-hint">Sign in to appear on the leaderboard.</div>
    {/if}
  {/if}
</div>

<style>
  .lb { width: 100%; display: flex; flex-direction: column; gap: 8px; text-align: left; }
  .lb-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .lb-title { font-size: 0.66rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #777; }
  .lb-toggle { display: flex; gap: 2px; background: #121110; border: 1px solid #232220; border-radius: 8px; padding: 2px; }
  .lb-toggle button {
    font-size: 0.66rem; font-weight: 800; color: #888; background: transparent; border: none;
    padding: 4px 9px; border-radius: 6px; cursor: pointer; transition: background 0.15s, color 0.15s;
  }
  .lb-toggle button.on { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); }

  .lb-list { display: flex; flex-direction: column; gap: 3px; }
  .lb-row {
    display: grid; grid-template-columns: 22px 20px 1fr auto; align-items: center; gap: 8px;
    padding: 7px 9px; border-radius: 8px; background: #121110; border: 1px solid #1e1d1b;
    text-decoration: none;
  }
  .lb-row.me { background: color-mix(in srgb, var(--accent) 10%, #121110); border-color: color-mix(in srgb, var(--accent) 35%, #1e1d1b); }
  .lb-link { cursor: pointer; transition: border-color 0.15s, background 0.15s; }
  .lb-link:hover { border-color: color-mix(in srgb, var(--accent) 45%, #1e1d1b); background: #171615; }
  .lb-link:hover .lb-name { text-decoration: underline; }
  .lb-rank { font-size: 0.8rem; font-weight: 900; color: #888; text-align: center; font-variant-numeric: tabular-nums; }
  .lb-av { font-size: 1rem; line-height: 1; text-align: center; color: #eee; }
  .lb-name { font-size: 0.82rem; font-weight: 700; color: #e8e8e8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lb-score { font-size: 0.92rem; font-weight: 900; color: var(--accent); font-variant-numeric: tabular-nums; }

  .lb-you { margin-top: 2px; padding-top: 6px; border-top: 1px dashed #26241f; }
  .lb-msg { font-size: 0.78rem; color: #777; padding: 10px 4px; text-align: center; }
  .lb-signin-hint { color: #5f5f5f; padding: 6px 4px; }
</style>
