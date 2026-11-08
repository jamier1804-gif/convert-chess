<script lang="ts">
  import { accuracyLabel } from '$lib/review/grade';
  import { CLASSES, PHASES, weakestPhase, type Insights, type Outcome } from '$lib/review/insights';
  import MoveIcon from './MoveIcon.svelte';
  import { CLASS_META as classMeta } from '$lib/review/classMeta';
  import { isArea } from '$lib/review/missed';
  import type { Termination } from '$lib/review/types';

  let { insights }: { insights: Insights } = $props();

  const pct = (n: number, of: number) => (of ? (n / of) * 100 : 0);
  const fmt = (n: number | null) => (n === null ? '—' : n.toFixed(1));
  const OUTCOMES: Array<{ key: Outcome; label: string; color: string }> = [
    { key: 'win', label: 'Won', color: 'var(--accent)' },
    { key: 'draw', label: 'Drawn', color: 'var(--faint)' },
    { key: 'loss', label: 'Lost', color: 'var(--danger)' },
  ];
  const ENDING_LABEL: Record<Termination, string> = {
    checkmate: 'Checkmate', resignation: 'Resignation', timeout: 'Timeout', abandonment: 'Abandonment',
    stalemate: 'Stalemate', repetition: 'Repetition', agreement: 'Agreement', insufficient: 'Insufficient material', other: 'Other',
  };
  const PHASE_LABEL = { opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame' } as const;

  const maxMonth = $derived(Math.max(1, ...insights.byMonth.map((m) => m.games)));
  const monthName = (key: string) => new Date(`${key}-01T12:00:00`).toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
  const weakest = $derived(weakestPhase(insights));
  const endingRows = (o: Outcome) =>
    Object.entries(insights.endings[o]).sort(([, a], [, b]) => (b ?? 0) - (a ?? 0)) as Array<[Termination, number]>;
</script>

<div class="insights">
  <section class="ui-card block">
    <h2 class="ui-h2">Overview</h2>
    <div class="headline">
      <div><small>Games</small><strong>{insights.total}</strong></div>
      <div class="split">
        <div class="wdl" role="img" aria-label="{insights.outcomes.win} won, {insights.outcomes.draw} drawn, {insights.outcomes.loss} lost">
          {#each OUTCOMES as o (o.key)}
            {#if insights.outcomes[o.key]}<i style:flex={insights.outcomes[o.key]} style:background={o.color} title="{o.label}: {insights.outcomes[o.key]}"></i>{/if}
          {/each}
        </div>
        <ul class="legend">
          {#each OUTCOMES as o (o.key)}
            <li><span class="sw" style:background={o.color}></span>{o.label}<b>{pct(insights.outcomes[o.key], insights.total).toFixed(1)}%</b><em>{insights.outcomes[o.key]}</em></li>
          {/each}
        </ul>
      </div>
    </div>

    {#if insights.byMonth.length > 1}
      <h3>Games per month</h3>
      <div class="months" role="img" aria-label="Games played per month">
        {#each insights.byMonth as m (m.month)}
          <div class="col" title="{monthName(m.month)}: {m.games} games">
            <span class="num">{m.games}</span>
            <i style:height="{pct(m.games, maxMonth)}%"></i>
            <span class="lab">{monthName(m.month)}</span>
          </div>
        {/each}
      </div>
    {/if}
  </section>

  <section class="ui-card block">
    <h2 class="ui-h2">Average accuracy</h2>
    {#if insights.analysed}
      <div class="headline">
        <div><small>Overall</small><strong>{fmt(insights.accuracy)}</strong><em class="tag">{accuracyLabel(insights.accuracy)}</em></div>
        <ul class="acc-split">
          {#each OUTCOMES as o (o.key)}
            <li><small>When you {o.key === 'win' ? 'win' : o.key === 'draw' ? 'draw' : 'lose'}</small><strong style:--c={o.color}>{fmt(insights.accuracyByOutcome[o.key])}</strong></li>
          {/each}
        </ul>
      </div>
      <p class="foot">From {insights.analysed} of {insights.total} games analysed on this device.</p>
    {:else}
      <p class="empty">Analyse your games to see accuracy, game phases and move quality.</p>
    {/if}
  </section>

  <section class="ui-card block">
    <h2 class="ui-h2">How your games ended</h2>
    <div class="endings">
      {#each OUTCOMES as o (o.key)}
        {@const rows = endingRows(o.key)}
        {#if rows.length}
          <div>
            <h3>Games you {o.key === 'win' ? 'won' : o.key === 'draw' ? 'drew' : 'lost'} by…</h3>
            {#each rows as [term, n] (term)}
              <div class="row" title="{ENDING_LABEL[term]}: {n}">
                <span class="name">{ENDING_LABEL[term]}</span>
                <span class="bar"><i style:width="{pct(n, insights.outcomes[o.key])}%" style:background={o.color}></i></span>
                <span class="val">{pct(n, insights.outcomes[o.key]).toFixed(0)}%</span>
              </div>
            {/each}
          </div>
        {/if}
      {/each}
    </div>
  </section>

  {#if insights.analysed}
    <section class="ui-card block">
      <h2 class="ui-h2">Game phases</h2>
      <div class="phases">
        {#each PHASES as p (p)}
          {@const ph = insights.phases[p]}
          <div class="phase" class:weak={weakest === p} title="{PHASE_LABEL[p]}: accuracy {fmt(ph.accuracy)} over {ph.moves} moves">
            <small>{PHASE_LABEL[p]}</small>
            <div class="tube"><i style:height="{ph.accuracy ?? 0}%"></i></div>
            <strong>{fmt(ph.accuracy)}</strong>
            <em>{pct(ph.endedHere, insights.analysed).toFixed(0)}% of games ended here</em>
          </div>
        {/each}
      </div>
      {#if weakest}
        <p class="callout">Your weakest phase is the <b>{PHASE_LABEL[weakest].toLowerCase()}</b>: {fmt(insights.phases[weakest].accuracy)} accuracy against {fmt(insights.accuracy)} overall.</p>
      {/if}
    </section>

    <section class="ui-card block">
      <h2 class="ui-h2">Move quality</h2>
      <div class="quality">
        {#each CLASSES as c (c)}
          <div class="qrow" title="{classMeta[c].label}: {insights.quality[c]} moves">
            <MoveIcon cls={c} size={22} />
            <span class="qname" style:color={classMeta[c].color}>{classMeta[c].label}</span>
            <span class="bar"><i style:width="{pct(insights.quality[c], insights.qualityTotal)}%" style:background={classMeta[c].color}></i></span>
            <span class="val">{pct(insights.quality[c], insights.qualityTotal).toFixed(1)}%</span>
            <span class="tot">{insights.quality[c]}</span>
          </div>
        {/each}
      </div>
      <p class="foot">Across {insights.qualityTotal} of your moves.</p>
    </section>

    {#if insights.missed.length}
      <section class="ui-card block">
        <h2 class="ui-h2">What to work on</h2>
        <p class="sub">Costly moves where the engine's better move was a tactic, or that came in the opening or an ending we have lessons for.</p>
        <ul class="missed">
          {#each insights.missed.slice(0, 5) as m (m.id)}
            <li>
              <strong>{m.label}</strong>
              <span class="n">{isArea(m.id) ? `${m.count} costly ${m.count === 1 ? 'move' : 'moves'}` : `missed ${m.count} ${m.count === 1 ? 'time' : 'times'}`}</span>
              <a href={m.href}>Learn it →</a>
            </li>
          {/each}
        </ul>
        <p class="foot">From games graded in your browser. Lichess games using the site's own analysis don't include the better moves.</p>
      </section>
    {/if}
  {/if}
</div>

<style>
  .insights { display: grid; gap: 16px; }
  .block { padding: 22px; display: flex; flex-direction: column; gap: 16px; }
  h3 { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 800; margin: 0; }
  .headline { display: flex; gap: 32px; align-items: center; flex-wrap: wrap; }
  .headline small, .acc-split small, .phase small { display: block; color: var(--muted); font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .headline > div > strong { font-size: 44px; font-weight: 900; letter-spacing: -.04em; line-height: 1.05; }
  .tag { display: block; font-style: normal; color: var(--accent); font-size: 12px; font-weight: 800; }
  .split { flex: 1; min-width: 260px; display: flex; flex-direction: column; gap: 12px; }
  .wdl { display: flex; gap: 2px; height: 10px; border-radius: 6px; overflow: hidden; }
  .wdl i { display: block; }
  .legend { list-style: none; margin: 0; padding: 0; display: flex; gap: 20px; flex-wrap: wrap; font-size: 13px; font-weight: 700; }
  .legend li { display: flex; align-items: center; gap: 7px; }
  .legend em { font-style: normal; color: var(--muted); font-weight: 600; }
  .sw { width: 10px; height: 10px; border-radius: 3px; }
  .acc-split { list-style: none; margin: 0; padding: 0; display: flex; gap: 28px; flex-wrap: wrap; }
  .acc-split strong { font-size: 30px; font-weight: 900; letter-spacing: -.03em; color: var(--text); border-bottom: 3px solid var(--c); }
  .foot, .empty { color: var(--muted); font-size: 13px; }
  .months { display: flex; align-items: flex-end; gap: 6px; height: 150px; }
  .col { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 4px; position: relative; }
  .col i { display: block; width: 100%; max-width: 34px; background: var(--accent); border-radius: 4px 4px 0 0; min-height: 2px; opacity: .85; }
  .col:hover i { opacity: 1; }
  .col .num { font-size: 11px; font-weight: 800; color: var(--muted); }
  .col .lab { font-size: 10px; color: var(--faint); white-space: nowrap; }
  .endings { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; }
  .endings > div { display: flex; flex-direction: column; gap: 10px; }
  .row, .qrow { display: grid; grid-template-columns: 130px 1fr 44px; gap: 10px; align-items: center; font-size: 13px; font-weight: 700; }
  .bar { height: 8px; border-radius: 5px; background: var(--surface-3); overflow: hidden; display: block; }
  .bar i { display: block; height: 100%; border-radius: 5px; }
  .val { text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; }
  .phases { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .phase { background: var(--surface-2); border: 1px solid transparent; border-radius: var(--r-md); padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
  .phase.weak { border-color: var(--danger); }
  .phase strong { font-size: 24px; font-weight: 900; }
  .phase em { font-style: normal; color: var(--muted); font-size: 11px; }
  .tube { width: 36px; height: 110px; background: var(--surface-3); border-radius: 8px; display: flex; align-items: flex-end; overflow: hidden; }
  .tube i { display: block; width: 100%; background: var(--accent); border-radius: 6px 6px 0 0; }
  .phase.weak .tube i { background: var(--danger); }
  .callout { background: var(--surface-2); border-radius: var(--r-md); padding: 12px 14px; font-size: 14px; color: var(--muted); }
  .callout b { color: var(--text); }
  .quality { display: grid; gap: 10px; }
  .qrow { grid-template-columns: 22px 110px 1fr 52px 44px; }
  .qname { font-weight: 800; }
  .tot { text-align: right; font-variant-numeric: tabular-nums; }
  @media (max-width: 600px) {
    .block { padding: 16px; }
    .row { grid-template-columns: 100px 1fr 40px; }
    .qrow { grid-template-columns: 22px 84px 1fr 48px; }
    .qrow .tot { display: none; }
    .phases { grid-template-columns: 1fr; }
    .headline { gap: 18px; }
  }
  .sub { margin: 4px 0 14px; color: var(--muted); font-size: 13px; }
  .missed { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .missed li { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: var(--r-md); background: var(--surface-2); }
  .missed strong { flex: 1; font-size: 14px; font-weight: 850; }
  .missed .n { color: var(--muted); font-size: 12px; font-weight: 800; }
  .missed a { color: var(--accent); font-size: 12.5px; font-weight: 850; }
</style>
