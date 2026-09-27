<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { userId as myUserId } from '$lib/stores/progress';
  import { GAMES } from '$lib/data/skills';
  import '$lib/styles/theme.css';

  $: viewedId = $page.params.userId;

  // Viewing your own public profile just isn't useful — send back to the
  // full (editable) profile page instead.
  $: if (viewedId && $myUserId && viewedId === $myUserId) {
    goto('/profile', { replaceState: true });
  }

  interface PublicProfile {
    username: string;
    avatar_piece: string | null;
    custom_avatar_url: string | null;
    member_since: string | null;
    player_rating: number | null;
  }
  interface ModeBest { score: number; accuracy: number | null; best_combo: number | null }

  let profile: PublicProfile | null = null;
  let bestByMode: Record<string, ModeBest> = {};
  let loading = true;
  let notFound = false;

  async function load(id: string) {
    loading = true;
    notFound = false;
    profile = null;
    bestByMode = {};
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(id)}`);
      if (res.status === 404) { notFound = true; return; }
      if (!res.ok) throw new Error();
      const body = await res.json();
      profile = body.profile;
      bestByMode = body.bestByMode ?? {};
    } catch {
      notFound = true;
    } finally {
      loading = false;
    }
  }

  onMount(() => { if (viewedId) load(viewedId); });
  $: if (viewedId) load(viewedId);

  $: playedGames = GAMES.filter((g) => bestByMode[g.key]);
</script>

<svelte:head>
  <title>{profile ? `${profile.username} — ConvertChess` : 'Player profile — ConvertChess'}</title>
  <meta name="description" content="View this player's stats and best runs on ConvertChess." />
</svelte:head>

<div class="page">
  <Navbar backHref="/" backLabel="Home" centerBrand={true} sticky={true} />

  <main class="content">
    {#if loading}
      <div class="msg">Loading profile…</div>
    {:else if notFound || !profile}
      <div class="msg">
        <p>This player hasn't set up a profile yet.</p>
      </div>
    {:else}
      <div class="identity-card card">
        <div class="id-top-row">
          <div class="id-avatar">
            {#if profile.custom_avatar_url}
              <img src={profile.custom_avatar_url} alt="" class="avatar-photo" />
            {:else}
              <span class="avatar-piece">{profile.avatar_piece || '♟'}</span>
            {/if}
          </div>
          <div class="id-info">
            <h1 class="id-name">{profile.username}</h1>
            <p class="id-since">{profile.member_since ? `Member since ${profile.member_since}` : 'ConvertChess player'}</p>
          </div>
        </div>

        {#if profile.player_rating != null}
          <div class="id-stats-row">
            <div class="id-stat">
              <span class="id-stat-val">{profile.player_rating}</span>
              <span class="id-stat-label">Rating</span>
            </div>
          </div>
        {/if}
      </div>

      <section class="game-stats">
        <h2 class="gs-title">Best runs</h2>
        {#if playedGames.length === 0}
          <p class="gs-intro">No arcade runs posted yet.</p>
        {:else}
          <div class="gs-grid">
            {#each playedGames as g (g.key)}
              {@const best = bestByMode[g.key]}
              <div class="gs-card" style="--accent: {g.accent}">
                <div class="gs-head">
                  <div class="gs-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html g.icon}</svg>
                  </div>
                  <span class="gs-name">{g.name}</span>
                </div>
                <div class="gs-tiles">
                  <div class="gs-tile">
                    <span class="gs-val">{best.score.toLocaleString()}</span>
                    <span class="gs-label">Best score</span>
                  </div>
                  {#if best.accuracy != null}
                    <div class="gs-tile">
                      <span class="gs-val">{best.accuracy}%</span>
                      <span class="gs-label">Accuracy</span>
                    </div>
                  {/if}
                  {#if best.best_combo != null}
                    <div class="gs-tile">
                      <span class="gs-val">{best.best_combo}</span>
                      <span class="gs-label">Best combo</span>
                    </div>
                  {/if}
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </section>
    {/if}
  </main>
</div>

<style>
  .page { min-height: 100vh; background: #0a0a09; font-family: 'Inter', sans-serif; color: #fff; }
  .content { max-width: 900px; margin: 0 auto; padding: 48px 48px 80px; display: flex; flex-direction: column; gap: 32px; }
  .msg { text-align: center; color: #8a8a8a; padding: 80px 0; font-size: 0.95rem; }

  .card { background: #0d0d0c; border: 1px solid #1e1e1c; border-radius: 20px; padding: 32px; }
  .identity-card { display: flex; flex-direction: column; gap: 24px; }
  .id-top-row { display: flex; align-items: center; gap: 20px; }
  .id-avatar {
    width: 96px; height: 96px; border-radius: 50%; flex-shrink: 0;
    background: radial-gradient(circle at 40% 35%, #2e2e2a, #111);
    border: 3px solid #44cc44; box-shadow: 0 0 32px rgba(68,204,68,0.25);
    display: flex; align-items: center; justify-content: center; overflow: hidden;
  }
  .avatar-piece { font-size: 54px; line-height: 1; color: #f0f0ec; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.9)); }
  .avatar-photo { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block; }
  .id-name { font-size: 1.8rem; font-weight: 900; margin: 0 0 4px; letter-spacing: -1px; }
  .id-since { font-size: 0.88rem; color: #85827a; margin: 0; }

  .id-stats-row { display: flex; gap: 14px; padding-top: 4px; border-top: 1px solid #1c1c1a; padding-top: 20px; }
  .id-stat { display: flex; flex-direction: column; gap: 2px; }
  .id-stat-val { font-size: 1.5rem; font-weight: 900; color: #44cc44; line-height: 1; }
  .id-stat-label { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #909090; }

  .game-stats { margin-bottom: 24px; }
  .gs-title { font-size: 1.4rem; font-weight: 900; color: #fff; margin: 0 0 16px; letter-spacing: -0.4px; }
  .gs-intro { color: #8f8c85; font-size: 0.86rem; }
  .gs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
  .gs-card {
    display: flex; flex-direction: column; gap: 14px;
    background: linear-gradient(145deg, #171613, #121110);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, #2a2926);
    border-radius: 14px; padding: 18px 18px 16px;
  }
  .gs-head { display: flex; align-items: center; gap: 12px; }
  .gs-icon {
    flex-shrink: 0; width: 40px; height: 40px; border-radius: 11px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  }
  .gs-icon svg { width: 22px; height: 22px; }
  .gs-name { font-size: 1rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; }
  .gs-tiles { display: flex; gap: 10px; flex-wrap: wrap; }
  .gs-tile {
    flex: 1; min-width: 80px; display: flex; flex-direction: column; gap: 2px;
    padding: 10px 12px; border-radius: 10px;
    background: color-mix(in srgb, var(--accent) 6%, #0e0d0c);
    border: 1px solid #211f1c;
  }
  .gs-val { font-size: 1.2rem; font-weight: 900; color: var(--accent); line-height: 1; }
  .gs-label { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #909090; }

  @media (max-width: 640px) {
    .content { padding: 16px 16px 60px; }
    .card { padding: 20px; }
  }
</style>
