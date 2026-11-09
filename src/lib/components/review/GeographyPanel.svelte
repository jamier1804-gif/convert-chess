<script lang="ts">
  import map from '$lib/review/worldMap.json';
  import Flag from './Flag.svelte';
  import { countryName } from '$lib/review/country';
  import { shadeFor, type CountryRow, type Geography } from '$lib/review/geography';

  let { geography, busy = false, failed = false, platform }: {
    geography: Geography;
    /** Opponents are still being looked up. */
    busy?: boolean;
    failed?: boolean;
    platform: 'lichess' | 'chesscom';
  } = $props();

  const paths = (map as { paths: Record<string, string> }).paths;
  const codes = Object.keys(paths);
  const { width, height } = map as { width: number; height: number };

  let view = $state<'map' | 'list'>('map');
  /** The country under the pointer. Only changes when the pointer crosses into another one. */
  let hoveredCode = $state<string | null>(null);

  const byCode = $derived(new Map(geography.rows.map((r) => [r.code, r])));
  // Looked up live, so the card keeps up as games finish being graded behind it.
  const hovered = $derived<CountryRow | null>(hoveredCode ? byCode.get(hoveredCode) ?? null : null);
  const most = $derived(geography.rows[0]?.games ?? 0);
  const shade = (code: string) => shadeFor(byCode.get(code)?.games ?? 0, most);
  // Countries with games last, so their outline is never covered by a neighbour.
  const drawOrder = $derived([...codes].sort((a, b) => shade(a) - shade(b)));
  const offMap = $derived(geography.rows.filter((r) => !paths[r.code]));

  // Moving the pointer must not touch Svelte state or read layout: that made
  // the map stutter, worst in Safari. So the tip is moved by writing a
  // transform straight to its element, at most once a frame, and the size of
  // the stage and tip are measured once as the pointer arrives, not on every move.
  // Raw state: bound once when the elements appear, never re-read reactively while moving.
  let stage = $state.raw<HTMLDivElement>();
  let tip = $state.raw<HTMLDivElement>();
  let frame = 0;
  let pointer = { x: 0, y: 0 };
  let room = { width: 0, height: 0, tipWidth: 220, tipHeight: 180, left: 0, top: 0 };
  const GAP = 14;

  function measure() {
    const box = stage?.getBoundingClientRect();
    if (box) room = { ...room, width: box.width, height: box.height, left: box.left, top: box.top, tipWidth: tip?.offsetWidth || room.tipWidth, tipHeight: tip?.offsetHeight || room.tipHeight };
  }
  function place() {
    frame = 0;
    if (!tip) return;
    const x = pointer.x - room.left;
    const y = pointer.y - room.top;
    // To the right of and below the pointer, or flipped to whichever side has room.
    const dx = x + room.tipWidth + GAP * 2 > room.width ? -(room.tipWidth + GAP) : GAP;
    const dy = y + room.tipHeight + GAP * 2 > room.height ? -(room.tipHeight + GAP) : GAP;
    tip.style.transform = `translate3d(${Math.round(x + dx)}px, ${Math.round(y + dy)}px, 0)`;
  }

  /** One listener for the whole map: the country under the pointer says which it is. */
  function onPointer(e: PointerEvent) {
    const code = (e.target as SVGElement).dataset?.code;
    if (!code) { if (hoveredCode) hoveredCode = null; return; }
    pointer = { x: e.clientX, y: e.clientY };
    if (hoveredCode !== code) {
      hoveredCode = code;
      measure();
    }
    if (!frame) frame = requestAnimationFrame(place);
  }
  function onLeave() { hoveredCode = null; }

  const pct = (n: number, of: number) => (of ? (n / of) * 100 : 0);
  const acc = (n: number | null) => (n === null ? '—' : n.toFixed(1));
  // The tip sits below and right of the pointer, and flips to whichever side has room.
</script>

