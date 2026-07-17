<script lang="ts">
  // Tabbed per-time-control view for the diagnosis page. Each tab shows the
  // user's playstyle, top opening, strengths, weaknesses, and a small line
  // chart per metric so they can watch their numbers move over time — the
  // explicit reason this view exists is to give the user a hook to come back
  // and see how they've progressed.

  export let buckets: BucketAgg[] = [];
  export let history: Record<string, SnapshotRow[]> = {};

  interface BucketAgg {
    bucket: 'bullet' | 'blitz' | 'rapid' | 'classical';
    games_count: number;
    blunders_per_game: number;
    mistakes_per_game: number;
    inaccuracies_per_game: number;
    accuracy_avg: number | null;
    win_rate: number | null;
    draw_rate: number | null;
    loss_rate: number | null;
    top_opening: { name: string; games: number; win_rate: number; accuracy_avg: number | null; blunders: number } | null;
    top_weakness_tag: string | null;
    playstyle: { label: string; summary: string };
    avg_think_secs: number | null;
    strengths: string[];
    weaknesses: string[];
    tag_breakdown: Array<{ tag: string; label: string; count: number; per_game: number }>;
    phase_breakdown: Record<string, number>;
  }

  interface SnapshotRow {
    snapshot_at: string;
    games_count: number;
    blunders_per_game: number;
    mistakes_per_game: number;
    accuracy_avg: number | null;
    win_rate: number | null;
    top_opening: string | null;
    top_weakness_tag: string | null;
    playstyle_label: string | null;
  }

  const BUCKET_LABELS: Record<string, string> = {
    bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', classical: 'Classical',
  };
  const BUCKET_SUBLABELS: Record<string, string> = {
    bullet: '<3 min', blitz: '3–8 min', rapid: '8–25 min', classical: '25+ min',
  };

  // Default tab: the most-played bucket.
  $: defaultBucket = buckets.length > 0
    ? [...buckets].sort((a, b) => b.games_count - a.games_count)[0].bucket
    : null;

  let activeBucket: string | null = null;
  $: if (activeBucket === null && defaultBucket) activeBucket = defaultBucket;
  $: active = buckets.find(b => b.bucket === activeBucket) ?? null;
  $: activeHistory = activeBucket ? (history[activeBucket] ?? []) : [];

  function fmtPct(v: number | null | undefined, digits = 0): string {
    if (v === null || v === undefined) return '—';
    return `${(v * 100).toFixed(digits)}%`;
  }
  function fmtNum(v: number | null | undefined, digits = 2): string {
    if (v === null || v === undefined) return '—';
    return v.toFixed(digits);
  }

  // Build an SVG polyline path from a series of points. We normalise into
  // a 0..1 box, with y inverted, so the latest value sits on the right.
  // direction: 'down-good' (lower = better, e.g. blunders) or 'up-good'
  // (higher = better, e.g. accuracy) — controls the trend colour.
  function sparkPath(values: Array<number | null>, w = 220, h = 40): { d: string; lastY: number; first: number | null; last: number | null } {
    const clean = values.map(v => (typeof v === 'number' && isFinite(v) ? v : null));
    const nums = clean.filter((v): v is number => v !== null);
    if (nums.length === 0) return { d: '', lastY: h / 2, first: null, last: null };
    if (nums.length === 1) {
      const y = h / 2;
      return { d: `M 0 ${y} L ${w} ${y}`, lastY: y, first: nums[0], last: nums[0] };
    }
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = Math.max(0.0001, max - min);
    const pts: string[] = [];
    let lastY = h / 2;
    clean.forEach((v, i) => {
      if (v === null) return;
      const x = (i / (clean.length - 1)) * w;
      const y = h - ((v - min) / span) * (h - 4) - 2;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
      lastY = y;
    });
    return { d: pts.join(' '), lastY, first: nums[0], last: nums[nums.length - 1] };
  }

  function trendColor(first: number | null, last: number | null, lowerIsBetter: boolean): string {
    if (first === null || last === null) return '#666';
    const delta = last - first;
    if (Math.abs(delta) < 0.0001) return '#888';
    const improving = lowerIsBetter ? delta < 0 : delta > 0;
    return improving ? '#4ade80' : '#f87171';
  }

  function deltaLabel(first: number | null, last: number | null, digits = 2, asPct = false): string {
    if (first === null || last === null) return '';
    const d = last - first;
    if (Math.abs(d) < (asPct ? 0.001 : 0.01)) return '±0';
    const sign = d > 0 ? '+' : '−';
    const abs = Math.abs(d);
    return asPct ? `${sign}${(abs * 100).toFixed(digits)}pp` : `${sign}${abs.toFixed(digits)}`;
  }
</script>

