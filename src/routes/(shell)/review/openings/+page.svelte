<script lang="ts">
  // The player's openings, from the games graded for their coach report: how they score in each, and the opening
  // mistakes in each to drill, the ones they keep repeating first.
  import { onMount } from 'svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { loadReportRecords } from '$lib/review/coachStore';
  import { openingReport, OTHER, type OpeningRow } from '$lib/review/openings';
  import { countStep } from '$lib/funnelCount';
  import { track } from '$lib/analytics';

  let rows = $state<OpeningRow[]>([]);
  let ready = $state(false);
  onMount(() => {
    rows = openingReport(loadReportRecords());
    ready = true;
    countStep('openings_opened');
  });

  const named = $derived(rows.filter((r) => r.name !== OTHER));
  const total = $derived(rows.reduce((n, r) => n + r.drills.length, 0));
  const repeats = $derived(rows.reduce((n, r) => n + r.drills.filter((d) => d.times > 1).length, 0));
  const score = (r: OpeningRow) => Math.round(((r.win + r.draw / 2) / r.games) * 100);
  const href = (name: string) => `/review/drill?opening=${encodeURIComponent(name)}`;
  const train = (name: string, drills: number) => { countStep('openings_train_clicked'); track('coach_opening_train', { opening: name, drills }); };
</script>

<svelte:head><title>Your openings | ConvertChess</title><meta name="robots" content="noindex" /></svelte:head>

<div class="page">
  <a class="back" href="/review"><ShellIcon name="back" size={16} /> Your coach report</a>

  {#if !ready}
    <p class="note">Loading your openings…</p>
  {:else if !rows.length}
    <section class="ui-card empty">
      <h1 class="ui-h1">No openings yet</h1>
      <p>Get your coach report first. We read the openings from those games, and every opening move that cost you becomes a position to drill.</p>
      <a class="ui-btn" href="/review">Get my coach report →</a>
    </section>
  {:else}
    <header class="head">
      <h1 class="ui-h1">Your openings</h1>
      <p>How you score in each opening you play, and the opening moves that cost you. {#if repeats}You made {repeats === 1 ? 'one of these mistakes' : `${repeats} of these mistakes`} in more than one game.{/if}</p>
      {#if total}<a class="ui-btn" href={href('all')} onclick={() => train('all', total)}>Drill all {total} →</a>{/if}
    </header>

    <section class="ui-card list" aria-label="Your openings">
      <ul>
        {#each [...named, ...rows.filter((r) => r.name === OTHER)] as r (r.name)}
          <li>
            <div class="name">
              <b>{r.name}</b>
              <small>{r.games} {r.games === 1 ? 'game' : 'games'} · {r.win} won, {r.draw} drawn, {r.loss} lost</small>
            </div>
            <div class="score" role="img" aria-label="You score {score(r)}%">
              <span class="bar"><i class="w" style:width="{(r.win / r.games) * 100}%"></i><i class="d" style:width="{(r.draw / r.games) * 100}%"></i></span>
              <b>{score(r)}%</b>
            </div>
            {#if r.drills.length}
              <a class="train" href={href(r.name)} onclick={() => train(r.name, r.drills.length)}>
                {r.drills.length} {r.drills.length === 1 ? 'mistake' : 'mistakes'} <ShellIcon name="arrow" size={14} stroke={2.5} />
              </a>
            {:else}
              <span class="clean">No opening mistakes</span>
            {/if}
          </li>
        {/each}
      </ul>
      <p class="foot">Score counts a win as 1 and a draw as ½. A mistake is an opening move that cost you a real share of your winning chances; the same mistake in several games is drilled once.</p>
    </section>
  {/if}
</div>

<style>
  .page { display: grid; gap: 18px; max-width: 860px; }
  .back { justify-self: start; display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .note { color: var(--muted); }
  .empty { display: grid; gap: 12px; max-width: 560px; padding: 28px; }
  .empty p, .head p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }
  .empty .ui-btn, .head .ui-btn { justify-self: start; }
  .head { display: grid; gap: 10px; }
  .list { padding: 6px 24px 18px; }
  .list ul { display: grid; margin: 0; padding: 0; list-style: none; }
  .list li { display: grid; grid-template-columns: minmax(0, 1fr) 180px 130px; gap: 18px; align-items: center; padding: 15px 0; border-bottom: 1px solid var(--line); }
  .name { display: grid; gap: 2px; }
  .name b { font-size: 15px; font-weight: 900; }
  .name small { color: var(--faint); font-size: 12.5px; }
  .score { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center; }
  .score b { font-size: 14px; font-weight: 900; font-variant-numeric: tabular-nums; min-width: 38px; text-align: right; }
  .bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; background: color-mix(in srgb, var(--danger) 55%, var(--surface-3)); }
  .bar .w { background: var(--accent); }
  .bar .d { background: #8a9a87; }
  .train { justify-self: end; display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-size: 13.5px; font-weight: 900; white-space: nowrap; }
  .clean { justify-self: end; color: var(--faint); font-size: 12.5px; font-weight: 800; }
  .foot { margin: 14px 0 0; color: var(--faint); font-size: 12px; line-height: 1.5; }
  @media (max-width: 640px) {
    .list { padding: 4px 16px 14px; }
    .list li { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; }
    .score { grid-column: 1 / -1; grid-row: 2; }
    .train, .clean { grid-row: 1; grid-column: 2; }
  }
</style>
