<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { userId, userName, avatarPiece, customAvatarUrl } from '$lib/stores/progress';
  import { badgeTier } from '$lib/utils/levelTier';
  import { get } from 'svelte/store';
  import '$lib/styles/theme.css';

  interface LeaderboardEntry {
    rank: number;
    user_id: string;
    username: string;
    avatar_piece: string;
    course_id: string;
    time_limit: number;
    score: number;
    accuracy: number | null;
    avg_time_secs: number | null;
    created_at: string;
    level: number;
  }

  const COURSES = [
    { id: 'mixed', label: 'Mixed', icon: '✦' },
    { id: 'king-pawn', label: 'King & Pawn', icon: '♔' },
    { id: 'rook-endgames', label: 'Rook Endgames', icon: '♜' },
    { id: 'queen-vs-pawn', label: 'Queen vs Pawn', icon: '♛' },
    { id: 'bishop-endgames', label: 'Bishop Endgames', icon: '♗' },
  ] as const;

  const COURSE_COLOR: Record<string, string> = {
    'king-pawn': '#44cc44',
    'rook-endgames': '#4a9eff',
    'queen-vs-pawn': '#a855f7',
    'bishop-endgames': '#f59e0b',
    'mixed': '#aaa',
  };

  let courseFilter = 'mixed';
  let entries: LeaderboardEntry[] = [];
  let userRank: number | null = null;
  let userBest: number | null = null;
  let total = 0;
  let loading = true;
  let error = false;

  // Leaderboard is all-time only — there's no weekly cycle. Period is
  // pinned to 'alltime' so the existing /api/leaderboard contract stays
  // intact (it still accepts the param) without needing UI for it.
  async function load(c: string) {
    loading = true;
    error = false;
    try {
      const uid = get(userId);
      const params = new URLSearchParams({ period: 'alltime', userId: uid });
      if (c) params.set('courseId', c);
      const res = await fetch(`/api/leaderboard?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      entries = data.entries;
      userRank = data.userRank;
      userBest = data.userBest;
      total = data.total;
    } catch {
      error = true;
    } finally {
      loading = false;
    }
  }

  function setCourse(c: string) {
    courseFilter = c;
    load(c);
  }

  onMount(() => load('mixed'));

  function courseLabel(id: string) {
    return COURSES.find(c => c.id === id)?.label ?? id;
  }
  function courseIcon(id: string) {
    return COURSES.find(c => c.id === id)?.icon ?? '♟';
  }

  // Medal colors by rank
  const MEDAL = {
    1: { color: '#fbbf24', bg: 'rgba(251,191,36,0.15)' },
    2: { color: '#94a3b8', bg: 'rgba(148,163,184,0.15)' },
    3: { color: '#cd7c4c', bg: 'rgba(205,124,76,0.15)' },
  } as Record<number, { color: string; bg: string }>;

  $: currentUserId = $userId;
  $: isMe = (uid: string) => uid === currentUserId;
</script>

<div class="page">
  <Navbar backHref="/" backLabel="Back" centerBrand={true} sticky={true} />

  <main class="content">

    <!-- Header -->
    <div class="lb-header">
      <div class="lb-title-row">
        <div class="lb-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" width="26" height="26">
            <path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/>
          </svg>
        </div>
        <div>
          <h1 class="lb-title">Leaderboard</h1>
          <p class="lb-sub">Best countdown scores</p>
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
          {#if userRank !== null}
            <span class="you-rank">#{userRank} overall</span>
          {:else if !loading}
            <span class="you-rank unranked">Not ranked yet</span>
          {/if}
        </div>
      </div>
    </div>

    <!-- Course filter -->
    <div class="course-filter">
      {#each COURSES as c}
        <button
          class="course-btn"
          class:active={courseFilter === c.id}
          on:click={() => setCourse(c.id)}
        >
          <span class="course-btn-icon">{c.icon}</span>
          <span class="course-btn-label">{c.label}</span>
        </button>
      {/each}
    </div>

    <!-- Board -->
    <div class="lb-card card">

      {#if loading}
        <div class="state-wrap">
          <div class="spinner"></div>
          <span class="state-text">Loading scores...</span>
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
          <span class="state-text">Couldn't load leaderboard.</span>
          <button class="retry-btn" on:click={() => load(courseFilter)}>Try again</button>
        </div>

      {:else if entries.length === 0}
        <div class="state-wrap">
          <div class="state-icon">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="22" r="14" fill="rgba(68,204,68,0.06)" stroke="#44cc44" stroke-width="1.5"/>
              <line x1="20" y1="14" x2="20" y2="22" stroke="#44cc44" stroke-width="2.5" stroke-linecap="round"/>
              <line x1="20" y1="22" x2="26" y2="27" stroke="#44cc44" stroke-width="2.5" stroke-linecap="round"/>
              <line x1="15" y1="6" x2="25" y2="6" stroke="#44cc44" stroke-width="1.5" stroke-linecap="round"/>
              <line x1="20" y1="6" x2="20" y2="9" stroke="#44cc44" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="empty-title">No scores yet</div>
          <div class="empty-sub">Be the first — play a countdown to get on the board.</div>
          <a href="/" class="empty-cta">Go to Courses</a>
        </div>

      {:else}

        <!-- Top 3 podium (only when 3+ entries) -->
        {#if entries.length >= 3}
          <div class="podium">
            <!-- 2nd place -->
            <div class="pod-entry pod-2">
              <div class="pod-avatar">
                <span class="pod-piece">{entries[1].avatar_piece ?? '♟'}</span>
              </div>
              <div class="pod-medal">
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                  <circle cx="15" cy="15" r="13" fill="{MEDAL[2].bg}" stroke="{MEDAL[2].color}" stroke-width="1.75"/>
                  <text x="15" y="20" text-anchor="middle" fill="{MEDAL[2].color}" font-size="13" font-weight="900" font-family="Inter,sans-serif">2</text>
                </svg>
              </div>
              <div class="pod-name" class:pod-you={isMe(entries[1].user_id)}>{entries[1].username}{isMe(entries[1].user_id) ? ' (you)' : ''}</div>
              <div class="pod-score" style="color:#94a3b8">{entries[1].score}</div>
              <div class="pod-label">puzzles</div>
              {#if !courseFilter}
                <div class="pod-course" style="color:{COURSE_COLOR[entries[1].course_id] ?? '#666'}">
                  {courseIcon(entries[1].course_id)} {courseLabel(entries[1].course_id)}
                </div>
              {/if}
            </div>

            <!-- 1st place -->
            <div class="pod-entry pod-1">
              <div class="pod-crown">
                <svg width="34" height="26" viewBox="0 0 34 26" fill="none">
                  <path d="M4 22L8 9L17 16L26 9L30 22H4Z" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.75" stroke-linejoin="round"/>
                  <circle cx="17" cy="16" r="2.5" fill="#fbbf24"/>
                  <circle cx="8" cy="9" r="2.5" fill="#fbbf24"/>
                  <circle cx="26" cy="9" r="2.5" fill="#fbbf24"/>
                  <rect x="4" y="22" width="26" height="3" rx="1.5" fill="#fbbf24"/>
                </svg>
              </div>
              <div class="pod-avatar pod-avatar-1">
                <span class="pod-piece">{entries[0].avatar_piece ?? '♟'}</span>
              </div>
              <div class="pod-medal">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                  <circle cx="17" cy="17" r="15" fill="{MEDAL[1].bg}" stroke="{MEDAL[1].color}" stroke-width="2"/>
                  <text x="17" y="23" text-anchor="middle" fill="{MEDAL[1].color}" font-size="15" font-weight="900" font-family="Inter,sans-serif">1</text>
                </svg>
              </div>
              <div class="pod-name" class:pod-you={isMe(entries[0].user_id)}>{entries[0].username}{isMe(entries[0].user_id) ? ' (you)' : ''}</div>
              <div class="pod-score" style="color:#fbbf24">{entries[0].score}</div>
              <div class="pod-label">puzzles</div>
              {#if !courseFilter}
                <div class="pod-course" style="color:{COURSE_COLOR[entries[0].course_id] ?? '#666'}">
                  {courseIcon(entries[0].course_id)} {courseLabel(entries[0].course_id)}
                </div>
              {/if}
            </div>

            <!-- 3rd place -->
            <div class="pod-entry pod-3">
              <div class="pod-avatar">
                <span class="pod-piece">{entries[2].avatar_piece ?? '♟'}</span>
              </div>
              <div class="pod-medal">
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                  <circle cx="15" cy="15" r="13" fill="{MEDAL[3].bg}" stroke="{MEDAL[3].color}" stroke-width="1.75"/>
                  <text x="15" y="20" text-anchor="middle" fill="{MEDAL[3].color}" font-size="13" font-weight="900" font-family="Inter,sans-serif">3</text>
                </svg>
              </div>
              <div class="pod-name" class:pod-you={isMe(entries[2].user_id)}>{entries[2].username}{isMe(entries[2].user_id) ? ' (you)' : ''}</div>
              <div class="pod-score" style="color:#cd7c4c">{entries[2].score}</div>
              <div class="pod-label">puzzles</div>
              {#if !courseFilter}
                <div class="pod-course" style="color:{COURSE_COLOR[entries[2].course_id] ?? '#666'}">
                  {courseIcon(entries[2].course_id)} {courseLabel(entries[2].course_id)}
                </div>
              {/if}
            </div>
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
              {#if !courseFilter}<th class="col-course">Course</th>{/if}
              <th class="col-avgtime">Avg Time</th>
              <th class="col-accuracy">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {#each entries as e}
              {@const me = isMe(e.user_id)}
              {@const m = MEDAL[e.rank]}
              <tr class="lb-row" class:me-row={me}>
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
                      <span class="row-piece">{e.avatar_piece ?? '♟'}</span>
                    </div>
                    <span class="player-name" class:me-name={me}>{e.username}</span>
                    <span class="lvl-pill tier-{badgeTier(e.level)}" title="Level {e.level}">{e.level}</span>
                    {#if me}<span class="you-tag">you</span>{/if}
                  </div>
                </td>
                <td class="col-score">
                  <span class="score-val" class:gold={e.rank === 1} class:silver={e.rank === 2} class:bronze={e.rank === 3}>{e.score}</span>
                </td>
                {#if !courseFilter}
                  <td class="col-course">
                    <span class="course-chip" style="color:{COURSE_COLOR[e.course_id] ?? '#666'}">
                      {courseIcon(e.course_id)} {courseLabel(e.course_id)}
                    </span>
                  </td>
                {/if}
                <td class="col-avgtime">
                  {#if e.avg_time_secs != null}
                    <span class="stat-val">{e.avg_time_secs.toFixed(1)}s</span>
                  {:else}
                    <span class="stat-empty">—</span>
                  {/if}
                </td>
                <td class="col-accuracy">
                  {#if e.accuracy != null}
                    <span class="stat-val" class:acc-high={e.accuracy >= 80} class:acc-mid={e.accuracy >= 60 && e.accuracy < 80} class:acc-low={e.accuracy < 60}>{e.accuracy}%</span>
                  {:else}
                    <span class="stat-empty">—</span>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>

        <!-- Footer -->
        <div class="lb-footer">
          <span class="lb-total">{total} player{total !== 1 ? 's' : ''} ranked</span>
          {#if userRank !== null && userRank > 50}
            <span class="your-rank-note">Your rank: <strong>#{userRank}</strong> · Best: <strong>{userBest} puzzles</strong></span>
          {/if}
        </div>

      {/if}
    </div>

  </main>
</div>

<style>
  .page {
    min-height: 100vh;
    background: #0a0a09;
    font-family: 'Inter', sans-serif;
    color: #fff;
  }

  .content {
    max-width: 860px;
    margin: 0 auto;
    padding: 48px 48px 80px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .card {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 20px;
    padding: 32px;
  }

  /* ── HEADER ── */
  .lb-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 16px;
  }

  .lb-title-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .lb-icon {
    width: 52px; height: 52px;
    background: rgba(251,191,36,0.08);
    border: 1px solid rgba(251,191,36,0.2);
    border-radius: 14px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }

  .lb-title { font-size: 1.9rem; font-weight: 900; letter-spacing: -1px; margin: 0 0 4px; }
  .lb-sub { font-size: 0.8rem; color: #444; margin: 0; }

  /* You badge */
  .you-badge {
    display: flex;
    align-items: center;
    gap: 12px;
    background: #111110;
    border: 1px solid #1e1e1c;
    border-radius: 14px;
    padding: 10px 16px;
  }

  .you-avatar {
    width: 52px; height: 52px;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #2e2e2a, #111);
    border: 2px solid #44cc44;
    box-shadow: 0 0 10px rgba(68,204,68,0.25);
    display: flex; align-items: center; justify-content: center;
    overflow: hidden; flex-shrink: 0;
  }

  .you-avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
  .you-piece { font-size: 28px; line-height: 1; color: #f0f0ec; }

  .you-info { display: flex; flex-direction: column; gap: 2px; }
  .you-name { font-size: 0.88rem; font-weight: 800; color: #fff; }
  .you-rank { font-size: 0.68rem; font-weight: 700; color: #44cc44; }
  .you-rank.unranked { color: #444; }

  /* ── COURSE FILTER ── */
  .course-filter {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .course-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    background: #111110;
    border: 1px solid #1e1e1c;
    border-radius: 10px;
    color: #444;
    font-size: 0.78rem;
    font-weight: 700;
    padding: 8px 14px;
    cursor: pointer;
    transition: all 0.15s;
    font-family: inherit;
    white-space: nowrap;
  }

  .course-btn:hover { border-color: #333; color: #888; }
  .course-btn.active {
    border-color: #fbbf24;
    color: #fbbf24;
    background: rgba(251,191,36,0.06);
  }

  .course-btn-icon { font-size: 1rem; line-height: 1; }
  .course-btn-label { line-height: 1; }

  /* ── STATES ── */
  .state-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 64px 32px;
    text-align: center;
  }

  .state-icon { line-height: 1; }
  .state-text { font-size: 0.9rem; color: #444; }
  .empty-title { font-size: 1rem; font-weight: 800; color: #666; }
  .empty-sub { font-size: 0.82rem; color: #333; }

  .empty-cta, .retry-btn {
    display: inline-block;
    background: #1a1917;
    border: 1px solid #2a2a28;
    color: #aaa;
    font-size: 0.82rem;
    font-weight: 700;
    padding: 10px 24px;
    border-radius: 10px;
    text-decoration: none;
    cursor: pointer;
    transition: all 0.15s;
    font-family: inherit;
  }
  .empty-cta:hover, .retry-btn:hover { border-color: #44cc44; color: #44cc44; }

  /* Spinner */
  .spinner {
    width: 32px; height: 32px;
    border: 3px solid #1e1e1c;
    border-top-color: #fbbf24;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── PODIUM ── */
  .podium {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 12px;
    padding: 8px 0 32px;
  }

  .pod-entry {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    background: #111110;
    border: 1px solid #1e1e1c;
    border-radius: 16px;
    padding: 16px 20px;
    min-width: 150px;
    text-align: center;
    position: relative;
  }

  .pod-1 {
    border-color: rgba(251,191,36,0.3);
    background: rgba(251,191,36,0.04);
    padding-top: 20px;
  }

  .pod-2 { border-color: rgba(148,163,184,0.2); }
  .pod-3 { border-color: rgba(205,124,76,0.2); }

  .pod-crown {
    position: absolute;
    top: -22px;
    filter: drop-shadow(0 0 8px rgba(251,191,36,0.6));
  }

  .pod-avatar {
    width: 60px; height: 60px;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #2a2a28, #111);
    border: 2px solid #2a2a28;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 2px;
  }

  .pod-avatar-1 {
    width: 72px; height: 72px;
    border-color: rgba(251,191,36,0.5);
    box-shadow: 0 0 16px rgba(251,191,36,0.2);
  }

  .pod-piece { font-size: 1.9rem; line-height: 1; }

  .pod-medal {
    line-height: 1;
    filter: drop-shadow(0 0 5px currentColor);
  }

  .pod-name {
    font-size: 0.8rem;
    font-weight: 800;
    color: #aaa;
    max-width: 130px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pod-name.pod-you { color: #44cc44; }

  .pod-score {
    font-size: 2rem;
    font-weight: 900;
    letter-spacing: -1px;
    line-height: 1;
    margin-top: 4px;
  }

  .pod-label { font-size: 0.6rem; font-weight: 700; color: #333; text-transform: uppercase; letter-spacing: 1px; }

  .pod-course {
    font-size: 0.72rem;
    font-weight: 700;
    margin-top: 6px;
  }

  .divider { height: 1px; background: #1a1917; margin-bottom: 28px; }

  /* ── TABLE ── */
  .lb-table {
    width: 100%;
    border-collapse: collapse;
  }

  .lb-table thead tr { border-bottom: 1px solid #1a1917; }

  .lb-table th {
    font-size: 0.62rem;
    font-weight: 800;
    color: #333;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    padding: 0 12px 14px;
    text-align: left;
  }

  .lb-row {
    border-bottom: 1px solid #0f0f0e;
    transition: background 0.1s;
  }
  .lb-row:last-child { border-bottom: none; }
  .lb-row:hover { background: #111110; }
  .lb-row.me-row { background: rgba(68,204,68,0.04); }
  .lb-row.me-row:hover { background: rgba(68,204,68,0.07); }

  .lb-table td { padding: 9px 12px; vertical-align: middle; }

  .col-rank { width: 52px; }
  .col-score { width: 90px; }
  .col-avgtime { width: 80px; white-space: nowrap; }
  .col-accuracy { width: 80px; white-space: nowrap; }

  .lb-table th.col-score,
  .lb-table td.col-score,
  .lb-table th.col-avgtime,
  .lb-table td.col-avgtime,
  .lb-table th.col-accuracy,
  .lb-table td.col-accuracy { text-align: center; }

  .stat-val { font-size: 0.82rem; font-weight: 700; color: #888; }
  .stat-val.acc-high { color: #44cc44; }
  .stat-val.acc-mid { color: #f97316; }
  .stat-val.acc-low { color: #ef4444; }
  .stat-empty { font-size: 0.82rem; color: #2a2a28; }

  .table-medal { display: block; filter: drop-shadow(0 0 3px currentColor); }
  .rank-num { font-size: 0.75rem; font-weight: 800; color: #333; }

  /* Player cell with avatar */
  .player-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .row-avatar {
    width: 42px; height: 42px;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #2a2a28, #111);
    border: 2px solid #222;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }

  .row-avatar-me {
    border-color: #44cc44;
    box-shadow: 0 0 8px rgba(68,204,68,0.25);
  }

  .row-piece { font-size: 1.4rem; line-height: 1; }

  .player-name { font-size: 0.88rem; font-weight: 700; color: #ccc; }
  .player-name.me-name { color: #44cc44; }

  /* ── Level pill — compact tiered badge next to username. Colours
        match the profile-page badge tiers so a player's level reads the
        same wherever it appears in the app. ────────────────────────── */
  .lvl-pill {
    display: inline-flex; align-items: center;
    padding: 2px 7px;
    font-size: 0.62rem; font-weight: 900; letter-spacing: 0.3px;
    border-radius: 999px;
    border: 1px solid transparent;
    line-height: 1.2;
    flex-shrink: 0;
    white-space: nowrap;
  }
  /* Bronze (1–10) */
  .lvl-pill.tier-1 {
    background: linear-gradient(135deg, #b97a4f, #6a3d18);
    border-color: #d4915c;
    color: #fff;
  }
  /* Silver (11–25) */
  .lvl-pill.tier-2 {
    background: linear-gradient(135deg, #e8ebef, #8c9298);
    border-color: #f5f7f9;
    color: #0a0a09;
  }
  /* Gold (26–40) */
  .lvl-pill.tier-3 {
    background: linear-gradient(135deg, #fbbf24, #b45309);
    border-color: #fde047;
    color: #0a0a09;
  }
  /* Emerald (41–60) */
  .lvl-pill.tier-4 {
    background: linear-gradient(135deg, #34d399, #065f46);
    border-color: #6ee7b7;
    color: #fff;
  }
  /* Sapphire (61–80) */
  .lvl-pill.tier-5 {
    background: linear-gradient(135deg, #38bdf8, #0369a1);
    border-color: #7dd3fc;
    color: #fff;
  }
  /* Ruby (81–99) */
  .lvl-pill.tier-6 {
    background: linear-gradient(135deg, #f87171, #991b1b);
    border-color: #fca5a5;
    color: #fff;
  }
  /* Champion (100) */
  .lvl-pill.tier-7 {
    background: conic-gradient(from 135deg, #fbbf24, #f87171, #c084fc, #38bdf8, #fbbf24);
    border-color: #fde047;
    color: #fff;
    text-shadow: 0 0 4px rgba(0,0,0,0.5);
  }

  .you-tag {
    display: inline-block;
    font-size: 0.6rem;
    font-weight: 800;
    color: #44cc44;
    background: rgba(68,204,68,0.1);
    border: 1px solid rgba(68,204,68,0.2);
    border-radius: 6px;
    padding: 1px 7px;
    margin-left: 4px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    vertical-align: middle;
  }

  .score-val {
    font-size: 1rem;
    font-weight: 900;
    color: #44cc44;
  }
  .score-val.gold { color: #fbbf24; }
  .score-val.silver { color: #94a3b8; }
  .score-val.bronze { color: #cd7c4c; }
  .course-chip { font-size: 0.78rem; font-weight: 700; }

  /* ── FOOTER ── */
  .lb-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid #1a1917;
    flex-wrap: wrap;
    gap: 8px;
  }

  .lb-total { font-size: 0.72rem; color: #333; font-weight: 600; }
  .your-rank-note { font-size: 0.75rem; color: #555; }
  .your-rank-note strong { color: #aaa; }

  /* ── RESPONSIVE ── */
  @media (max-width: 640px) {
    .content { padding: 20px 16px 60px; gap: 14px; }
    .lb-title { font-size: 1.4rem; }
    .course-filter { gap: 6px; }
    .course-btn { font-size: 0.72rem; padding: 7px 10px; }
    .course-btn-label { display: none; }
    .course-btn-icon { font-size: 1.1rem; }
    .podium { gap: 8px; }
    .pod-entry { min-width: 100px; padding: 14px 12px; }
    .pod-score { font-size: 1.5rem; }
    .pod-name { max-width: 90px; font-size: 0.72rem; }
    .col-course, .col-avgtime { display: none; }
    .card { padding: 20px 16px; }
    .you-badge { padding: 8px 12px; }
    .row-avatar { width: 36px; height: 36px; }
    .row-piece { font-size: 1.2rem; }
    .you-avatar { width: 44px; height: 44px; }
    .you-piece { font-size: 24px; }
    .pod-avatar { width: 48px; height: 48px; }
    .pod-avatar-1 { width: 58px; height: 58px; }
    .pod-piece { font-size: 1.5rem; }
  }
</style>