{#if buckets.length > 0}
  <div class="tc-panel">
    <!-- Tab bar: one tab per bucket the user has games in. -->
    <div class="tc-tabs" role="tablist">
      {#each buckets as b}
        <button
          type="button"
          role="tab"
          class="tc-tab"
          class:active={activeBucket === b.bucket}
          aria-selected={activeBucket === b.bucket}
          on:click={() => activeBucket = b.bucket}
        >
          <span class="tc-tab-name">{BUCKET_LABELS[b.bucket]}</span>
          <span class="tc-tab-meta">{b.games_count} {b.games_count === 1 ? 'game' : 'games'} · {BUCKET_SUBLABELS[b.bucket]}</span>
        </button>
      {/each}
    </div>

    {#if active}
      <div class="tc-content">
        <!-- Headline strip: 3 hard numbers + the playstyle label badge. -->
        <div class="tc-hero">
          <div class="tc-hero-stats">
            <div class="tc-stat">
              <div class="tc-stat-val">{fmtNum(active.blunders_per_game, 2)}</div>
              <div class="tc-stat-lbl">Blunders / game</div>
            </div>
            <div class="tc-stat">
              <div class="tc-stat-val">{active.accuracy_avg !== null ? `${active.accuracy_avg.toFixed(0)}%` : '—'}</div>
              <div class="tc-stat-lbl">Accuracy</div>
            </div>
            <div class="tc-stat">
              <div class="tc-stat-val">{fmtPct(active.win_rate, 0)}</div>
              <div class="tc-stat-lbl">Win rate</div>
            </div>
          </div>
          <div class="tc-playstyle-badge">
            <div class="tc-playstyle-label">Playstyle</div>
            <div class="tc-playstyle-name">{active.playstyle.label}</div>
          </div>
        </div>

        <p class="tc-playstyle-summary">{active.playstyle.summary}</p>

        <!-- Top opening -->
        {#if active.top_opening}
          <div class="tc-section">
            <div class="tc-section-label">Most-played opening</div>
            <div class="tc-opening">
              <div class="tc-opening-name">{active.top_opening.name}</div>
              <div class="tc-opening-stats">
                <span>{active.top_opening.games} games</span>
                <span>·</span>
                <span>{Math.round(100 * active.top_opening.win_rate)}% win rate</span>
                {#if active.top_opening.accuracy_avg !== null}
                  <span>·</span>
                  <span>{active.top_opening.accuracy_avg.toFixed(0)}% accuracy</span>
                {/if}
              </div>
            </div>
          </div>
        {/if}

        <!-- Strengths / Weaknesses two-column -->
        <div class="tc-sw-grid">
          <div class="tc-section tc-strengths">
            <div class="tc-section-label">Strengths</div>
            {#if active.strengths.length > 0}
              <ul>{#each active.strengths as s}<li>{s}</li>{/each}</ul>
            {:else}
              <p class="tc-empty">Nothing stands out yet — need more games in this time control to surface clear strengths.</p>
            {/if}
          </div>
          <div class="tc-section tc-weaknesses">
            <div class="tc-section-label">Weaknesses</div>
            {#if active.weaknesses.length > 0}
              <ul>{#each active.weaknesses as s}<li>{s}</li>{/each}</ul>
            {:else}
              <p class="tc-empty">No dominant weakness has emerged.</p>
            {/if}
          </div>
        </div>

        <!-- Progress over time. Hidden when there's no history yet (first run). -->
        {#if activeHistory.length >= 2}
          <div class="tc-section tc-history">
            <div class="tc-section-label">Progress over time ({activeHistory.length} snapshots)</div>
            <div class="tc-charts">
              {#each [
                { key: 'blunders_per_game',  label: 'Blunders / game',  lower: true,  asPct: false, digits: 2 },
                { key: 'mistakes_per_game',  label: 'Mistakes / game',  lower: true,  asPct: false, digits: 2 },
                { key: 'accuracy_avg',       label: 'Accuracy',         lower: false, asPct: false, digits: 1, isPct: true },
                { key: 'win_rate',           label: 'Win rate',         lower: false, asPct: true,  digits: 1 },
              ] as metric}
                {@const series = activeHistory.map(s => (s as any)[metric.key] as number | null)}
                {@const path = sparkPath(series)}
                {@const stroke = trendColor(path.first, path.last, metric.lower)}
                <div class="tc-chart">
                  <div class="tc-chart-head">
                    <span class="tc-chart-label">{metric.label}</span>
                    <span class="tc-chart-delta" style="color: {stroke}">{deltaLabel(path.first, path.last, metric.digits, metric.asPct)}</span>
                  </div>
                  <svg viewBox="0 0 220 40" preserveAspectRatio="none" class="tc-chart-svg">
                    {#if path.d}
                      <path d={path.d} stroke={stroke} stroke-width="1.5" fill="none" />
                      <circle cx="220" cy={path.lastY} r="2.5" fill={stroke} />
                    {/if}
                  </svg>
                  <div class="tc-chart-foot">
                    <span>{metric.isPct && path.first !== null ? `${path.first.toFixed(0)}%` : metric.asPct && path.first !== null ? `${(path.first * 100).toFixed(0)}%` : path.first !== null ? path.first.toFixed(metric.digits) : '—'}</span>
                    <span>{metric.isPct && path.last !== null ? `${path.last.toFixed(0)}%` : metric.asPct && path.last !== null ? `${(path.last * 100).toFixed(0)}%` : path.last !== null ? path.last.toFixed(metric.digits) : '—'}</span>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {:else}
          <div class="tc-section tc-history-empty">
            <div class="tc-section-label">Progress over time</div>
            <p class="tc-empty">Come back after your next analysis run — that's when the line charts start telling a story.</p>
          </div>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .tc-panel {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 20px;
    overflow: hidden;
    margin-bottom: 16px;
  }
  .tc-tabs {
    display: flex; gap: 0;
    border-bottom: 1px solid #1e1e1c;
    background: #0a0a09;
    overflow-x: auto;
  }
  .tc-tab {
    flex: 1; min-width: 110px;
    padding: 14px 16px;
    background: transparent;
    border: none; border-right: 1px solid #1e1e1c;
    cursor: pointer;
    color: #888; font-family: inherit;
    text-align: left;
    transition: color 0.15s, background 0.15s;
    display: flex; flex-direction: column; gap: 2px;
  }
  .tc-tab:last-child { border-right: none; }
  .tc-tab:hover { color: #ccc; background: #111; }
  .tc-tab.active {
    color: #fff;
    background: #0d0d0c;
    box-shadow: inset 0 -2px 0 #60a5fa;
  }
  .tc-tab-name { font-weight: 700; font-size: 14px; }
  .tc-tab-meta { font-size: 10.5px; color: #777; letter-spacing: 0.3px; }

  .tc-content { padding: 22px 24px 24px; display: flex; flex-direction: column; gap: 20px; }

  .tc-hero {
    display: flex; align-items: stretch; justify-content: space-between;
    gap: 20px; flex-wrap: wrap;
  }
  .tc-hero-stats { display: flex; gap: 28px; flex-wrap: wrap; }
  .tc-stat { min-width: 90px; }
  .tc-stat-val {
    font-size: 1.8rem; font-weight: 800; color: #fff;
    font-variant-numeric: tabular-nums; line-height: 1;
  }
  .tc-stat-lbl { font-size: 0.7rem; letter-spacing: 0.1em; text-transform: uppercase; color: #888; margin-top: 6px; }
  .tc-playstyle-badge {
    background: rgba(96, 165, 250, 0.08);
    border: 1px solid rgba(96, 165, 250, 0.3);
    border-radius: 12px;
    padding: 10px 14px;
    display: flex; flex-direction: column; justify-content: center;
  }
  .tc-playstyle-label {
    font-size: 0.62rem; letter-spacing: 0.12em; text-transform: uppercase;
    color: #60a5fa; font-weight: 700;
  }
  .tc-playstyle-name { font-size: 1rem; font-weight: 700; color: #fff; margin-top: 4px; }
  .tc-playstyle-summary {
    margin: 0; font-size: 0.9rem; line-height: 1.55; color: #b8b8b8;
  }

  .tc-section { display: flex; flex-direction: column; gap: 8px; }
  .tc-section-label {
    font-size: 0.62rem; letter-spacing: 0.12em; text-transform: uppercase;
    color: #888; font-weight: 700;
  }
  .tc-opening {
    display: flex; flex-direction: column; gap: 4px;
    padding: 10px 14px; background: #121211; border-radius: 10px;
    border: 1px solid #1c1c1a;
  }
  .tc-opening-name { font-size: 0.95rem; font-weight: 600; color: #fff; }
  .tc-opening-stats { display: flex; gap: 6px; font-size: 0.78rem; color: #999; flex-wrap: wrap; }

  .tc-sw-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
  }
  @media (max-width: 700px) { .tc-sw-grid { grid-template-columns: 1fr; } }
  /* No borders, no nested fill — let typography + a single coloured label
     do the separating between strengths and weaknesses. */
  .tc-strengths, .tc-weaknesses {
    padding: 0;
    background: transparent;
    border: none;
  }
  .tc-strengths .tc-section-label { color: #4ade80; }
  .tc-weaknesses .tc-section-label { color: #f87171; }
  .tc-strengths ul, .tc-weaknesses ul {
    margin: 8px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 8px;
    font-size: 0.9rem; line-height: 1.55; color: #9ca3af;
  }
  .tc-empty { font-size: 0.82rem; color: #777; margin: 0; line-height: 1.5; }

  .tc-charts {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px;
  }
  @media (max-width: 700px) { .tc-charts { grid-template-columns: 1fr; } }
  .tc-chart {
    background: #121211; border: 1px solid #1c1c1a; border-radius: 10px;
    padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
  }
  .tc-chart-head { display: flex; justify-content: space-between; align-items: baseline; }
  .tc-chart-label { font-size: 0.78rem; color: #aaa; font-weight: 500; }
  .tc-chart-delta { font-size: 0.78rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  .tc-chart-svg { width: 100%; height: 40px; display: block; }
  .tc-chart-foot {
    display: flex; justify-content: space-between;
    font-size: 0.65rem; color: #666; letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }
  .tc-history-empty .tc-empty { padding: 8px 0; }
</style>
