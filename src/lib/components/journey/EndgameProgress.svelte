<script lang="ts">
  // The player's standing at a glance: estimated endgame Elo (with how sure
  // we are and how it moved this week), where that sits on the 800 → 2000+
  // ladder (tiers they've fully mastered lit up), what they've completed,
  // the rating test, and the one next step.
  import Icon from '$lib/components/Icon.svelte';
  import type { EndgameEstimate } from '$lib/journey/estimate';
  import { ratingLabel } from '$lib/journey/rating';
  import { track } from '$lib/analytics';

  export let estimate: EndgameEstimate | null;
  /** Points gained (or lost) over the last week, if known. */
  export let change: number | null = null;
  export let totals: { lessonsDone: number; lessons: number; mastered: number; skills: number; cleared: number; chaptersWithContent: number };
  export let upNext: { title: string; level: string; href: string; boss: boolean; review: boolean } | null = null;
  /** False until the server half of the progress has arrived. */
  export let ready = true;
  /** Tiers whose every course is mastered. */
  export let clearedTiers: number[] = [];
  /** Condensed course-library treatment: keep the Elo and ladder without
   * pushing the first course cards out of the initial viewport. */
  export let compact = false;

  // One segment per tier, 1000 to 2000+ (each tier's band is the 200 below it).
  const LADDER_TIERS = [1000, 1200, 1400, 1600, 1800, 2000];
  const LADDER_TICKS = [800, ...LADDER_TIERS];
  // The bar starts at 800 (the first tier's band); a lower Elo sits at its left edge.
  const LADDER_FLOOR = LADDER_TICKS[0];
  const LADDER_TOP = LADDER_TIERS.at(-1)!;
  const pct = (elo: number) => Math.max(0, Math.min(100, ((elo - LADDER_FLOOR) / (LADDER_TOP - LADDER_FLOOR)) * 100));
  $: markerPct = estimate ? pct(estimate.elo) : 0;
  const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  // Plain words, and only when they help: how solid the number is, or when
  // they last tested. The statistical ± lives in the profile chart tooltip.
  $: sourceLine = !estimate
    ? '10 quick rounds, about 3 minutes. No sign-up.'
    : estimate.fromRating
      ? 'A starting guess from the rating you gave us. Take the rating test to measure it.'
      : estimate.confidence === 'rough'
        ? 'Rough for now. It sharpens the more you play.'
        : estimate.lastTestAt
          ? `Last rating test ${shortDate(estimate.lastTestAt)}`
          : '';
  // A week after the last test, nudge a retest: that's when progress shows.
  $: daysSinceTest = estimate?.lastTestAt ? Math.floor((Date.now() - Date.parse(estimate.lastTestAt)) / 86_400_000) : null;
  $: testLabel = daysSinceTest === null ? 'Take the rating test' : daysSinceTest >= 7 ? `${daysSinceTest} days since your last test: retest` : 'Retake the rating test';
</script>