<section class="ui-card geo" aria-labelledby="geo-h">
  <div class="head">
    <div>
      <span class="ui-eyebrow">Opponents</span>
      <h2 class="ui-h2" id="geo-h">Geography</h2>
    </div>
    <div class="seg" role="radiogroup" aria-label="Display">
      <button role="radio" aria-checked={view === 'map'} class:on={view === 'map'} onclick={() => (view = 'map')}>World map</button>
      <button role="radio" aria-checked={view === 'list'} class:on={view === 'list'} onclick={() => (view = 'list')}>List view</button>
    </div>
  </div>

  {#if !geography.rows.length}
    <p class="empty" role="status">
      {#if busy || geography.pending}Looking up where your opponents are from…
      {:else if failed}Couldn’t look up your opponents’ countries just now. Try again in a moment.
      {:else if platform === 'lichess'}None of these opponents have set a country on Lichess, so there is nothing to map. Chess.com shows every player’s country.
      {:else}None of these opponents have a country to show.{/if}
    </p>
  {:else if view === 'map'}
    <div class="stage" role="presentation" bind:this={stage} onpointerleave={onLeave}>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (the list view is the keyboard and screen-reader way in) -->
      <svg viewBox="0 0 {width} {height}" role="img" aria-label="World map shaded by how many games you played against opponents from each country. Switch to the list view for the numbers." onpointermove={onPointer} onpointerdown={onPointer}>
        {#each drawOrder as code (code)}
          <path d={paths[code]} class="land s{shade(code)}" class:on={hoveredCode === code} data-code={byCode.has(code) ? code : undefined} />
        {/each}
      </svg>

      <div class="tip" bind:this={tip} class:shown={!!hovered} role="status" aria-hidden={!hovered}>
        {#if hovered}
          <div class="who"><Flag code={hovered.code} height={16} /> <strong>{countryName(hovered.code)}</strong></div>
          <div class="nums">
            <span><small>Games</small><b>{hovered.games}</b></span>
            <span><small>Accuracy</small><b>{acc(hovered.accuracy)}</b></span>
          </div>
          <div class="wdl" aria-hidden="true">
            <i class="w" style:width="{pct(hovered.wins, hovered.games)}%"></i><i class="d" style:width="{pct(hovered.draws, hovered.games)}%"></i><i class="l" style:width="{pct(hovered.losses, hovered.games)}%"></i>
          </div>
          <div class="results">
            <span class="w"><b>{pct(hovered.wins, hovered.games).toFixed(1)}%</b><small>{hovered.wins} Won</small></span>
            <span class="d"><b>{pct(hovered.draws, hovered.games).toFixed(1)}%</b><small>{hovered.draws} Drawn</small></span>
            <span class="l"><b>{pct(hovered.losses, hovered.games).toFixed(1)}%</b><small>{hovered.losses} Lost</small></span>
          </div>
        {/if}
      </div>
    </div>
    <div class="legend" aria-hidden="true"><span>Fewer games</span><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><span>More games</span></div>
    {#if offMap.length}<p class="foot">Too small to show on the map: {offMap.map((r) => `${countryName(r.code)} (${r.games})`).join(', ')}. They are in the list view.</p>{/if}
  {:else}
    <div class="tablewrap"><table class="list">
      <thead><tr><th>Country</th><th class="n">Games</th><th>Results</th><th class="n">Accuracy</th></tr></thead>
      <tbody>
        {#each geography.rows as row (row.code)}
          <tr>
            <td><span class="c"><Flag code={row.code} /> {countryName(row.code)}</span></td>
            <td class="n">{row.games}</td>
            <td>
              <span class="wdl small" role="img" aria-label="{row.wins} won, {row.draws} drawn, {row.losses} lost">
                <i class="w" style:width="{pct(row.wins, row.games)}%"></i><i class="d" style:width="{pct(row.draws, row.games)}%"></i><i class="l" style:width="{pct(row.losses, row.games)}%"></i>
              </span>
            </td>
            <td class="n">{acc(row.accuracy)}</td>
          </tr>
        {/each}
      </tbody>
    </table></div>
  {/if}

  {#if geography.rows.length}
    <p class="foot" role="status">
      {geography.located} {geography.located === 1 ? 'game' : 'games'} against opponents with a known country{#if geography.unknown}, {geography.unknown} without one{/if}{#if busy || geography.pending}. Still looking up {geography.pending || 'more'}…{/if}
    </p>
  {/if}
</section>

<style>
  .geo { display: grid; gap: 16px; padding: 22px; }
  .head { display: flex; justify-content: space-between; align-items: end; gap: 12px; flex-wrap: wrap; }
  .head .ui-h2 { margin-top: 6px; }
  .seg { display: inline-flex; padding: 3px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface-2); }
  .seg button { padding: 8px 14px; border: 0; border-radius: 999px; background: transparent; color: var(--muted); font-size: 12px; font-weight: 800; }
  .seg button.on { background: var(--accent); color: var(--accent-ink); }
  .empty, .foot { color: var(--muted); font-size: 13px; line-height: 1.5; margin: 0; }
  .foot { color: var(--faint); font-size: 12px; }

  .stage {
    position: relative; border-radius: var(--r-md); background: var(--bg); overflow: hidden; touch-action: manipulation;
    /* Touching the map must not select it: on a phone that painted blue selection handles over the page. */
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent;
  }
  svg { display: block; width: 100%; height: auto; }
  .land { stroke: var(--bg); stroke-width: .5; }
  .s0 { fill: var(--surface-3); }
  .s1 { fill: #3f6a3d; }
  .s2 { fill: #5f9a49; }
  .s3 { fill: #8cc66a; }
  .s4 { fill: var(--accent); }
  /* Only countries with games have a data-code, so only they are worth hit-testing. */
  .land:not([data-code]) { pointer-events: none; }
  path[data-code] { cursor: pointer; }
  .land.on { stroke: #fff; stroke-width: 1.2; }

  /* Its own compositor layer, moved by transform alone: the shadow is painted once, not every frame. */
  .tip {
    position: absolute; z-index: 2; top: 0; left: 0; width: 220px; padding: 12px 14px; pointer-events: none;
    visibility: hidden; opacity: 0; will-change: transform; contain: layout paint style;
    border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--surface); box-shadow: 0 10px 30px #0008;
  }
  .tip.shown { visibility: visible; opacity: 1; }
  .tip .who { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 8px; font-size: 14px; }
  .nums { display: flex; justify-content: center; gap: 22px; margin-bottom: 8px; text-align: center; }
  .nums small, .results small { display: block; color: var(--faint); font-size: 10px; font-weight: 700; }
  .nums b { font-size: 16px; }
  .wdl { display: flex; height: 5px; border-radius: 3px; overflow: hidden; background: var(--surface-3); }
  .wdl.small { width: 130px; height: 8px; }
  .wdl i { display: block; height: 100%; }
  .wdl .w, .results .w b { background: var(--accent); color: inherit; }
  .wdl .d { background: var(--faint); }
  .wdl .l { background: var(--danger); }
  .results { display: flex; justify-content: space-between; margin-top: 9px; text-align: center; }
  .results b { display: block; font-size: 12px; background: none !important; }
  .results .w b { color: var(--accent); }
  .results .d b { color: var(--muted); }
  .results .l b { color: var(--danger); }

  .legend { display: flex; align-items: center; justify-content: flex-end; gap: 5px; color: var(--faint); font-size: 11px; font-weight: 700; }
  .legend i { width: 22px; height: 10px; border-radius: 3px; }
  .legend .s1 { background: #3f6a3d; } .legend .s2 { background: #5f9a49; } .legend .s3 { background: #8cc66a; } .legend .s4 { background: var(--accent); }
  .legend span:first-child { margin-right: 4px; } .legend span:last-child { margin-left: 4px; }

  .list { width: 100%; border-collapse: collapse; font-size: 13px; }
  .list th { padding: 0 10px 10px; color: var(--faint); font-size: 11px; font-weight: 800; letter-spacing: .06em; text-align: left; text-transform: uppercase; }
  .list td { padding: 10px; border-top: 1px solid var(--line); }
  .list .n { text-align: right; font-variant-numeric: tabular-nums; }
  .list .c { display: inline-flex; align-items: center; gap: 9px; font-weight: 750; }
  .tablewrap { overflow-x: auto; }
  @media (max-width: 560px) {
    .geo { padding: 16px; }
    /* No room for a floating card on a phone: the country you touch is shown under the map. */
    .tip { position: relative; width: auto; margin: 10px; transform: none !important; will-change: auto; contain: none; box-shadow: none; }
    .tip:not(.shown) { display: none; }
    .list th { padding: 0 6px 8px; font-size: 10px; letter-spacing: .03em; }
    .list td { padding: 9px 6px; }
    .list .c { gap: 6px; font-size: 12px; }
    .wdl.small { width: 54px; }
  }
</style>
