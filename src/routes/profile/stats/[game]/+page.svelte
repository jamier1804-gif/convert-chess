<script lang="ts">
  import { page } from '$app/stores';
  import { browser } from '$app/environment';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { readGameStats, type GameStatDetail } from '$lib/skill/gameStats';
  import '$lib/styles/theme.css';

  $: gameKey = $page.params.game;
  $: game = GAME_BY_KEY[gameKey as keyof typeof GAME_BY_KEY];

  let detail: GameStatDetail | null = null;
  $: if (browser && game && gameKey) detail = readGameStats(gameKey);

  // ── Trend chart geometry ────────────────────────────────────────────────
  const W = 640, H = 190, PAD = 12;
  // Plot the running personal best rather than raw per-run scores — a single
  // bad run (which can legitimately score 0) would otherwise yank the line
  // down to the baseline and make the trend look like it crashed.
  $: pts = (() => {
    const raw = detail?.history ?? [];
    let best = -Infinity;
    return raw.map((p) => {
      best = Math.max(best, p.v);
      return { t: p.t, v: best };
    });
  })();
  $: isAcc = detail?.metric === 'accuracy';
  $: vals = pts.map((p) => p.v);
  $: lo = pts.length ? (isAcc ? 0 : Math.min(...vals)) : 0;
  $: hiRaw = pts.length ? (isAcc ? 100 : Math.max(...vals)) : 100;
  $: hi = hiRaw === lo ? lo + 1 : hiRaw;
  $: line =
    pts.length >= 2
      ? pts.map((p, i) => {
          const x = PAD + (i / (pts.length - 1)) * (W - 2 * PAD);
          const y = PAD + (1 - (p.v - lo) / (hi - lo)) * (H - 2 * PAD);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ')
      : '';
  $: area = line ? `${PAD},${H - PAD} ${line} ${W - PAD},${H - PAD}` : '';
  $: yTicks = isAcc ? [100, 50, 0] : [Math.round(hiRaw), Math.round((hiRaw + lo) / 2), Math.round(lo)];

  function fmtDate(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  $: xLabels =
    pts.length >= 2
      ? [pts[0], pts[Math.floor((pts.length - 1) / 2)], pts[pts.length - 1]].map((p) => fmtDate(p.t))
      : [];

  const barPct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);
  // Same bars for every breakdown row regardless of whether 81% is great or
  // 32% is bad left every number reading the same — color-code so a weak
  // spot is visible at a glance, not just a shade of gold you have to read.
  const tier = (pct: number) => (pct >= 70 ? 'good' : pct >= 40 ? 'mid' : 'weak');
</script>

<svelte:head>
  <title>{game ? `${game.name} stats` : 'Stats'} — ConvertChess</title>
</svelte:head>

<div class="page" style={game ? `--accent: ${game.accent}` : ''}>
  <Navbar backHref="/profile" backLabel="Profile" centerBrand={true} sticky={true} />

  <main class="content">
    {#if !game}
      <div class="unknown">
        <p>Unknown mode.</p>
        <a href="/profile" class="btn-ghost">Back to profile</a>
      </div>
    {:else}
      <!-- Header -->
      <div class="head">
        <div class="head-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html game.icon}</svg>
        </div>
        <div class="head-text">
          <h1 class="head-name">{game.name}</h1>
          <p class="head-obj">{game.objective}</p>
        </div>
        <a class="head-play" href={game.route}>Play →</a>
      </div>

      {#if detail && detail.played}
        <!-- Trend chart -->
        <section class="card chart-card">
          <div class="chart-head">
            <span class="chart-title">Best {isAcc ? 'accuracy' : 'score'} over time</span>
            {#if pts.length}<span class="chart-latest">{pts[pts.length - 1].v}{isAcc ? '%' : ''}</span>{/if}
          </div>
          {#if line}
            <div class="chart-body">
              <div class="chart-yaxis">{#each yTicks as t}<span>{t}</span>{/each}</div>
              <div class="chart-plot">
                <svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" class="chart-svg" role="img" aria-label="{game.name} trend">
                  <defs>
                    <linearGradient id="dgrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color={game.accent} stop-opacity="0.24" />
                      <stop offset="100%" stop-color={game.accent} stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1={PAD} x2={W} y2={PAD} class="grid" />
                  <line x1="0" y1={H / 2} x2={W} y2={H / 2} class="grid" />
                  <line x1="0" y1={H - PAD} x2={W} y2={H - PAD} class="grid base" />
                  <polygon points={area} fill="url(#dgrad)" />
                  <polyline points={line} fill="none" stroke={game.accent} stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" />
                </svg>
                <div class="chart-xaxis">{#each xLabels as l}<span>{l}</span>{/each}</div>
              </div>
            </div>
          {:else}
            <div class="chart-empty">Play {pts.length === 0 ? 'a couple of runs' : 'one more run'} to see your {isAcc ? 'accuracy' : 'score'} trend.</div>
          {/if}
        </section>

        <!-- Stat tiles -->
        <section class="tiles">
          {#each [...detail.tiles, ...detail.extraTiles] as t}
            <div class="tile">
              <span class="tile-val">{t.value}</span>
              <span class="tile-lbl">{t.label}</span>
            </div>
          {/each}
        </section>

        <!-- Breakdowns -->
        {#each detail.breakdowns as bd}
          <section class="card">
            <span class="bd-title">{bd.title}</span>
            <div class="bd-rows">
              {#each bd.rows as r}
                {@const p = barPct(r.correct, r.total)}
                <div class="bd-row">
                  <span class="bd-label">{r.label}</span>
                  <div class="bd-bar-bg">
                    <div class="bd-bar tier-{tier(p)}" style="width: {p}%"></div>
                  </div>
                  <span class="bd-pct tier-{tier(p)}">{r.total > 0 ? p + '%' : '—'}</span>
                  <span class="bd-frac">{r.correct}/{r.total}</span>
                </div>
              {/each}
            </div>
          </section>
        {/each}
      {:else}
        <div class="empty card">
          <p class="empty-text">You haven't played {game.name} yet.</p>
          <a class="head-play empty-play" href={game.route}>Play now →</a>
        </div>
      {/if}
    {/if}
  </main>
  <Footer />
</div>

<style>
  .page { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; font-family: 'Inter', sans-serif; }
  .content { width: 100%; max-width: 760px; margin: 0 auto; padding: 28px 24px 80px; }

  .head { display: flex; align-items: center; gap: 16px; margin-bottom: 22px; }
  .head-icon {
    flex-shrink: 0; width: 56px; height: 56px; border-radius: 15px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 38%, transparent);
  }
  .head-icon svg { width: 30px; height: 30px; }
  .head-text { flex: 1; min-width: 0; }
  .head-name { font-size: 1.7rem; font-weight: 900; color: #fff; letter-spacing: -0.5px; margin: 0; }
  .head-obj { font-size: 0.9rem; color: #9a9a9a; margin: 2px 0 0; }
  .head-play {
    flex-shrink: 0; font-size: 0.95rem; font-weight: 900; color: #0a0a09; background: var(--accent);
    padding: 11px 22px; border-radius: 11px; text-decoration: none; transition: filter 0.15s, transform 0.15s;
  }
  .head-play:hover { filter: brightness(1.08); transform: translateY(-2px); }

  .card {
    background: linear-gradient(145deg, #161512, #121110);
    border: 1px solid #232220; border-radius: 16px; padding: 20px; margin-bottom: 16px;
  }
  .chart-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 14px; }
  .chart-title { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #8a8a8a; }
  .chart-latest { font-size: 1.1rem; font-weight: 900; color: var(--accent); }
  .chart-body { display: flex; gap: 8px; }
  .chart-yaxis {
    display: flex; flex-direction: column; justify-content: space-between; height: 190px; width: 34px;
    text-align: right; font-size: 0.66rem; font-weight: 700; color: #6a6a6a; padding-right: 2px;
  }
  .chart-plot { flex: 1; min-width: 0; }
  .chart-svg { width: 100%; height: 190px; display: block; }
  .grid { stroke: #2c2a27; stroke-width: 1; }
  .grid.base { stroke: #3a3733; }
  .chart-xaxis { display: flex; justify-content: space-between; margin-top: 6px; font-size: 0.66rem; font-weight: 700; color: #6a6a6a; }
  .chart-empty {
    min-height: 120px; display: flex; align-items: center; justify-content: center; text-align: center;
    color: #6f6f6f; font-size: 0.9rem; border: 1px dashed #2a2926; border-radius: 12px; padding: 20px;
  }

  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .tile {
    display: flex; flex-direction: column; gap: 4px; padding: 16px;
    background: color-mix(in srgb, var(--accent) 7%, #100f0e);
    border: 1px solid color-mix(in srgb, var(--accent) 18%, #1e1d1b); border-radius: 14px;
  }
  .tile-val { font-size: 1.7rem; font-weight: 900; color: var(--accent); line-height: 1; }
  .tile-lbl { font-size: 0.64rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #8a8a8a; }

  .bd-title { display: block; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #8a8a8a; margin-bottom: 14px; }
  .bd-rows { display: flex; flex-direction: column; gap: 12px; }
  .bd-row { display: grid; grid-template-columns: 130px 1fr 42px 54px; align-items: center; gap: 12px; }
  .bd-label { font-size: 0.85rem; color: #cfcfcf; font-weight: 600; }
  .bd-bar-bg { height: 8px; background: #201f1c; border-radius: 5px; overflow: hidden; }
  .bd-bar { height: 100%; border-radius: 5px; transition: width 0.4s; }
  .bd-bar.tier-good { background: #44cc44; }
  .bd-bar.tier-mid { background: #f5c542; }
  .bd-bar.tier-weak { background: #ef4444; }
  .bd-pct { font-size: 0.85rem; font-weight: 900; text-align: right; }
  .bd-pct.tier-good { color: #44cc44; }
  .bd-pct.tier-mid { color: #f5c542; }
  .bd-pct.tier-weak { color: #ef4444; }
  .bd-frac { font-size: 0.72rem; color: #777; text-align: right; font-variant-numeric: tabular-nums; }

  .empty { display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; padding: 40px 20px; }
  .empty-text { color: #9a9a9a; font-size: 0.95rem; margin: 0; }
  .empty-play { color: #0a0a09; }

  .unknown { text-align: center; padding: 60px 20px; color: #888; }
  .btn-ghost { display: inline-block; margin-top: 12px; color: var(--accent, #44cc44); font-weight: 700; text-decoration: none; }

  @media (max-width: 560px) {
    .head { flex-wrap: wrap; }
    .bd-row { grid-template-columns: 84px 1fr 34px 46px; gap: 8px; }
    .bd-label { font-size: 0.78rem; }
    .bd-pct { font-size: 0.78rem; }
    .bd-frac { font-size: 0.66rem; }
  }
</style>