<section class="progress" class:compact aria-labelledby="endgame-progress-title">
  <div class="standing">
    <div class="estimate">
      <span class="eyebrow" id="endgame-progress-title">Estimated endgame Elo</span>
      {#if !ready}
        <span class="elo skeleton" aria-hidden="true"></span>
      {:else if estimate}
        <span class="elo-row">
          <strong class="elo">{ratingLabel(estimate.elo)}</strong>
          {#if change}
            <span class="change" class:down={change < 0}>{change > 0 ? '▲' : '▼'} {Math.abs(change)} this week</span>
          {/if}
        </span>
      {:else}
        <strong class="elo pending">Not rated yet</strong>
      {/if}
      {#if !ready || sourceLine}<span class="source">{ready ? sourceLine : ' '}</span>{/if}
      <!-- No rating yet: the test is the main thing to do, from first paint. -->
      <a class="test-link" class:primary={!estimate} class:nudge={daysSinceTest !== null && daysSinceTest >= 7} href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'progress', retake: !!estimate?.lastTestAt })}><Icon name="bolt" size={14} tone="inherit" glow={false} />{estimate ? testLabel : 'Find my endgame Elo'} →</a>
    </div>

    <div class="ladder" aria-hidden={!estimate}>
      <div class="track">
        {#each LADDER_TIERS as level, i (level)}
          {@const fill = estimate && ready ? Math.max(0, Math.min(1, (estimate.elo - (LADDER_FLOOR + i * 200)) / 200)) : 0}
          <span class="segment" class:cleared={clearedTiers.includes(level)} title={clearedTiers.includes(level) ? `${level} tier mastered` : undefined}><i style:width={`${Math.round(fill * 100)}%`}></i></span>
        {/each}
        {#if estimate && ready}
          <span class="marker" class:edge-left={markerPct < 6} class:edge-right={markerPct > 94} style:left={`${markerPct}%`} title={`About ${estimate.elo}`}><span>You</span></span>
        {/if}
      </div>
      <div class="ticks">
        {#each LADDER_TICKS as tick, i (tick)}
          <span style:left={`${(i * 100) / LADDER_TIERS.length}%`}>{tick === LADDER_TOP ? `${tick}+` : tick}</span>
        {/each}
      </div>
    </div>
  </div>

  <div class="side">
    <dl class="stats">
      <div><dt>Lessons done</dt><dd>{totals.lessonsDone}<small>/{totals.lessons}</small></dd></div>
      <div><dt>Courses mastered</dt><dd>{totals.mastered}<small>/{totals.skills}</small></dd></div>
      <div><dt>Tiers cleared</dt><dd>{totals.cleared}<small>/{totals.chaptersWithContent}</small></dd></div>
    </dl>
    {#if upNext}
      <a class="next" class:boss={upNext.boss} class:review={upNext.review} href={upNext.href} on:click={() => track('journey_continue_clicked', { boss: upNext?.boss ?? false, review: upNext?.review ?? false })}>
        <span class="next-icon"><Icon name={upNext.boss ? 'trophy' : 'flame'} size={20} /></span>
        <span class="next-copy"><small>{upNext.review ? 'Review due' : 'Up next'} · {upNext.level}</small><strong>{upNext.title}</strong></span>
        <span class="next-cta">{upNext.review ? 'Review' : 'Continue'} →</span>
      </a>
    {/if}
  </div>
</section>

<style>
  .progress { position:relative;display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 28px; align-items: center; margin: 0 auto 28px; padding: 22px 24px; overflow:hidden;border: 1px solid #2b2d28; border-radius: 20px; background: radial-gradient(100% 180% at 0% 0%, rgba(68, 204, 68, .13), rgba(24, 24, 22, .92) 52%,rgba(18,19,17,.96));box-shadow:0 18px 44px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.025); text-align: left; }
  .progress::after{content:'';position:absolute;right:-90px;top:-120px;width:260px;height:260px;border-radius:50%;background:rgba(68,204,68,.06);filter:blur(38px);pointer-events:none}
  .eyebrow { color: #8fc95f; font-size: .7rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .estimate { display: flex; flex-direction: column; gap: 4px; }
  .elo-row { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
  .elo { color: #fff; font-size: clamp(2.2rem, 4.5vw, 3rem); font-weight: 950; letter-spacing: -.04em; line-height: 1.05; font-variant-numeric: tabular-nums; }
  .elo.pending { font-size: 1.7rem; color: #d4d4d8; letter-spacing: -.02em; }
  .elo.skeleton { display: block; width: 180px; height: 48px; border-radius: 10px; background: #1f201c; }
  .change { padding: 4px 9px; border-radius: 999px; background: #132a19; color: #7fdc84; font-size: .75rem; font-weight: 850; white-space: nowrap; }
  .change { background: #132a19; color: #7fdc84; }
  .change.down { background: #2e1414; color: #ff7b7b; }
  .source { min-height: 1.2em; color: #9a978f; font-size: .8rem; line-height: 1.4; }

  .ladder { margin-top: 22px; }
  .track { position: relative; display: grid; grid-template-columns: repeat(6, 1fr); gap: 3px; height: 12px; }
  .segment { position: relative; overflow: hidden; border-radius: 3px; background: #27272a; }
  .segment:first-child { border-radius: 999px 3px 3px 999px; }
  .segment:last-of-type { border-radius: 3px 999px 999px 3px; }
  .segment i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg,#39ba5f,#73e690); box-shadow: 0 0 10px rgba(68, 204, 68, .5); transition: width .7s cubic-bezier(.2,.8,.2,1); }
  .segment.cleared { background: rgba(94, 227, 106, .35); }
  .segment.cleared i { background: #5ee36a; }
  .test-link { display: inline-flex; align-self: flex-start; align-items: center; gap: 6px; margin-top: 8px; padding: 7px 12px; border: 1px solid rgba(68, 204, 68, .45); border-radius: 999px; color: #8ce88f; font-size: .78rem; font-weight: 850; text-decoration: none; transition: border-color .15s, background .15s; }
  .test-link:hover { border-color: rgba(68, 204, 68, .8); background: rgba(68, 204, 68, .08); }
  .test-link.primary { margin-top: 12px; padding: 12px 18px; border: 0; background: #44cc44; color: #07140a; font-size: .95rem; box-shadow: 0 4px 0 #2b7a45; }
  .test-link.primary:hover { background: #56d67d; }
  .test-link.nudge { border-color: rgba(248, 184, 74, .55); color: #f8c86a; }
  .marker { position: absolute; top: -7px; width: 4px; height: 26px; margin-left: -2px; border-radius: 3px; background: #fff; box-shadow: 0 0 12px rgba(255, 255, 255, .7); transition: left .7s cubic-bezier(.2,.8,.2,1); }
  .marker span { position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); padding: 2px 6px; border-radius: 6px; background: #fff; color: #0a0a0a; font-size: .62rem; font-weight: 900; white-space: nowrap; }
  .ticks { position: relative; height: 16px; margin-top: 7px; }
  .ticks span { position: absolute; transform: translateX(-50%); color: #74776f; font-size: .66rem; font-weight: 750; font-variant-numeric: tabular-nums; }
  .ticks span:first-child { transform: none; }
  .ticks span:last-child { transform: translateX(-100%); }

  .side { display: flex; flex-direction: column; gap: 14px; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0; }
  .stats div { padding: 10px 12px; border: 1px solid #2a2b27; border-radius: 12px; background: rgba(10, 11, 9, .5); }
  .stats dt { color: #8f8b84; font-size: .62rem; font-weight: 850; letter-spacing: .06em; text-transform: uppercase; }
  .stats dd { margin: 2px 0 0; color: #fff; font-size: 1.35rem; font-weight: 900; font-variant-numeric: tabular-nums; }
  .stats small { color: #74776f; font-size: .8rem; font-weight: 750; }

  .next { display: flex; align-items: center; gap: 12px; padding: 10px 12px 10px 10px; border: 1px solid rgba(68, 204, 68, .45); border-radius: 14px; background: linear-gradient(135deg, rgba(68, 204, 68, .12), rgba(24, 24, 27, .85)); color: inherit; text-decoration: none; transition: border-color .18s, transform .18s; }
  .next:hover { transform: translateY(-1px); border-color: rgba(68, 204, 68, .75); }
  .next.boss { border-color: rgba(245, 158, 11, .45); background: linear-gradient(135deg, rgba(245, 158, 11, .12), rgba(24, 24, 27, .85)); }
  .next.boss:hover { border-color: rgba(245, 158, 11, .75); }
  .next.review { border-color: rgba(245, 158, 11, .45); background: linear-gradient(135deg, rgba(245, 158, 11, .1), rgba(24, 24, 27, .85)); }
  .next.review:hover { border-color: rgba(245, 158, 11, .75); }
  .next-icon { display: grid; width: 40px; height: 40px; flex: none; place-items: center; border-radius: 11px; background: #10140f; }
  .next-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; }
  .next-copy small { color: #9a978f; font-size: .66rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
  .next-copy strong { overflow: hidden; color: #fff; font-size: 1rem; text-overflow: ellipsis; white-space: nowrap; }
  .next-cta { flex: none; padding: 8px 12px; border-radius: 10px; background: #44cc44; color: #0a1f0a; font-size: .78rem; font-weight: 900; }
  .next.boss .next-cta { background: #f8c24a; color: #2a1c04; }
  .next.review .next-cta { background: #f8c24a; color: #2a1c04; }

  .progress.compact { grid-template-columns: 1fr; gap: 0; margin-bottom: 22px; padding: 17px 20px; border-radius: 17px; }
  .compact .standing { display: grid; grid-template-columns: auto minmax(360px, 1fr); align-items: center; gap: 28px; }
  .compact .estimate { min-width: 205px; gap: 2px; }
  .compact .eyebrow { font-size: .64rem; }
  .compact .elo-row { align-items: flex-start; }
  .compact .elo { font-size: 1.8rem; }
  .compact .elo.pending { font-size: 1.42rem; }
  .compact .change { margin-top: 2px; }
  .compact .elo.skeleton { width: 140px; height: 28px; }
  .compact .source, .compact .test-link, .compact .side { display: none; }
  .compact .ladder { margin-top: 9px; }
  .compact .track { height: 11px; }
  .compact .marker { top: -6px; height: 23px; }
  .marker.edge-left span { left: -2px; transform: none; }
  .marker.edge-right span { left: auto; right: -2px; transform: none; }
  .compact .ticks { height: 14px; margin-top: 6px; }
  .compact .ticks span { font-size: .62rem; }

  @media (max-width: 860px) { .progress { grid-template-columns: 1fr; gap: 20px; } }
  @media (max-width: 560px) {
    .progress { padding: 18px 16px; border-radius: 16px; }
    .stats dd { font-size: 1.15rem; }
    .stats div { padding: 8px 10px; }
    .next-cta { display: none; }
    .progress.compact { padding: 11px 13px; }
    .compact .standing { grid-template-columns: 1fr; gap: 6px; }
    .compact .estimate { min-width: 0; }
    .compact .elo { font-size: 1.4rem; }
    /* Room for the "You" pill above the track so it never covers the number. */
    .compact .ladder { margin-top: 36px; }
  }
  @media (prefers-reduced-motion: reduce) { .segment i, .marker, .next { transition: none; } }
</style>
