<script lang="ts">
  export let data: Array<{ tag: string; label: string; count: number }> = [];
  export let totalErrors: number = 0;

  const SIZE = 320;
  const CENTER = SIZE / 2;
  const RADIUS = 110;
  const RINGS = 4;

  // Normalise to the largest share so the dominant weakness reaches the
  // outer ring. With sparse data this still gives a readable shape — the
  // outer ring becomes "your worst pattern", and other axes scale relative
  // to it instead of all collapsing to 0.
  $: maxPct = Math.max(
    0.15,
    ...data.map(d => (totalErrors > 0 ? d.count / totalErrors : 0))
  );

  $: points = data.map((d, i) => {
    const angle = (Math.PI * 2 * i) / data.length - Math.PI / 2;
    const pct = totalErrors > 0 ? d.count / totalErrors : 0;
    const r = (pct / maxPct) * RADIUS;
    return {
      ...d,
      pct,
      x: CENTER + Math.cos(angle) * r,
      y: CENTER + Math.sin(angle) * r,
      labelX: CENTER + Math.cos(angle) * (RADIUS + 28),
      labelY: CENTER + Math.sin(angle) * (RADIUS + 28),
      axisX: CENTER + Math.cos(angle) * RADIUS,
      axisY: CENTER + Math.sin(angle) * RADIUS,
    };
  });

  $: polygon = points.map(p => `${p.x},${p.y}`).join(' ');
  $: topTag = [...data].sort((a, b) => b.count - a.count)[0];
</script>

<div class="radar-wrap">
  <svg viewBox="0 0 {SIZE} {SIZE}" width={SIZE} height={SIZE}>
    {#each Array(RINGS) as _, i}
      <circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS * ((i + 1) / RINGS)}
        fill="none"
        stroke="#2a2a28"
        stroke-width="1"
      />
    {/each}

    {#each points as p}
      <line x1={CENTER} y1={CENTER} x2={p.axisX} y2={p.axisY} stroke="#2a2a28" stroke-width="1" />
    {/each}

    {#if totalErrors > 0}
      <polygon
        points={polygon}
        fill="rgba(251, 146, 60, 0.18)"
        stroke="#fb923c"
        stroke-width="2"
        stroke-linejoin="round"
      />
      {#each points as p}
        <circle cx={p.x} cy={p.y} r="3.5" fill="#fb923c" />
      {/each}
    {/if}

    {#each points as p}
      <text
        x={p.labelX}
        y={p.labelY}
        text-anchor="middle"
        dominant-baseline="middle"
        fill={p.tag === topTag?.tag && p.count > 0 ? '#fff' : '#888'}
        font-size="12"
        font-weight={p.tag === topTag?.tag && p.count > 0 ? '600' : '400'}
      >
        {p.label}
      </text>
      <text
        x={p.labelX}
        y={p.labelY + 14}
        text-anchor="middle"
        dominant-baseline="middle"
        fill="#666"
        font-size="11"
      >
        {totalErrors > 0 ? Math.round(p.pct * 100) : 0}%
      </text>
    {/each}
  </svg>

  {#if totalErrors === 0}
    <p class="empty">No errors tagged yet.</p>
  {/if}
</div>

<style>
  .radar-wrap {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 8px 0 0;
  }
  svg { overflow: visible; }
  .empty {
    position: absolute;
    color: #666;
    font-size: 13px;
  }
</style>
