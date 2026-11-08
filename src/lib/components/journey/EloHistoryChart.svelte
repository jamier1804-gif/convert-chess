<script lang="ts">
  // Estimated endgame Elo over time: one line with a dot per day played, a
  // ringed dot on rating-test days, and a crosshair tooltip (pointer and
  // arrow keys) that also gives the ± margin. A hidden table carries the
  // same numbers.
  import type { EstimatePoint } from '$lib/journey/estimate';
  import { ratingLabel } from '$lib/journey/rating';

  export let points: EstimatePoint[];
  export let height = 220;
  /** A small, axis-free sparkline for tight spaces. */
  export let compact = false;
  export let label = 'Estimated Elo over time';

  let width = 0;
  let active: number | null = null;

  const PAD = compact ? { top: 6, right: 6, bottom: 6, left: 6 } : { top: 16, right: 16, bottom: 28, left: 44 };
  const dayMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
  const fmtDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  $: innerW = Math.max(0, width - PAD.left - PAD.right);
  $: innerH = Math.max(0, height - PAD.top - PAD.bottom);
  $: t0 = points.length ? dayMs(points[0].date) : 0;
  $: t1 = points.length ? dayMs(points.at(-1)!.date) : 1;
  $: span = Math.max(t1 - t0, 86_400_000);
  // Fit the y-range to the data (snapped to 50s, at least 100 tall) so real
  // movement reads as movement, with a little headroom above and below.
  $: minElo = points.length ? Math.min(...points.map((p) => p.elo)) : 800;
  $: maxElo = points.length ? Math.max(...points.map((p) => p.elo)) : 1000;
  $: lo = Math.floor((minElo - 25) / 50) * 50;
  $: hi = Math.max(Math.ceil((maxElo + 25) / 50) * 50, lo + 100);
  $: x = (date: string) => PAD.left + (points.length < 2 ? innerW / 2 : ((dayMs(date) - t0) / span) * innerW);
  $: y = (elo: number) => PAD.top + innerH - ((elo - lo) / (hi - lo)) * innerH;
  $: line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.elo).toFixed(1)}`).join(' ');
  // A soft fill under the line, down to the axis floor.
  $: area = points.length > 1 ? `${line} L${x(points.at(-1)!.date).toFixed(1)},${(PAD.top + innerH).toFixed(1)} L${x(points[0].date).toFixed(1)},${(PAD.top + innerH).toFixed(1)} Z` : '';
  $: gridSteps = (() => { const out: number[] = []; const step = hi - lo > 600 ? 200 : hi - lo > 300 ? 100 : 50; for (let v = lo; v <= hi; v += step) out.push(v); return out; })();
  // Few enough days to mark each one without clutter.
  $: dotEveryDay = points.length <= 30;
  $: xTicks = points.length <= 1 ? points : [points[0], ...(points.length > 2 ? [points[Math.floor(points.length / 2)]] : []), points.at(-1)!];
  $: shown = active !== null ? points[active] : null;

  function nearest(clientX: number, rect: DOMRect) {
    const px = clientX - rect.left;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(x(p.date) - px) < Math.abs(x(points[best].date) - px)) best = i; });
    return best;
  }
  function onMove(event: PointerEvent) {
    if (!points.length) return;
    active = nearest(event.clientX, (event.currentTarget as HTMLElement).getBoundingClientRect());
  }
  function onKey(event: KeyboardEvent) {
    if (!points.length) return;
    if (event.key === 'ArrowLeft') { active = Math.max(0, (active ?? points.length) - 1); event.preventDefault(); }
    if (event.key === 'ArrowRight') { active = Math.min(points.length - 1, (active ?? -1) + 1); event.preventDefault(); }
    if (event.key === 'Escape') active = null;
  }
</script>

<!-- The arrow keys step through the days like a slider; each step announces that day. -->
<div
  class="chart"
  class:compact
  bind:clientWidth={width}
  style:height={`${height}px`}
  role="slider"
  tabindex={compact ? -1 : 0}
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={Math.max(0, points.length - 1)}
  aria-valuenow={active ?? Math.max(0, points.length - 1)}
  aria-valuetext={points.length ? `${ratingLabel((shown ?? points.at(-1)!).elo)} on ${fmtDay((shown ?? points.at(-1)!).date)}` : 'No history yet'}
  on:pointermove={compact ? undefined : onMove}
  on:pointerleave={() => (active = null)}
  on:keydown={compact ? undefined : onKey}
  on:blur={() => (active = null)}
>
  {#if width > 0 && points.length}
    <svg
      {width}
      {height}
      aria-hidden="true"
    >
      {#if !compact}
        {#each gridSteps as v (v)}
          <line class="grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} />
          <text class="axis" x={PAD.left - 8} y={y(v) + 4} text-anchor="end">{v}</text>
        {/each}
        {#each xTicks as p, i (p.date)}
          <text class="axis" x={x(p.date)} y={height - 8} text-anchor={xTicks.length === 1 ? 'middle' : i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'}>{fmtDay(p.date)}</text>
        {/each}
      {/if}
      {#if area}<path class="area" d={area} />{/if}
      {#if points.length > 1}<path class="line" d={line} />{/if}
      {#each points as p, i (p.date)}
        {#if compact ? i === points.length - 1 : p.tested || dotEveryDay || points.length === 1}
          <circle class="dot" class:test={p.tested} class:day={!p.tested && !compact} cx={x(p.date)} cy={y(p.elo)} r={compact ? 3.5 : p.tested ? 5.5 : 3.5} />
        {/if}
      {/each}
      {#if shown}
        <line class="crosshair" x1={x(shown.date)} x2={x(shown.date)} y1={PAD.top} y2={PAD.top + innerH} />
        <circle class="dot focus" cx={x(shown.date)} cy={y(shown.elo)} r="5" />
      {/if}
    </svg>
    {#if shown}
      <div class="tooltip" style:left={`${Math.min(Math.max(x(shown.date), 70), width - 70)}px`} role="status">
        <strong>{ratingLabel(shown.elo)}</strong>
        <span>±{shown.margin} · {fmtDay(shown.date)}</span>
        {#if shown.tested}<span class="tag">Rating test</span>{/if}
      </div>
    {/if}
  {/if}
</div>
{#if !compact}
  <table class="visually-hidden">
    <caption>{label}</caption>
    <thead><tr><th>Date</th><th>Estimated Elo</th><th>Rating test</th></tr></thead>
    <tbody>{#each points as p (p.date)}<tr><td>{fmtDay(p.date)}</td><td>{ratingLabel(p.elo)} ±{p.margin}</td><td>{p.tested ? 'Yes' : 'No'}</td></tr>{/each}</tbody>
  </table>
{/if}

<style>
  .chart { position: relative; width: 100%; }
  .chart { outline: none; touch-action: pan-y; }
  .chart:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 4px; border-radius: 6px; }
  svg { display: block; overflow: visible; }
  .grid { stroke: #203528; stroke-width: 1; }
  .axis { fill: #6e8e73; font-size: 11px; font-weight: 650; font-variant-numeric: tabular-nums; font-family: 'Nunito Variable', sans-serif; }
  .area { fill: rgba(182, 235, 136, .07); }
  .line { fill: none; stroke: #b6eb88; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .compact .line { stroke-width: 2; }
  .dot { fill: #b6eb88; stroke: #1f3326; stroke-width: 2; }
  .dot.test { fill: #fff; stroke: #b6eb88; }
  .dot.focus { fill: #fff; stroke: #1f3326; }
  .crosshair { stroke: #517557; stroke-width: 1; stroke-dasharray: 3 3; }
  .tooltip { position: absolute; top: 0; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 6px 10px; border: 1px solid #2b4234; border-radius: 10px; background: #243a2c; box-shadow: 0 6px 18px rgba(0, 0, 0, .4); pointer-events: none; white-space: nowrap; }
  .tooltip strong { color: #fff; font-size: .95rem; font-weight: 900; font-variant-numeric: tabular-nums; }
  .tooltip span { color: #9a978f; font-size: .7rem; font-weight: 700; }
  .tooltip .tag { color: #b6eb88; }
  .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
