<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { userId, userName, avatarPiece, customAvatarUrl } from '$lib/stores/progress';
  import { GAMES } from '$lib/data/skills';
  import '$lib/styles/theme.css';

  interface Entry {
    rank: number;
    user_id: string;
    username: string;
    avatar_piece: string;
    score: number;
    accuracy: number | null;
    best_combo: number | null;
  }

  // Every live arcade mode posts scores.
  const LIVE = new Set(['safe-or-blunder', 'countdown', 'mate-rush', 'convert-it', 'hold-the-draw']);

  // Per-mode presentation: unit, subtitle, and which extra columns are
  // actually meaningful. Every mode submits a score; accuracy and combo are
  // optional per-mode fields (see the submitScore calls in each mode's
  // +page.svelte) — showing a column that's always null for a mode (e.g.
  // Accuracy on Mate Rush/Convert It, which never send it) just reads as
  // broken, and omitting one that IS sent (Safe or Blunder's combo,
  // Endgame Puzzle Rush's streak) hides a real, earned stat.
  const META: Record<string, { unit: string; sub: string; showAccuracy: boolean; comboLabel: string | null }> = {
    'safe-or-blunder': { unit: 'pts', sub: 'Highest Safe or Blunder runs', showAccuracy: true, comboLabel: 'Best combo' },
    'countdown': { unit: 'solved', sub: 'Most puzzles cleared before the clock', showAccuracy: true, comboLabel: 'Best streak' },
    'mate-rush': { unit: 'pts', sub: 'Fastest checkmates', showAccuracy: false, comboLabel: null },
    'convert-it': { unit: 'pts', sub: 'Cleanest conversions', showAccuracy: false, comboLabel: null },
    'hold-the-draw': { unit: 'pts', sub: 'Best held draws', showAccuracy: true, comboLabel: null },
  };

  // Drive the selector off the shared GAMES taxonomy.
  const MODES = GAMES.map((g) => ({
    key: g.key,
    name: g.name,
    route: g.route,
    accent: g.accent,
    icon: g.icon,
    live: LIVE.has(g.key),
    unit: META[g.key]?.unit ?? 'pts',
    sub: META[g.key]?.sub ?? '',
    showAccuracy: META[g.key]?.showAccuracy ?? true,
    comboLabel: META[g.key]?.comboLabel ?? null,
  }));

  // Scroll-fade hints on the mode selector — it overflows on narrow screens
  // with no native scrollbar (scrollbar-width: none below), so without this
  // there's no visual sign there's more to see off to the right.
  let filterEl: HTMLDivElement;
  let canScrollLeft = false;
  let canScrollRight = false;
  function updateScrollFade() {
    if (!filterEl) return;
    canScrollLeft = filterEl.scrollLeft > 4;
    canScrollRight = filterEl.scrollLeft + filterEl.clientWidth < filterEl.scrollWidth - 4;
  }

  let mode = 'safe-or-blunder';
  // Launching all-time only — a "this week" view looks dead with a small
  // player base. Revisit once there's enough weekly volume for it to be
  // worth splitting out again; the API already supports 'weekly'/'daily'.
  const period = 'alltime';
  let entries: Entry[] = [];
  let userRank: number | null = null;
  let userBest: number | null = null;
  let total = 0;
  let loading = true;
  let error = false;
  let loadSeq = 0;

  $: current = MODES.find((m) => m.key === mode) ?? MODES[0];
  $: currentUserId = $userId;
  $: isMe = (uid: string) => uid === currentUserId;

  async function load() {
    if (!current.live) { loading = false; error = false; entries = []; return; }
    const seq = ++loadSeq;
    loading = true;
    error = false;
    try {
      const params = new URLSearchParams({ mode, period, userId: get(userId) ?? '' });
      const res = await fetch(`/api/arcade/leaderboard?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (seq !== loadSeq) return;
      entries = data.entries ?? [];
      userRank = data.userRank;
      userBest = data.userBest;
      total = data.total ?? 0;
    } catch {
      if (seq === loadSeq) error = true;
    } finally {
      if (seq === loadSeq) loading = false;
    }
  }

  function selectMode(k: string) {
    if (k === mode) return;
    mode = k;
    goto(`/leaderboard?mode=${k}`, { replaceState: true, noScroll: true, keepFocus: true });
    load();
  }
  onMount(() => {
    const q = $page.url.searchParams.get('mode');
    if (q && MODES.some((m) => m.key === q)) mode = q;
    load();
    updateScrollFade();
    window.addEventListener('resize', updateScrollFade);
    return () => window.removeEventListener('resize', updateScrollFade);
  });

  const MEDAL = {
    1: { color: '#fbbf24', bg: 'rgba(251,191,36,0.15)' },
    2: { color: '#94a3b8', bg: 'rgba(148,163,184,0.15)' },
    3: { color: '#cd7c4c', bg: 'rgba(205,124,76,0.15)' },
  } as Record<number, { color: string; bg: string }>;
</script>

<svelte:head>
  <title>Leaderboard — ConvertChess</title>
  <meta name="description" content="See how your best runs stack up against other players across every ConvertChess mode." />
  <meta property="og:title" content="ConvertChess Leaderboard" />
  <meta property="og:description" content="See how your best runs stack up against other players." />
</svelte:head>

<div class="page">
  <Navbar backHref="/" backLabel="Back" centerBrand={true} sticky={true} />

  <main class="content" style="--accent: {current.accent}">

    <!-- Header -->
    <div class="lb-header">
      <div class="lb-title-row">
        <div class="lb-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" width="26" height="26">
            <path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/>
          </svg>
        </div>
        <div>
          <h1 class="lb-title">Leaderboards</h1>
          <p class="lb-sub">{current.sub} · all time</p>
        </div>
      </div>

      <!-- Current user badge -->
      <div class="you-badge">
        <div class="you-avatar">
          {#if $customAvatarUrl}
            <img src={$customAvatarUrl} alt="avatar" class="you-avatar-img" />
          {:else}
            <span class="you-piece">{$avatarPiece}</span>
          {/if}
        </div>
        <div class="you-info">
          <span class="you-name">{$userName}</span>
          {#if !current.live}
            <span class="you-rank unranked">Not tracked yet</span>
          {:else if userRank !== null}
            <span class="you-rank">#{userRank} in {current.name}</span>
          {:else if !loading}
            <span class="you-rank unranked">Not ranked yet</span>
          {/if}
        </div>
      </div>
    </div>

    <!-- Mode selector -->
    <div class="mode-filter-wrap">
      <div class="mode-filter" bind:this={filterEl} on:scroll={updateScrollFade}>
        {#each MODES as m (m.key)}
          <button
            class="mode-btn"
            class:active={mode === m.key}
            class:soon={!m.live}
            style="--m-accent: {m.accent}"
            on:click={() => selectMode(m.key)}
          >
            <svg class="mode-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{@html m.icon}</svg>
            <span class="mode-label">{m.name}</span>
            {#if !m.live}<span class="mode-soon">Soon</span>{/if}
          </button>
        {/each}
      </div>
      <div class="scroll-fade scroll-fade-left" class:visible={canScrollLeft}><span class="scroll-arrow">‹</span></div>
      <div class="scroll-fade scroll-fade-right" class:visible={canScrollRight}><span class="scroll-arrow">›</span></div>
    </div>

    <!-- Board -->
    <div class="lb-card card">

      {#if !current.live}
        <div class="state-wrap">
          <div class="soon-badge" style="color: {current.accent}; border-color: color-mix(in srgb, {current.accent} 40%, transparent); background: color-mix(in srgb, {current.accent} 8%, transparent);">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="34" height="34" stroke-linecap="round" stroke-linejoin="round">{@html current.icon}</svg>
          </div>
          <div class="empty-title">{current.name} leaderboard is coming soon</div>
          <div class="empty-sub">Scores for this mode aren't tracked yet — it'll light up here once it's wired.</div>
          <a href={current.route} class="empty-cta">Play {current.name}</a>
        </div>

      {:else if loading}
        <div class="state-wrap">
          <div class="spinner"></div>
          <span class="state-text">Loading scores…</span>
        </div>

      {:else if error}
        <div class="state-wrap">
          <div class="state-icon">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <path d="M20 6L36 34H4L20 6Z" fill="rgba(251,191,36,0.08)" stroke="#fbbf24" stroke-width="1.5" stroke-linejoin="round"/>
              <rect x="19" y="17" width="2.5" height="10" rx="1.25" fill="#fbbf24"/>
              <circle cx="20.25" cy="30" r="1.75" fill="#fbbf24"/>
            </svg>
          </div>
          <span class="state-text">Couldn't load the leaderboard.</span>
          <button class="retry-btn" on:click={load}>Try again</button>
        </div>

      {:else if entries.length === 0}
        <div class="state-wrap">
          <div class="soon-badge" style="color: {current.accent}; border-color: color-mix(in srgb, {current.accent} 40%, transparent); background: color-mix(in srgb, {current.accent} 8%, transparent);">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="34" height="34" stroke-linecap="round" stroke-linejoin="round">{@html current.icon}</svg>
          </div>
          <div class="empty-title">No scores yet</div>
          <div class="empty-sub">Be the first — play {current.name} to claim the top spot.</div>
          <a href={current.route} class="empty-cta">Play {current.name}</a>
        </div>

      {:else}

        <!-- Top-3 podium -->
        {#if entries.length >= 3}
          <div class="podium">
            <svelte:element this={isMe(entries[1].user_id) ? 'div' : 'a'} href={isMe(entries[1].user_id) ? undefined : `/profile/${entries[1].user_id}`} class="pod-entry pod-2" class:pod-link={!isMe(entries[1].user_id)}>
              <div class="pod-avatar">
                {#if isMe(entries[1].user_id) && $customAvatarUrl}
                  <img src={$customAvatarUrl} alt="" class="pod-avatar-img" />
                {:else}
                  <span class="pod-piece">{entries[1].avatar_piece || '♟'}</span>
                {/if}
              </div>
              <div class="pod-medal">
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                  <circle cx="15" cy="15" r="13" fill="{MEDAL[2].bg}" stroke="{MEDAL[2].color}" stroke-width="1.75"/>
                  <text x="15" y="20" text-anchor="middle" fill="{MEDAL[2].color}" font-size="13" font-weight="900" font-family="Inter,sans-serif">2</text>
                </svg>
              </div>
              <div class="pod-name" class:pod-you={isMe(entries[1].user_id)}>{entries[1].username}{isMe(entries[1].user_id) ? ' (you)' : ''}</div>
              <div class="pod-score" style="color:#94a3b8">{entries[1].score}</div>
              <div class="pod-label">{current.unit}</div>
            </svelte:element>

            <svelte:element this={isMe(entries[0].user_id) ? 'div' : 'a'} href={isMe(entries[0].user_id) ? undefined : `/profile/${entries[0].user_id}`} class="pod-entry pod-1" class:pod-link={!isMe(entries[0].user_id)}>
              <div class="pod-crown">
                <svg width="34" height="26" viewBox="0 0 34 26" fill="none">
                  <path d="M4 22L8 9L17 16L26 9L30 22H4Z" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.75" stroke-linejoin="round"/>
                  <circle cx="17" cy="16" r="2.5" fill="#fbbf24"/><circle cx="8" cy="9" r="2.5" fill="#fbbf24"/><circle cx="26" cy="9" r="2.5" fill="#fbbf24"/>
                  <rect x="4" y="22" width="26" height="3" rx="1.5" fill="#fbbf24"/>
                </svg>
              </div>
              <div class="pod-avatar pod-avatar-1">
                {#if isMe(entries[0].user_id) && $customAvatarUrl}
                  <img src={$customAvatarUrl} alt="" class="pod-avatar-img" />
                {:else}
                  <span class="pod-piece">{entries[0].avatar_piece || '♟'}</span>
                {/if}
              </div>
              <div class="pod-medal">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                  <circle cx="17" cy="17" r="15" fill="{MEDAL[1].bg}" stroke="{MEDAL[1].color}" stroke-width="2"/>
                  <text x="17" y="23" text-anchor="middle" fill="{MEDAL[1].color}" font-size="15" font-weight="900" font-family="Inter,sans-serif">1</text>
                </svg>
              </div>
              <div class="pod-name" class:pod-you={isMe(entries[0].user_id)}>{entries[0].username}{isMe(entries[0].user_id) ? ' (you)' : ''}</div>
              <div class="pod-score" style="color:#fbbf24">{entries[0].score}</div>
              <div class="pod-label">{current.unit}</div>
            </svelte:element>

            <svelte:element this={isMe(entries[2].user_id) ? 'div' : 'a'} href={isMe(entries[2].user_id) ? undefined : `/profile/${entries[2].user_id}`} class="pod-entry pod-3" class:pod-link={!isMe(entries[2].user_id)}>
              <div class="pod-avatar">
                {#if isMe(entries[2].user_id) && $customAvatarUrl}
                  <img src={$customAvatarUrl} alt="" class="pod-avatar-img" />
                {:else}
                  <span class="pod-piece">{entries[2].avatar_piece || '♟'}</span>
                {/if}
              </div>
              <div class="pod-medal">
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                  <circle cx="15" cy="15" r="13" fill="{MEDAL[3].bg}" stroke="{MEDAL[3].color}" stroke-width="1.75"/>
                  <text x="15" y="20" text-anchor="middle" fill="{MEDAL[3].color}" font-size="13" font-weight="900" font-family="Inter,sans-serif">3</text>
                </svg>
              </div>
              <div class="pod-name" class:pod-you={isMe(entries[2].user_id)}>{entries[2].username}{isMe(entries[2].user_id) ? ' (you)' : ''}</div>
              <div class="pod-score" style="color:#cd7c4c">{entries[2].score}</div>
              <div class="pod-label">{current.unit}</div>
            </svelte:element>
          </div>
          <div class="divider"></div>
        {/if}

        <!-- Full table -->
        <table class="lb-table">
          <thead>
            <tr>
              <th class="col-rank">#</th>
              <th class="col-player">Player</th>
              <th class="col-score">Score</th>
              {#if current.showAccuracy}<th class="col-accuracy">Accuracy</th>{/if}
              {#if current.comboLabel}<th class="col-combo">{current.comboLabel}</th>{/if}
            </tr>
          </thead>
          <tbody>
            {#each entries as e (e.user_id)}
              {@const me = isMe(e.user_id)}
              {@const m = MEDAL[e.rank]}
              <tr
                class="lb-row"
                class:me-row={me}
                class:lb-row-link={!me}
                tabindex={me ? -1 : 0}
                role={me ? undefined : 'link'}
                on:click={() => { if (!me) goto(`/profile/${e.user_id}`); }}
                on:keydown={(ev) => { if (!me && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); goto(`/profile/${e.user_id}`); } }}
              >
                <td class="col-rank">
                  {#if m}
                    <svg class="table-medal" width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10.5" fill="{m.bg}" stroke="{m.color}" stroke-width="1.5"/>
                      <text x="12" y="16.5" text-anchor="middle" fill="{m.color}" font-size="10" font-weight="900" font-family="Inter,sans-serif">{e.rank}</text>
                    </svg>
                  {:else}
                    <span class="rank-num">#{e.rank}</span>
                  {/if}
                </td>
                <td class="col-player">
                  <div class="player-cell">
                    <div class="row-avatar" class:row-avatar-me={me}>
                      {#if me && $customAvatarUrl}
                        <img src={$customAvatarUrl} alt="" class="row-avatar-img" />
                      {:else}
                        <span class="row-piece">{e.avatar_piece || '♟'}</span>
                      {/if}
                    </div>
                    <span class="player-name" class:me-name={me}>{e.username}</span>
                    {#if me}<span class="you-tag">you</span>{/if}
                  </div>
                </td>
                <td class="col-score">
                  <span class="score-val" class:gold={e.rank === 1} class:silver={e.rank === 2} class:bronze={e.rank === 3}>{e.score}</span>
                </td>
                {#if current.showAccuracy}
                  <td class="col-accuracy">
                    {#if e.accuracy != null}
                      <span class="stat-val" class:acc-high={e.accuracy >= 80} class:acc-mid={e.accuracy >= 60 && e.accuracy < 80} class:acc-low={e.accuracy < 60}>{e.accuracy}%</span>
                    {:else}
                      <span class="stat-empty">—</span>
                    {/if}
                  </td>
                {/if}
                {#if current.comboLabel}
                  <td class="col-combo">
                    {#if e.best_combo != null}
                      <span class="stat-val">{e.best_combo}</span>
                    {:else}
                      <span class="stat-empty">—</span>
                    {/if}
                  </td>
                {/if}
              </tr>
            {/each}
          </tbody>
        </table>

        <div class="lb-footer">
          <span class="lb-total">{total} player{total !== 1 ? 's' : ''} ranked</span>
          {#if userRank !== null && userRank > 50}
            <span class="your-rank-note">Your rank: <strong>#{userRank}</strong> · Best: <strong>{userBest} {current.unit}</strong></span>
          {/if}
        </div>

      {/if}
    </div>

  </main>
  <Footer />
</div>

<style>
  .page { min-height: 100vh; background: #0a0a09; font-family: 'Inter', sans-serif; color: #fff; }
  .content { max-width: 860px; margin: 0 auto; padding: 48px 48px 80px; display: flex; flex-direction: column; gap: 20px; }
  .card { background: #0d0d0c; border: 1px solid #1e1e1c; border-radius: 20px; padding: 32px; }

  /* ── HEADER ── */
  .lb-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
  .lb-title-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .lb-icon { width: 52px; height: 52px; background: rgba(251,191,36,0.08); border: 1px solid rgba(251,191,36,0.2); border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .lb-title { font-size: 1.9rem; font-weight: 900; letter-spacing: -1px; margin: 0 0 4px; }
  .lb-sub { font-size: 0.8rem; color: #555; margin: 0; }

  .you-badge { display: flex; align-items: center; gap: 12px; background: #111110; border: 1px solid #1e1e1c; border-radius: 14px; padding: 10px 16px; }
  .you-avatar { width: 52px; height: 52px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #2e2e2a, #111); border: 2px solid var(--accent); box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 25%, transparent); display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; }
  .you-avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
  .you-piece { font-size: 28px; line-height: 1; color: #f0f0ec; }
  .you-info { display: flex; flex-direction: column; gap: 2px; }
  .you-name { font-size: 0.88rem; font-weight: 800; color: #fff; }
  .you-rank { font-size: 0.68rem; font-weight: 700; color: var(--accent); }
  .you-rank.unranked { color: #444; }

  /* ── MODE SELECTOR ── */
  .mode-filter-wrap { position: relative; }
  .mode-filter { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
  .mode-filter::-webkit-scrollbar { display: none; }
  .scroll-fade {
    position: absolute; top: 0; bottom: 4px; width: 40px;
    display: flex; align-items: center;
    pointer-events: none; opacity: 0; transition: opacity 0.15s;
  }
  .scroll-fade.visible { opacity: 1; }
  .scroll-fade-left { left: 0; justify-content: flex-start; background: linear-gradient(to right, #0a0a09 40%, transparent); }
  .scroll-fade-right { right: 0; justify-content: flex-end; background: linear-gradient(to left, #0a0a09 40%, transparent); }
  .scroll-arrow {
    display: flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; border-radius: 50%;
    background: #232220; border: 1px solid #38352f;
    color: #bbb; font-size: 0.9rem; font-weight: 900; line-height: 1;
  }
  .mode-btn {
    display: flex; align-items: center; gap: 7px; flex-shrink: 0;
    background: #111110; border: 1px solid #1e1e1c; border-radius: 11px;
    color: #666; font-size: 0.8rem; font-weight: 700; padding: 9px 14px;
    cursor: pointer; transition: all 0.15s; font-family: inherit; white-space: nowrap;
  }
  .mode-btn:hover { border-color: #333; color: #999; }
  .mode-btn.active { border-color: var(--m-accent); color: var(--m-accent); background: color-mix(in srgb, var(--m-accent) 8%, transparent); }
  .mode-btn.soon { opacity: 0.55; }
  .mode-btn.soon.active { opacity: 1; }
  .mode-icon { width: 17px; height: 17px; flex-shrink: 0; }
  .mode-label { line-height: 1; }
  .mode-soon { font-size: 0.56rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #6a6a6a; border: 1px solid #2a2a28; border-radius: 5px; padding: 1px 5px; }

  /* ── STATES ── */
  .state-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 56px 32px; text-align: center; }
  .state-icon { line-height: 1; }
  .state-text { font-size: 0.9rem; color: #555; }
  .empty-title { font-size: 1.05rem; font-weight: 800; color: #888; }
  .empty-sub { font-size: 0.82rem; color: #555; max-width: 360px; }
  .soon-badge { width: 68px; height: 68px; border-radius: 18px; border: 1px solid; display: flex; align-items: center; justify-content: center; }
  .empty-cta, .retry-btn {
    display: inline-block; margin-top: 4px; background: #1a1917; border: 1px solid #2a2a28; color: #ccc;
    font-size: 0.82rem; font-weight: 800; padding: 10px 22px; border-radius: 10px; text-decoration: none; cursor: pointer; transition: all 0.15s; font-family: inherit;
  }
  .empty-cta:hover, .retry-btn:hover { border-color: var(--accent); color: var(--accent); }
  .spinner { width: 32px; height: 32px; border: 3px solid #1e1e1c; border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── PODIUM ── */
  .podium { display: flex; align-items: flex-end; justify-content: center; gap: 12px; padding: 8px 0 32px; }
  .pod-entry { display: flex; flex-direction: column; align-items: center; gap: 4px; background: #111110; border: 1px solid #1e1e1c; border-radius: 16px; padding: 16px 20px; min-width: 150px; text-align: center; position: relative; text-decoration: none; }
  .pod-link { cursor: pointer; transition: transform 0.15s, border-color 0.15s; }
  .pod-link:hover { transform: translateY(-2px); border-color: #3a3a36; }
  .pod-link:hover .pod-name { color: #ddd; }
  .pod-1 { border-color: rgba(251,191,36,0.3); background: rgba(251,191,36,0.04); padding-top: 20px; }
  .pod-2 { border-color: rgba(148,163,184,0.2); }
  .pod-3 { border-color: rgba(205,124,76,0.2); }
  .pod-crown { position: absolute; top: -22px; filter: drop-shadow(0 0 8px rgba(251,191,36,0.6)); }
  .pod-avatar { width: 60px; height: 60px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #2a2a28, #111); border: 2px solid #2a2a28; display: flex; align-items: center; justify-content: center; margin-bottom: 2px; overflow: hidden; }
  .pod-avatar-1 { width: 72px; height: 72px; border-color: rgba(251,191,36,0.5); box-shadow: 0 0 16px rgba(251,191,36,0.2); }
  .pod-piece { font-size: 1.9rem; line-height: 1; }
  .pod-avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
  .pod-medal { line-height: 1; filter: drop-shadow(0 0 5px currentColor); }
  .pod-name { font-size: 0.8rem; font-weight: 800; color: #aaa; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pod-name.pod-you { color: var(--accent); }
  .pod-score { font-size: 2rem; font-weight: 900; letter-spacing: -1px; line-height: 1; margin-top: 4px; }
  .pod-label { font-size: 0.6rem; font-weight: 700; color: #444; text-transform: uppercase; letter-spacing: 1px; }
  .divider { height: 1px; background: #1a1917; margin-bottom: 28px; }

  /* ── TABLE ── */
  .lb-table { width: 100%; border-collapse: collapse; }
  .lb-table thead tr { border-bottom: 1px solid #1a1917; }
  .lb-table th { font-size: 0.62rem; font-weight: 800; color: #444; text-transform: uppercase; letter-spacing: 1.5px; padding: 0 12px 14px; text-align: left; }
  .lb-row { border-bottom: 1px solid #0f0f0e; transition: background 0.1s; }
  .lb-row:last-child { border-bottom: none; }
  .lb-row:hover { background: #111110; }
  .lb-row.me-row { background: color-mix(in srgb, var(--accent) 5%, transparent); }
  .lb-row.me-row:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }
  .lb-row-link { cursor: pointer; }
  .lb-row-link:hover .player-name { text-decoration: underline; }
  .lb-row-link:focus-visible { outline: 2px solid #44cc44; outline-offset: -2px; }
  .lb-table td { padding: 9px 12px; vertical-align: middle; }
  .col-rank { width: 52px; }
  .col-score { width: 90px; }
  .col-accuracy { width: 90px; white-space: nowrap; }
  .col-combo { width: 90px; white-space: nowrap; }
  .lb-table th.col-score, .lb-table td.col-score,
  .lb-table th.col-accuracy, .lb-table td.col-accuracy,
  .lb-table th.col-combo, .lb-table td.col-combo { text-align: center; }
  .stat-val { font-size: 0.82rem; font-weight: 700; color: #888; }
  .stat-val.acc-high { color: #44cc44; }
  .stat-val.acc-mid { color: #f97316; }
  .stat-val.acc-low { color: #ef4444; }
  .stat-empty { font-size: 0.82rem; color: #2a2a28; }
  .table-medal { display: block; filter: drop-shadow(0 0 3px currentColor); }
  .rank-num { font-size: 0.75rem; font-weight: 800; color: #444; }

  .player-cell { display: flex; align-items: center; gap: 10px; }
  .row-avatar { width: 42px; height: 42px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #2a2a28, #111); border: 2px solid #222; display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden; }
  .row-avatar-me { border-color: var(--accent); box-shadow: 0 0 8px color-mix(in srgb, var(--accent) 25%, transparent); }
  .row-piece { font-size: 1.4rem; line-height: 1; }
  .row-avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
  .player-name { font-size: 0.88rem; font-weight: 700; color: #ccc; }
  .player-name.me-name { color: var(--accent); }

  .you-tag { display: inline-block; font-size: 0.6rem; font-weight: 800; color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent); border-radius: 6px; padding: 1px 7px; margin-left: 4px; text-transform: uppercase; letter-spacing: 0.5px; vertical-align: middle; }
  .score-val { font-size: 1rem; font-weight: 900; color: var(--accent); }
  .score-val.gold { color: #fbbf24; }
  .score-val.silver { color: #94a3b8; }
  .score-val.bronze { color: #cd7c4c; }

  .lb-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 24px; padding-top: 16px; border-top: 1px solid #1a1917; flex-wrap: wrap; gap: 8px; }
  .lb-total { font-size: 0.72rem; color: #444; font-weight: 600; }
  .your-rank-note { font-size: 0.75rem; color: #666; }
  .your-rank-note strong { color: #aaa; }

  @media (max-width: 640px) {
    .content { width: 100%; min-width: 0; box-sizing: border-box; padding: 20px 16px 60px; gap: 14px; }
    .lb-title { font-size: 1.4rem; }
    .mode-btn { font-size: 0.74rem; padding: 8px 11px; }
    .mode-filter, .lb-card { min-width: 0; }
    .podium { gap: 8px; }
    .pod-entry { min-width: 100px; padding: 14px 12px; }
    .pod-score { font-size: 1.5rem; }
    .pod-name { max-width: 90px; font-size: 0.72rem; }
    .card { padding: 20px 16px; }
    .you-badge { padding: 8px 12px; }
    .row-avatar { width: 36px; height: 36px; }
    .row-piece { font-size: 1.2rem; }
    .you-avatar { width: 44px; height: 44px; }
    .you-piece { font-size: 24px; }
    .pod-avatar { width: 48px; height: 48px; }
    .pod-avatar-1 { width: 58px; height: 58px; }
    .pod-piece { font-size: 1.5rem; }

    /* Desktop column widths add up to more than a phone card. Fix the
       table's layout and give stat columns explicit compact widths so the
       final streak/combo column never gets clipped off-screen. */
    .lb-card { overflow: hidden; }
    .lb-table { table-layout: fixed; }
    .lb-table th { padding: 0 4px 10px; font-size: 0.54rem; letter-spacing: 0.65px; line-height: 1.15; overflow-wrap: anywhere; }
    .lb-table td { padding: 8px 4px; }
    .col-rank { width: 32px; }
    .col-score { width: 52px; }
    .col-accuracy { width: 60px; }
    .col-combo { width: 62px; }
    .player-cell { min-width: 0; gap: 6px; }
    .row-avatar { width: 30px; height: 30px; border-width: 1px; }
    .row-piece { font-size: 1rem; }
    .player-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.76rem; }
    .you-tag { display: none; }
    .score-val { font-size: 0.88rem; }
    .stat-val, .stat-empty { font-size: 0.72rem; }
    .table-medal { width: 21px; height: 21px; }
  }

  @media (max-width: 420px) {
    .content { padding-inline: 12px; }
    .card { padding: 18px 10px; }
    .lb-title-row { gap: 10px; }
    .lb-icon { width: 46px; height: 46px; }
    .you-badge { width: 100%; box-sizing: border-box; }
    .podium { gap: 5px; }
    .pod-entry { min-width: 0; flex: 1 1 0; padding-inline: 7px; }
    .col-rank { width: 29px; }
    .col-score { width: 48px; }
    .col-accuracy { width: 56px; }
    .col-combo { width: 57px; }
  }
</style>
